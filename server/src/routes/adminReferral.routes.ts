import { Router } from 'express';
import mongoose from 'mongoose';
import {
  requireAuth,
  requireRoles,
  type AuthenticatedRequest,
} from '../middleware/auth.middleware.ts';
import {
  AdminAuditLogModel,
  ReferralModel,
  UserModel,
} from '../models/index.ts';
import { USER_ROLES } from '../models/roles.ts';
import {
  adminCorrectAttributionSchema,
  adminReviewReferralSchema,
} from '../utils/phase4Validation.ts';

const router = Router();

router.use(requireAuth, requireRoles([USER_ROLES.RECRUITMENT_ADMIN, USER_ROLES.SUPER_ADMIN]));

/**
 * GET /api/admin/referrals
 * Supports search by referral code, referrer name/email, referred candidate name/email, and status filter.
 */
router.get('/referrals', async (req, res) => {
  const search = String(req.query.q ?? '').trim().toLowerCase();
  const status = String(req.query.status ?? '').trim();

  const filter: Record<string, unknown> = {};
  if (status && status !== 'all') {
    filter.referralStatus = status;
  }

  const referrals = await ReferralModel.find(filter)
    .populate('referrerUserId', 'fullName email referralCode')
    .populate('referredUserId', 'fullName email')
    .populate('candidateIdentityId', 'fullName normalizedEmail crmVerificationStatus')
    .sort({ attributedAt: -1 })
    .limit(200)
    .lean();

  const filtered = search
    ? referrals.filter((r) => {
        const rr = r.referrerUserId as { fullName?: string; email?: string; referralCode?: string } | null;
        const rd = r.referredUserId as { fullName?: string; email?: string } | null;
        const ci = r.candidateIdentityId as { fullName?: string; normalizedEmail?: string } | null;
        return [
          r.referralCode,
          rr?.fullName ?? '',
          rr?.email ?? '',
          rr?.referralCode ?? '',
          rd?.fullName ?? '',
          rd?.email ?? '',
          ci?.fullName ?? '',
          ci?.normalizedEmail ?? '',
        ]
          .join(' ')
          .toLowerCase()
          .includes(search);
      })
    : referrals;

  res.json({ ok: true, count: filtered.length, referrals: filtered });
});

/**
 * GET /api/admin/referrals/:referralId
 */
router.get('/referrals/:referralId', async (req, res) => {
  if (!mongoose.Types.ObjectId.isValid(req.params.referralId)) {
    res.status(400).json({ ok: false, message: 'Invalid referral ID.' });
    return;
  }

  const referral = await ReferralModel.findById(req.params.referralId)
    .populate('referrerUserId', 'fullName email referralCode')
    .populate('referredUserId', 'fullName email')
    .populate('candidateIdentityId', 'fullName normalizedEmail crmVerificationStatus')
    .lean();

  if (!referral) {
    res.status(404).json({ ok: false, message: 'Referral record not found.' });
    return;
  }

  const auditLogs = await AdminAuditLogModel.find({
    targetCollection: 'referrals',
    targetDocumentId: referral._id,
  })
    .sort({ createdAt: -1 })
    .lean();

  res.json({ ok: true, referral, auditLogs });
});

/**
 * PATCH /api/admin/referrals/:referralId/review
 * Recruitment Admin or Super Admin can flag suspicious duplicate referrals and add notes.
 * Cannot arbitrarily alter reward eligibility.
 */
router.patch('/referrals/:referralId/review', async (req: AuthenticatedRequest, res) => {
  const parsed = adminReviewReferralSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ ok: false, message: parsed.error.issues[0]?.message || 'Invalid review payload.' });
    return;
  }

  const referral = await ReferralModel.findById(req.params.referralId);
  if (!referral) {
    res.status(404).json({ ok: false, message: 'Referral record not found.' });
    return;
  }

  const previousStatus = referral.referralStatus;
  referral.referralStatus = parsed.data.referralStatus;
  if (parsed.data.notes !== undefined) referral.notes = parsed.data.notes;
  await referral.save();

  await AdminAuditLogModel.create({
    actorUserId: req.auth!.userId,
    actorRoles: req.auth!.roles,
    action: 'REFERRAL_REVIEW_UPDATED',
    targetCollection: 'referrals',
    targetDocumentId: referral._id,
    summary: `Referral status changed from ${previousStatus} to ${referral.referralStatus}`,
    metadata: { previousStatus, nextStatus: referral.referralStatus },
  });

  res.json({ ok: true, referral });
});

/**
 * PATCH /api/admin/referrals/:referralId/attribution
 * STRICTLY Super Admin only — records previous & new referrer, reason, actor ID, timestamp,
 * and creates an immutable audit log.
 */
router.patch(
  '/referrals/:referralId/attribution',
  requireRoles([USER_ROLES.SUPER_ADMIN]),
  async (req: AuthenticatedRequest, res) => {
    const parsed = adminCorrectAttributionSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        ok: false,
        message: parsed.error.issues[0]?.message || 'Invalid attribution correction payload.',
      });
      return;
    }

    const referral = await ReferralModel.findById(req.params.referralId);
    if (!referral) {
      res.status(404).json({ ok: false, message: 'Referral record not found.' });
      return;
    }

    if (!mongoose.Types.ObjectId.isValid(parsed.data.newReferrerUserId)) {
      res.status(400).json({ ok: false, message: 'Invalid new referrer user ID.' });
      return;
    }

    const newReferrer = await UserModel.findById(parsed.data.newReferrerUserId).select('_id referralCode');
    if (!newReferrer) {
      res.status(404).json({ ok: false, message: 'Target referring user not found.' });
      return;
    }

    if (referral.referredUserId && newReferrer._id.equals(referral.referredUserId)) {
      res.status(400).json({ ok: false, code: 'SELF_REFERRAL_BLOCKED', message: 'Self-referral is not permitted.' });
      return;
    }

    const previousReferrerUserId = referral.referrerUserId;
    referral.attributionHistory.push({
      previousReferrerUserId,
      newReferrerUserId: newReferrer._id,
      changedByUserId: new mongoose.Types.ObjectId(req.auth!.userId),
      reason: parsed.data.reason,
      changedAt: new Date(),
    });
    referral.referrerUserId = newReferrer._id;
    referral.referralCode = newReferrer.referralCode;
    referral.attributionSource = 'admin_entry';
    if (parsed.data.notes !== undefined) referral.notes = parsed.data.notes;
    await referral.save();

    await AdminAuditLogModel.create({
      actorUserId: req.auth!.userId,
      actorRoles: req.auth!.roles,
      action: 'REFERRAL_ATTRIBUTION_CORRECTED',
      targetCollection: 'referrals',
      targetDocumentId: referral._id,
      summary: `Corrected referral attribution from ${previousReferrerUserId.toString()} to ${newReferrer._id.toString()}`,
      metadata: {
        previousReferrerUserId: previousReferrerUserId.toString(),
        newReferrerUserId: newReferrer._id.toString(),
        reason: parsed.data.reason,
      },
    });

    res.json({ ok: true, referral });
  }
);

export default router;
