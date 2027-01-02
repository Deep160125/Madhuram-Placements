import { Router } from 'express';
import mongoose from 'mongoose';
import {
  requireAuth,
  requireRoles,
  type AuthenticatedRequest,
} from '../middleware/auth.middleware.ts';
import {
  AdminAuditLogModel,
  ProbationRecordModel,
  ReferralModel,
  ReferralRewardModel,
  RewardCatalogModel,
} from '../models/index.ts';
import { USER_ROLES } from '../models/roles.ts';
import {
  approveRewardSchema,
  assignRewardSchema,
  cancelRewardSchema,
  createCatalogItemSchema,
  declineRewardSchema,
  redeemRewardSchema,
  toggleCatalogStatusSchema,
  updateCatalogItemSchema,
} from '../utils/phase6Validation.ts';
import { parseUtcDateOnly } from '../utils/probation.ts';
import { generateRewardCode } from '../utils/rewards.ts';

const router = Router();

const REWARD_MANAGERS = [USER_ROLES.REWARD_ADMIN, USER_ROLES.SUPER_ADMIN];
const REWARD_READERS = [USER_ROLES.REWARD_ADMIN, USER_ROLES.SUPER_ADMIN, USER_ROLES.HR_ADMIN];

router.use(requireAuth);

/**
 * ============================================================================
 * REWARD CATALOG MANAGEMENT (Reward Admin / Super Admin ONLY)
 * Never deletes referenced catalog records — deactivate instead.
 * ============================================================================
 */
router.post('/rewards/catalog', requireRoles(REWARD_MANAGERS), async (req: AuthenticatedRequest, res) => {
  const parsed = createCatalogItemSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ ok: false, message: parsed.error.issues[0]?.message || 'Invalid reward item.' });
    return;
  }

  const rewardCode = (parsed.data.rewardCode || generateRewardCode(parsed.data.name)).toUpperCase();
  const duplicate = await RewardCatalogModel.exists({ rewardCode });
  if (duplicate) {
    res.status(409).json({ ok: false, message: 'A reward with this code already exists.' });
    return;
  }

  const item = await RewardCatalogModel.create({
    rewardCode,
    name: parsed.data.name,
    description: parsed.data.description || undefined,
    rewardType: parsed.data.rewardType,
    monetaryValue: parsed.data.monetaryValue ?? undefined,
    currency: (parsed.data.currency || 'INR').toUpperCase(),
    pointsValue: parsed.data.pointsValue ?? undefined,
    termsAndConditions: parsed.data.termsAndConditions || undefined,
    availableQuantity: parsed.data.availableQuantity ?? null,
    isActive: parsed.data.isActive,
    createdByUserId: req.auth!.userId,
    updatedByUserId: req.auth!.userId,
  });

  await AdminAuditLogModel.create({
    actorUserId: req.auth!.userId,
    actorRoles: req.auth!.roles,
    action: 'REWARD_CATALOG_CREATED',
    targetCollection: 'rewardcatalog',
    targetDocumentId: item._id,
    summary: `Created reward catalog item "${item.name}" (${item.rewardCode})`,
    metadata: { rewardType: item.rewardType, isActive: item.isActive },
  });

  res.status(201).json({ ok: true, item });
});

router.get('/rewards/catalog', requireRoles(REWARD_MANAGERS), async (_req, res) => {
  const [items, stats] = await Promise.all([
    RewardCatalogModel.find().sort({ createdAt: -1 }).lean(),
    ReferralRewardModel.aggregate([
      { $match: { rewardCatalogId: { $exists: true, $ne: null } } },
      {
        $group: {
          _id: '$rewardCatalogId',
          assigned: {
            $sum: {
              $cond: [
                { $in: ['$eligibilityStatus', ['pending_approval', 'approved', 'redeemed']] },
                1,
                0,
              ],
            },
          },
          approved: {
            $sum: { $cond: [{ $in: ['$eligibilityStatus', ['approved', 'redeemed']] }, 1, 0] },
          },
          redeemed: {
            $sum: { $cond: [{ $eq: ['$eligibilityStatus', 'redeemed'] }, 1, 0] },
          },
        },
      },
    ]),
  ]);

  const statMap = new Map<string, { assigned: number; approved: number; redeemed: number }>();
  for (const s of stats) {
    statMap.set(String(s._id), { assigned: s.assigned, approved: s.approved, redeemed: s.redeemed });
  }

  res.json({
    ok: true,
    items: items.map((item) => ({
      ...item,
      counts: statMap.get(item._id.toString()) ?? { assigned: 0, approved: 0, redeemed: 0 },
    })),
  });
});

router.get('/rewards/catalog/:rewardId', requireRoles(REWARD_MANAGERS), async (req, res) => {
  if (!mongoose.Types.ObjectId.isValid(String(req.params.rewardId))) {
    res.status(400).json({ ok: false, message: 'Invalid reward catalog ID.' });
    return;
  }
  const item = await RewardCatalogModel.findById(req.params.rewardId).lean();
  if (!item) {
    res.status(404).json({ ok: false, message: 'Reward catalog item not found.' });
    return;
  }
  res.json({ ok: true, item });
});

router.patch('/rewards/catalog/:rewardId', requireRoles(REWARD_MANAGERS), async (req: AuthenticatedRequest, res) => {
  const parsed = updateCatalogItemSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ ok: false, message: parsed.error.issues[0]?.message || 'Invalid update payload.' });
    return;
  }

  const item = await RewardCatalogModel.findById(req.params.rewardId);
  if (!item) {
    res.status(404).json({ ok: false, message: 'Reward catalog item not found.' });
    return;
  }

  const prev = {
    name: item.name,
    monetaryValue: item.monetaryValue,
    availableQuantity: item.availableQuantity,
  };

  Object.assign(item, parsed.data);
  if (parsed.data.currency) item.currency = parsed.data.currency.toUpperCase();
  item.updatedByUserId = req.auth!.userId as unknown as typeof item.updatedByUserId;
  await item.save();

  await AdminAuditLogModel.create({
    actorUserId: req.auth!.userId,
    actorRoles: req.auth!.roles,
    action: 'REWARD_CATALOG_UPDATED',
    targetCollection: 'rewardcatalog',
    targetDocumentId: item._id,
    summary: `Updated reward catalog item "${item.name}"`,
    metadata: { previous: prev, next: parsed.data },
  });

  res.json({ ok: true, item });
});

router.patch('/rewards/catalog/:rewardId/status', requireRoles(REWARD_MANAGERS), async (req: AuthenticatedRequest, res) => {
  const parsed = toggleCatalogStatusSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ ok: false, message: 'Provide boolean isActive.' });
    return;
  }

  const item = await RewardCatalogModel.findById(req.params.rewardId);
  if (!item) {
    res.status(404).json({ ok: false, message: 'Reward catalog item not found.' });
    return;
  }

  const previousActive = item.isActive;
  item.isActive = parsed.data.isActive;
  item.updatedByUserId = req.auth!.userId as unknown as typeof item.updatedByUserId;
  await item.save();

  await AdminAuditLogModel.create({
    actorUserId: req.auth!.userId,
    actorRoles: req.auth!.roles,
    action: item.isActive ? 'REWARD_CATALOG_ACTIVATED' : 'REWARD_CATALOG_DEACTIVATED',
    targetCollection: 'rewardcatalog',
    targetDocumentId: item._id,
    summary: `${item.isActive ? 'Activated' : 'Deactivated'} reward catalog item "${item.name}"`,
    metadata: { previousActive, nextActive: item.isActive },
  });

  res.json({ ok: true, item });
});

/**
 * ============================================================================
 * REWARD ELIGIBILITY & TRANSACTION MANAGEMENT
 * ============================================================================
 */
router.get('/rewards/eligible', requireRoles(REWARD_READERS), async (_req, res) => {
  const eligible = await ReferralRewardModel.find({ eligibilityStatus: 'eligible' })
    .populate('referrerUserId', 'fullName email referralCode')
    .populate('referralId', 'referralCode attributedAt')
    .populate('employmentRecordId', 'employerName jobTitle joiningDate')
    .populate('probationRecordId', 'probationStatus actualCompletionDate')
    .sort({ createdAt: -1 })
    .lean();

  res.json({ ok: true, count: eligible.length, rewards: eligible });
});

router.get('/rewards', requireRoles(REWARD_READERS), async (req, res) => {
  const status = String(req.query.status ?? '').trim();
  const rewardType = String(req.query.rewardType ?? '').trim();
  const rewardName = String(req.query.rewardName ?? '').trim().toLowerCase();
  const referrer = String(req.query.referrer ?? '').trim().toLowerCase();
  const fromDate = String(req.query.from ?? '').trim();
  const toDate = String(req.query.to ?? '').trim();

  const filter: Record<string, unknown> = {};
  if (status && status !== 'all') filter.eligibilityStatus = status;
  if (rewardType && rewardType !== 'all') filter.rewardTypeSnapshot = rewardType;
  if (fromDate || toDate) {
    const range: Record<string, Date> = {};
    if (fromDate) range.$gte = parseUtcDateOnly(fromDate);
    if (toDate) range.$lte = parseUtcDateOnly(toDate);
    filter.createdAt = range;
  }

  const [allRewards, summaryAgg] = await Promise.all([
    ReferralRewardModel.find(filter)
      .populate('referrerUserId', 'fullName email referralCode')
      .populate('referralId', 'referralCode attributedAt')
      .sort({ updatedAt: -1 })
      .limit(200)
      .lean(),
    ReferralRewardModel.aggregate([
      { $group: { _id: '$eligibilityStatus', count: { $sum: 1 } } },
    ]),
  ]);

  const filtered = allRewards.filter((r) => {
    const refUser = r.referrerUserId as { fullName?: string; email?: string; referralCode?: string } | null;
    const okName = !rewardName || (r.rewardNameSnapshot ?? '').toLowerCase().includes(rewardName);
    const okRef =
      !referrer ||
      `${refUser?.fullName ?? ''} ${refUser?.email ?? ''} ${refUser?.referralCode ?? ''}`
        .toLowerCase()
        .includes(referrer);
    return okName && okRef;
  });

  const countMap = new Map<string, number>();
  for (const row of summaryAgg) countMap.set(String(row._id), row.count);

  const pendingAssignment = countMap.get('eligible') ?? 0;
  const pendingApproval = countMap.get('pending_approval') ?? 0;
  const approved = countMap.get('approved') ?? 0;
  const redeemed = countMap.get('redeemed') ?? 0;
  const declined = countMap.get('declined') ?? 0;
  const cancelled = countMap.get('cancelled') ?? 0;

  res.json({
    ok: true,
    summary: {
      totalEligibleReferrals: pendingAssignment + pendingApproval + approved + redeemed + declined + cancelled,
      pendingAssignment,
      pendingApproval,
      approved,
      redeemed,
      declined,
      cancelled,
    },
    rewards: filtered,
  });
});

router.get('/rewards/:rewardRecordId', requireRoles(REWARD_READERS), async (req, res) => {
  if (!mongoose.Types.ObjectId.isValid(String(req.params.rewardRecordId))) {
    res.status(400).json({ ok: false, message: 'Invalid reward record ID.' });
    return;
  }
  const reward = await ReferralRewardModel.findById(req.params.rewardRecordId)
    .populate('referrerUserId', 'fullName email referralCode')
    .populate('referralId', 'referralCode attributedAt')
    .populate('employmentRecordId', 'employerName jobTitle joiningDate')
    .populate('probationRecordId', 'probationStatus actualCompletionDate')
    .lean();

  if (!reward) {
    res.status(404).json({ ok: false, message: 'Reward record not found.' });
    return;
  }
  const auditLogs = await AdminAuditLogModel.find({
    targetCollection: 'referralrewards',
    targetDocumentId: reward._id,
  })
    .sort({ createdAt: -1 })
    .lean();

  res.json({ ok: true, reward, auditLogs });
});

/**
 * POST /api/admin/rewards/:rewardRecordId/assign
 * Manual assignment strictly from Eligible -> Pending Approval.
 * Verifies Phase 5 probation confirmation on the backend, reserves catalog quantity atomically,
 * and stores immutable reward snapshots.
 */
router.post('/rewards/:rewardRecordId/assign', requireRoles(REWARD_MANAGERS), async (req: AuthenticatedRequest, res) => {
  const parsed = assignRewardSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ ok: false, message: parsed.error.issues[0]?.message || 'Invalid assignment.' });
    return;
  }

  const existing = await ReferralRewardModel.findById(req.params.rewardRecordId).lean();
  if (!existing) {
    res.status(404).json({ ok: false, message: 'Reward eligibility record not found.' });
    return;
  }

  if (existing.eligibilityStatus !== 'eligible') {
    res.status(409).json({
      ok: false,
      code: 'NOT_ELIGIBLE_FOR_ASSIGNMENT',
      message: `Cannot assign reward in status "${existing.eligibilityStatus}". Only "eligible" records can be assigned.`,
    });
    return;
  }

  // Re-verify Phase 5 probation completion on the backend — never bypass eligibility!
  const probation = await ProbationRecordModel.findById(existing.probationRecordId).lean();
  if (!probation || probation.probationStatus !== 'Successfully Completed') {
    res.status(409).json({
      ok: false,
      code: 'PROBATION_NOT_CONFIRMED',
      message: 'Underlying probation record is not confirmed as Successfully Completed.',
    });
    return;
  }

  // Atomically reserve 1 unit from active catalog item if availableQuantity is tracked (prevents negative stock)
  const reservedCatalog = await RewardCatalogModel.findOneAndUpdate(
    {
      _id: parsed.data.rewardCatalogId,
      isActive: true,
      $or: [{ availableQuantity: null }, { availableQuantity: { $gt: 0 } }],
    },
    [
      {
        $set: {
          availableQuantity: {
            $cond: [
              { $eq: ['$availableQuantity', null] },
              null,
              { $subtract: ['$availableQuantity', 1] },
            ],
          },
        },
      },
    ],
    { new: true }
  );

  if (!reservedCatalog) {
    res.status(409).json({
      ok: false,
      code: 'CATALOG_UNAVAILABLE_OR_OUT_OF_STOCK',
      message: 'Selected reward is inactive, missing, or out of stock.',
    });
    return;
  }

  const quantityReserved = reservedCatalog.availableQuantity !== null;

  // Atomic lifecycle guard: only transition eligible -> pending_approval once
  const updated = await ReferralRewardModel.findOneAndUpdate(
    { _id: existing._id, eligibilityStatus: 'eligible' },
    {
      $set: {
        rewardCatalogId: reservedCatalog._id,
        rewardNameSnapshot: reservedCatalog.name,
        rewardTypeSnapshot: reservedCatalog.rewardType,
        monetaryValueSnapshot: reservedCatalog.monetaryValue ?? undefined,
        currency: reservedCatalog.currency || 'INR',
        pointsValueSnapshot: reservedCatalog.pointsValue ?? undefined,
        termsSnapshot: reservedCatalog.termsAndConditions || undefined,
        eligibilityStatus: 'pending_approval',
        assignedByUserId: req.auth!.userId,
        assignedAt: new Date(),
        quantityReserved,
        ...(parsed.data.adminNotes ? { adminNotes: parsed.data.adminNotes } : {}),
      },
    },
    { new: true }
  );

  if (!updated) {
    // Roll back reserved quantity if another concurrent admin won the assignment race
    if (quantityReserved) {
      await RewardCatalogModel.updateOne(
        { _id: reservedCatalog._id, availableQuantity: { $ne: null } },
        { $inc: { availableQuantity: 1 } }
      );
    }
    res.status(409).json({
      ok: false,
      code: 'DUPLICATE_ASSIGNMENT_BLOCKED',
      message: 'Reward was already assigned by another request.',
    });
    return;
  }

  await AdminAuditLogModel.create({
    actorUserId: req.auth!.userId,
    actorRoles: req.auth!.roles,
    action: 'REFERRAL_REWARD_ASSIGNED',
    targetCollection: 'referralrewards',
    targetDocumentId: updated._id,
    summary: `Assigned "${reservedCatalog.name}" to eligible reward record`,
    metadata: {
      rewardCatalogId: reservedCatalog._id.toString(),
      previousStatus: 'eligible',
      nextStatus: 'pending_approval',
    },
  });

  res.json({ ok: true, reward: updated });
});

/**
 * POST /api/admin/rewards/:rewardRecordId/approve
 * Atomic Pending Approval -> Approved.
 */
router.post('/rewards/:rewardRecordId/approve', requireRoles(REWARD_MANAGERS), async (req: AuthenticatedRequest, res) => {
  const parsed = approveRewardSchema.safeParse(req.body ?? {});
  if (!parsed.success) {
    res.status(400).json({ ok: false, message: 'Invalid approval payload.' });
    return;
  }

  const updated = await ReferralRewardModel.findOneAndUpdate(
    { _id: req.params.rewardRecordId, eligibilityStatus: 'pending_approval' },
    {
      $set: {
        eligibilityStatus: 'approved',
        approvedByUserId: req.auth!.userId,
        approvedAt: new Date(),
        ...(parsed.data.adminNotes ? { adminNotes: parsed.data.adminNotes } : {}),
      },
    },
    { new: true }
  );

  if (!updated) {
    res.status(409).json({
      ok: false,
      code: 'INVALID_REWARD_TRANSITION',
      message: 'Only rewards in "pending_approval" status can be approved.',
    });
    return;
  }

  await ReferralModel.updateOne(
    { _id: updated.referralId },
    { $set: { rewardEligibilityStatus: 'approved' } }
  );

  await AdminAuditLogModel.create({
    actorUserId: req.auth!.userId,
    actorRoles: req.auth!.roles,
    action: 'REFERRAL_REWARD_APPROVED',
    targetCollection: 'referralrewards',
    targetDocumentId: updated._id,
    summary: `Approved referral reward "${updated.rewardNameSnapshot || ''}"`,
    metadata: { previousStatus: 'pending_approval', nextStatus: 'approved' },
  });

  res.json({ ok: true, reward: updated });
});

/**
 * POST /api/admin/rewards/:rewardRecordId/decline
 * Mandatory reason; releases reserved quantity back to catalog.
 */
router.post('/rewards/:rewardRecordId/decline', requireRoles(REWARD_MANAGERS), async (req: AuthenticatedRequest, res) => {
  const parsed = declineRewardSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ ok: false, message: parsed.error.issues[0]?.message || 'Decline reason required.' });
    return;
  }

  const updated = await ReferralRewardModel.findOneAndUpdate(
    { _id: req.params.rewardRecordId, eligibilityStatus: 'pending_approval' },
    {
      $set: {
        eligibilityStatus: 'declined',
        declinedByUserId: req.auth!.userId,
        declinedAt: new Date(),
        declineReason: parsed.data.reason,
        quantityReserved: false,
        ...(parsed.data.adminNotes ? { adminNotes: parsed.data.adminNotes } : {}),
      },
    },
    { new: false }
  );

  if (!updated) {
    res.status(409).json({
      ok: false,
      code: 'INVALID_REWARD_TRANSITION',
      message: 'Only rewards in "pending_approval" status can be declined.',
    });
    return;
  }

  if (updated.quantityReserved && updated.rewardCatalogId) {
    await RewardCatalogModel.updateOne(
      { _id: updated.rewardCatalogId, availableQuantity: { $ne: null } },
      { $inc: { availableQuantity: 1 } }
    );
  }

  await AdminAuditLogModel.create({
    actorUserId: req.auth!.userId,
    actorRoles: req.auth!.roles,
    action: 'REFERRAL_REWARD_DECLINED',
    targetCollection: 'referralrewards',
    targetDocumentId: updated._id,
    summary: 'Declined referral reward assignment',
    metadata: { reason: parsed.data.reason, previousStatus: 'pending_approval', nextStatus: 'declined' },
  });

  res.json({ ok: true, message: 'Reward declined and reserved stock restored if applicable.' });
});

/**
 * POST /api/admin/rewards/:rewardRecordId/cancel
 * Mandatory reason; allowed from pending_approval or approved; restores reserved quantity.
 */
router.post('/rewards/:rewardRecordId/cancel', requireRoles(REWARD_MANAGERS), async (req: AuthenticatedRequest, res) => {
  const parsed = cancelRewardSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ ok: false, message: parsed.error.issues[0]?.message || 'Cancel reason required.' });
    return;
  }

  const prev = await ReferralRewardModel.findOneAndUpdate(
    {
      _id: req.params.rewardRecordId,
      eligibilityStatus: { $in: ['pending_approval', 'approved'] },
    },
    {
      $set: {
        eligibilityStatus: 'cancelled',
        cancelledByUserId: req.auth!.userId,
        cancelledAt: new Date(),
        cancelReason: parsed.data.reason,
        quantityReserved: false,
        ...(parsed.data.adminNotes ? { adminNotes: parsed.data.adminNotes } : {}),
      },
    },
    { new: false }
  );

  if (!prev) {
    res.status(409).json({
      ok: false,
      code: 'INVALID_REWARD_TRANSITION',
      message: 'Only "pending_approval" or "approved" rewards can be cancelled.',
    });
    return;
  }

  if (prev.quantityReserved && prev.rewardCatalogId) {
    await RewardCatalogModel.updateOne(
      { _id: prev.rewardCatalogId, availableQuantity: { $ne: null } },
      { $inc: { availableQuantity: 1 } }
    );
  }

  await AdminAuditLogModel.create({
    actorUserId: req.auth!.userId,
    actorRoles: req.auth!.roles,
    action: 'REFERRAL_REWARD_CANCELLED',
    targetCollection: 'referralrewards',
    targetDocumentId: prev._id,
    summary: 'Cancelled referral reward',
    metadata: {
      reason: parsed.data.reason,
      previousStatus: prev.eligibilityStatus,
      nextStatus: 'cancelled',
    },
  });

  res.json({ ok: true, message: 'Reward cancelled.' });
});

/**
 * POST /api/admin/rewards/:rewardRecordId/redeem
 * Atomic Approved -> Redeemed. Cannot redeem before approval or twice.
 */
router.post('/rewards/:rewardRecordId/redeem', requireRoles(REWARD_MANAGERS), async (req: AuthenticatedRequest, res) => {
  const parsed = redeemRewardSchema.safeParse(req.body ?? {});
  if (!parsed.success) {
    res.status(400).json({ ok: false, message: parsed.error.issues[0]?.message || 'Invalid redemption details.' });
    return;
  }

  const redemptionDate = parsed.data.redemptionDate
    ? parseUtcDateOnly(parsed.data.redemptionDate)
    : parseUtcDateOnly(new Date());

  const updated = await ReferralRewardModel.findOneAndUpdate(
    { _id: req.params.rewardRecordId, eligibilityStatus: 'approved' },
    {
      $set: {
        eligibilityStatus: 'redeemed',
        redeemedByUserId: req.auth!.userId,
        redeemedAt: new Date(),
        redemptionDate,
        deliveryMethod: parsed.data.deliveryMethod || undefined,
        deliveryReference: parsed.data.deliveryReference || undefined,
        ...(parsed.data.adminNotes ? { adminNotes: parsed.data.adminNotes } : {}),
      },
    },
    { new: true }
  );

  if (!updated) {
    res.status(409).json({
      ok: false,
      code: 'INVALID_REWARD_TRANSITION',
      message: 'Only "approved" rewards can be marked as redeemed (prevents redemption before approval or duplicate redemption).',
    });
    return;
  }

  await ReferralModel.updateOne(
    { _id: updated.referralId },
    { $set: { rewardEligibilityStatus: 'redeemed' } }
  );

  await AdminAuditLogModel.create({
    actorUserId: req.auth!.userId,
    actorRoles: req.auth!.roles,
    action: 'REFERRAL_REWARD_REDEEMED',
    targetCollection: 'referralrewards',
    targetDocumentId: updated._id,
    summary: `Marked referral reward "${updated.rewardNameSnapshot || ''}" as Redeemed`,
    metadata: {
      previousStatus: 'approved',
      nextStatus: 'redeemed',
      deliveryMethod: parsed.data.deliveryMethod || null,
      deliveryReference: parsed.data.deliveryReference || null,
    },
  });

  res.json({ ok: true, reward: updated });
});

export default router;
