import { Router } from 'express';
import { requireAuth, type AuthenticatedRequest } from '../middleware/auth.middleware.ts';
import { ReferralRewardModel } from '../models/index.ts';
import { serializeRewardForOwner } from '../utils/rewards.ts';

const router = Router();

router.use(requireAuth);

/**
 * GET /api/rewards/my
 * Strictly owner-scoped read-only reward visibility for Candidates and Referrers.
 * Never exposes HR remarks, salary, employment data, probation notes, other candidates' PII, or audit logs.
 */
router.get('/my', async (req: AuthenticatedRequest, res) => {
  const rewards = await ReferralRewardModel.find({
    referrerUserId: req.auth!.userId,
  })
    .sort({ updatedAt: -1 })
    .lean();

  res.json({
    ok: true,
    rewards: rewards.map((r) => serializeRewardForOwner(r)),
  });
});

export default router;
