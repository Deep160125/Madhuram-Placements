import { Router } from 'express';
import { requireAuth, type AuthenticatedRequest } from '../middleware/auth.middleware.ts';
import { CandidateIdentityModel, ReferralModel, UserModel, UserProfileModel } from '../models/index.ts';
import { USER_CAPABILITIES, USER_ROLES, type UserCapability } from '../models/roles.ts';
import { normalizeEmail, normalizeMobile, serializeSafeUser } from '../utils/security.ts';
import { updateProfileSchema } from '../utils/validation.ts';

const router = Router();

/**
 * GET /api/users/me
 * Returns current authenticated user, profile, and basic referral count.
 */
router.get('/me', requireAuth, async (req: AuthenticatedRequest, res) => {
  const user = await UserModel.findById(req.auth!.userId);
  if (!user) {
    res.status(404).json({ ok: false, message: 'Account not found.' });
    return;
  }
  const [profile, referralCount] = await Promise.all([
    UserProfileModel.findOne({ userId: user._id }).lean(),
    ReferralModel.countDocuments({
      referrerUserId: user._id,
      referralStatus: { $in: ['attributed', 'flagged_duplicate'] },
    }),
  ]);

  res.json({
    ok: true,
    user: serializeSafeUser(user, profile),
    referralSummary: {
      referralCode: user.referralCode,
      attributedReferrals: referralCount,
    },
  });
});

/**
 * PATCH /api/users/me/profile
 * Allows updating personal details safely.
 * - Explicitly REJECTS attempts to modify `roles` or `accountStatus` (via strict Zod schema).
 * - Changes to email or mobile stage them as pending & require verification.
 */
router.patch('/me/profile', requireAuth, async (req: AuthenticatedRequest, res) => {
  const parsed = updateProfileSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      ok: false,
      code: 'VALIDATION_ERROR',
      message: 'One or more fields are invalid or not permitted to be modified.',
      issues: parsed.error.issues.map((i) => ({ path: i.path.join('.'), message: i.message })),
    });
    return;
  }

  const data = parsed.data;
  const user = await UserModel.findById(req.auth!.userId);
  if (!user) {
    res.status(404).json({ ok: false, message: 'Account not found.' });
    return;
  }

  if (data.fullName) user.fullName = data.fullName;

  if (data.email) {
    const nextEmail = normalizeEmail(data.email);
    if (nextEmail !== user.normalizedEmail) {
      const taken = await UserModel.exists({
        _id: { $ne: user._id },
        normalizedEmail: nextEmail,
      });
      if (taken) {
        res.status(409).json({ ok: false, message: 'That email address is already in use.' });
        return;
      }
      user.pendingEmail = nextEmail;
      user.isEmailVerified = false;
    }
  }

  if (data.mobile) {
    const nextMobile = normalizeMobile(data.mobile);
    if (nextMobile !== user.normalizedMobile) {
      const taken = await UserModel.exists({
        _id: { $ne: user._id },
        normalizedMobile: nextMobile,
      });
      if (taken) {
        res.status(409).json({ ok: false, message: 'That mobile number is already in use.' });
        return;
      }
      user.pendingMobile = nextMobile;
      user.isMobileVerified = false;
    }
  }

  // Only allow safe self-service capability updates (candidate/referrer), NEVER admin roles
  if (data.capabilities && data.capabilities.length > 0) {
    const mergedCaps = new Set<UserCapability>(user.capabilities as UserCapability[]);
    for (const cap of data.capabilities) {
      if (cap === USER_CAPABILITIES.CANDIDATE || cap === USER_CAPABILITIES.REFERRER) {
        mergedCaps.add(cap);
      }
    }
    user.capabilities = Array.from(mergedCaps);
    if (mergedCaps.has(USER_CAPABILITIES.CANDIDATE) && !user.roles.includes(USER_ROLES.CANDIDATE)) {
      user.roles.push(USER_ROLES.CANDIDATE);
    }
    if (mergedCaps.has(USER_CAPABILITIES.REFERRER) && !user.roles.includes(USER_ROLES.REFERRER)) {
      user.roles.push(USER_ROLES.REFERRER);
    }
  }

  await user.save();

  const profileUpdate: Record<string, unknown> = {};
  const profileFields = [
    'profileImage',
    'address',
    'city',
    'state',
    'country',
    'currentLocation',
    'totalExperienceYears',
    'preferredIndustry',
    'bio',
    'linkedinUrl',
  ] as const;

  for (const field of profileFields) {
    if (data[field] !== undefined) {
      profileUpdate[field] = data[field] === null ? undefined : data[field];
    }
  }

  const profile = await UserProfileModel.findOneAndUpdate(
    { userId: user._id },
    { $set: profileUpdate },
    { new: true, upsert: true }
  );

  // Keep CandidateIdentity in sync if this account already has a candidate record
  const candidateSync: Record<string, unknown> = { fullName: user.fullName };
  if (data.city !== undefined) candidateSync.currentCity = data.city || undefined;
  if (data.state !== undefined) candidateSync.state = data.state || undefined;
  if (data.preferredIndustry !== undefined) {
    candidateSync.preferredIndustry = data.preferredIndustry || undefined;
  }
  if (data.linkedinUrl !== undefined) {
    candidateSync.linkedinUrl = data.linkedinUrl || undefined;
  }
  if (data.totalExperienceYears !== undefined) {
    candidateSync.totalExperienceYears = data.totalExperienceYears ?? undefined;
  }
  await CandidateIdentityModel.updateOne(
    { userId: user._id },
    { $set: candidateSync }
  );

  res.json({
    ok: true,
    user: serializeSafeUser(user, profile),
    message:
      user.pendingEmail || user.pendingMobile
        ? 'Profile updated. Please verify your newly requested email/mobile number before it is treated as verified.'
        : 'Profile updated successfully.',
  });
});

/**
 * POST /api/users/me/capabilities/enable-candidate
 * Allows a referrer-only account to enable candidate capability on the SAME account.
 */
router.post('/me/capabilities/enable-candidate', requireAuth, async (req: AuthenticatedRequest, res) => {
  const user = await UserModel.findById(req.auth!.userId);
  if (!user) {
    res.status(404).json({ ok: false, message: 'Account not found.' });
    return;
  }

  if (!user.capabilities.includes(USER_CAPABILITIES.CANDIDATE)) {
    user.capabilities.push(USER_CAPABILITIES.CANDIDATE);
  }
  if (!user.roles.includes(USER_ROLES.CANDIDATE)) {
    user.roles.push(USER_ROLES.CANDIDATE);
  }
  await user.save();

  const profile = await UserProfileModel.findOne({ userId: user._id }).lean();
  res.json({
    ok: true,
    user: serializeSafeUser(user, profile),
    message: 'Candidate capability enabled on your existing account.',
  });
});

export default router;
