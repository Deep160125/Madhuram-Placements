import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { requireAuth, type AuthenticatedRequest } from '../middleware/auth.middleware.ts';
import {
  CandidateApplicationModel,
  CandidateIdentityModel,
  ReferralModel,
  ReferralRewardModel,
  UserModel,
} from '../models/index.ts';
import {
  buildReferralLink,
  buildWhatsappReferralShareUrl,
  countUniqueReferredApplicants,
  serializeReferralForReferrer,
} from '../utils/referral.ts';

const router = Router();

// Strict rate limit to discourage referral code guessing / enumeration
const validateCodeLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { ok: false, code: 'RATE_LIMITED', message: 'Too many code validation requests.' },
});

/**
 * GET /api/referrals/validate/:code
 * Privacy-safe validation: returns ONLY `{ ok: true, valid: boolean }`.
 * Never reveals the referrer's name, email, mobile number, or user ID.
 */
router.get('/validate/:code', validateCodeLimiter, async (req, res) => {
  const rawCode = String(req.params.code ?? '').trim().toUpperCase();
  if (!rawCode || rawCode.length < 6 || rawCode.length > 40) {
    res.json({ ok: true, valid: false });
    return;
  }

  const exists = await UserModel.exists({
    referralCode: rawCode,
    accountStatus: 'active',
  });
  res.json({ ok: true, valid: Boolean(exists) });
});

async function loadReferrerDashboardData(userId: string) {
  const user = await UserModel.findById(userId).select('referralCode').lean();
  if (!user) return null;

  const referrals = await ReferralModel.find({
    referrerUserId: userId,
    referralStatus: { $in: ['attributed', 'flagged_duplicate'] },
  })
    .populate('referredUserId', 'fullName')
    .sort({ attributedAt: -1 })
    .lean();

  // Resolve candidate identities for referred users so applications are counted per unique candidate
  const referredUserIds = referrals
    .map((r) => (r.referredUserId as { _id?: { toString(): string } } | null)?._id?.toString())
    .filter((id): id is string => Boolean(id));

  const explicitIdentityIds = referrals
    .map((r) => r.candidateIdentityId?.toString())
    .filter((id): id is string => Boolean(id));

  const identities = await CandidateIdentityModel.find({
    $or: [
      { userId: { $in: referredUserIds } },
      { _id: { $in: explicitIdentityIds } },
    ],
  })
    .select('_id userId')
    .lean();

  const identityByUserId = new Map<string, string>();
  const allCandidateIds: string[] = [];
  for (const iden of identities) {
    const idStr = iden._id.toString();
    allCandidateIds.push(idStr);
    if (iden.userId) identityByUserId.set(iden.userId.toString(), idStr);
  }

  // Query distinct candidateIdentityIds that have submitted >= 1 website application
  const candidateIdsWithApps: string[] =
    allCandidateIds.length > 0
      ? (
          await CandidateApplicationModel.distinct('candidateIdentityId', {
            candidateIdentityId: { $in: allCandidateIds },
          })
        ).map((x) => x.toString())
      : [];

  const appIdSet = new Set(candidateIdsWithApps);

  // Pull real reward records strictly from MongoDB
  const rewardRecords = await ReferralRewardModel.find({ referrerUserId: userId })
    .select('referralId eligibilityStatus')
    .lean();
  const rewardByReferral = new Map<string, string>();
  let totalApprovedRewards = 0;
  let totalRedeemedRewards = 0;
  for (const rw of rewardRecords) {
    rewardByReferral.set(rw.referralId.toString(), rw.eligibilityStatus);
    if (rw.eligibilityStatus === 'approved' || rw.eligibilityStatus === 'redeemed') {
      totalApprovedRewards += 1;
    }
    if (rw.eligibilityStatus === 'redeemed') {
      totalRedeemedRewards += 1;
    }
  }

  const referredCandidateIds: string[] = [];
  const list = referrals.map((r) => {
    const refUser = r.referredUserId as { _id?: { toString(): string }; fullName?: string } | null;
    const refUserIdStr = refUser?._id?.toString() ?? '';
    const linkedCandId = r.candidateIdentityId?.toString() || identityByUserId.get(refUserIdStr) || '';
    if (linkedCandId) referredCandidateIds.push(linkedCandId);

    const hasSubmittedApplication = Boolean(linkedCandId && appIdSet.has(linkedCandId));
    const rewardState = rewardByReferral.get(r._id.toString());

    return serializeReferralForReferrer({
      id: r._id.toString(),
      referredFullName: refUser?.fullName,
      referredRefId: refUserIdStr || r._id.toString(),
      attributedAt: r.attributedAt,
      hasSubmittedApplication,
      rewardEligibilityStatus:
        rewardState === 'redeemed'
          ? 'redeemed'
          : rewardState === 'approved'
            ? 'approved'
            : r.rewardEligibilityStatus,
      referralStatus: r.referralStatus,
    });
  });

  const totalWithWebsiteApplications = countUniqueReferredApplicants(
    candidateIdsWithApps,
    referredCandidateIds
  );

  const totalRewardEligible = list.filter((item) =>
    ['eligible', 'approved', 'redeemed'].includes(item.rewardEligibilityStatus)
  ).length;

  const referralLink = buildReferralLink(user.referralCode);

  return {
    referralCode: user.referralCode,
    referralLink,
    whatsappShareUrl: buildWhatsappReferralShareUrl(referralLink),
    summary: {
      totalRegistrations: list.length,
      totalWithWebsiteApplications,
      totalRewardEligible,
      totalApprovedRewards,
      totalRedeemedRewards,
    },
    list,
  };
}

router.use(requireAuth);

router.get('/me', async (req: AuthenticatedRequest, res) => {
  const data = await loadReferrerDashboardData(req.auth!.userId);
  if (!data) {
    res.status(404).json({ ok: false, message: 'Account not found.' });
    return;
  }
  res.json({ ok: true, ...data });
});

router.get('/me/link', async (req: AuthenticatedRequest, res) => {
  const user = await UserModel.findById(req.auth!.userId).select('referralCode').lean();
  if (!user) {
    res.status(404).json({ ok: false, message: 'Account not found.' });
    return;
  }
  const referralLink = buildReferralLink(user.referralCode);
  res.json({
    ok: true,
    referralCode: user.referralCode,
    referralLink,
    whatsappShareUrl: buildWhatsappReferralShareUrl(referralLink),
  });
});

router.get('/me/summary', async (req: AuthenticatedRequest, res) => {
  const data = await loadReferrerDashboardData(req.auth!.userId);
  if (!data) {
    res.status(404).json({ ok: false, message: 'Account not found.' });
    return;
  }
  res.json({ ok: true, referralCode: data.referralCode, summary: data.summary });
});

router.get('/me/list', async (req: AuthenticatedRequest, res) => {
  const data = await loadReferrerDashboardData(req.auth!.userId);
  if (!data) {
    res.status(404).json({ ok: false, message: 'Account not found.' });
    return;
  }
  res.json({ ok: true, referrals: data.list });
});

export default router;
