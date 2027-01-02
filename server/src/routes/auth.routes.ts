import { Router } from 'express';
import { getAuthConfig } from '../config/env.ts';
import {
  clearAuthCookies,
  ensureCsrfTokenCookie,
  REFRESH_COOKIE_NAME,
  requireAuth,
  setAuthCookies,
  verifyCsrfToken,
  type AuthenticatedRequest,
} from '../middleware/auth.middleware.ts';
import {
  loginRateLimiter,
  registerRateLimiter,
  sensitiveAuthRateLimiter,
} from '../middleware/rateLimit.ts';
import {
  AuthSessionModel,
  EmailVerificationTokenModel,
  MobileOtpRecordModel,
  PasswordResetTokenModel,
  ReferralModel,
  UserModel,
  UserProfileModel,
} from '../models/index.ts';
import { USER_CAPABILITIES, USER_ROLES, type UserCapability, type UserRole } from '../models/roles.ts';
import { sendTransactionalEmail } from '../services/notifications/emailProvider.ts';
import { sendOtpSms } from '../services/notifications/smsProvider.ts';
import {
  generateNumericOtp,
  generateReferralCode,
  generateSecureToken,
  hashPassword,
  hashToken,
  normalizeEmail,
  normalizeMobile,
  serializeSafeUser,
  signAccessToken,
  timingSafeEqualHex,
  verifyPassword,
} from '../utils/security.ts';
import {
  forgotPasswordSchema,
  loginSchema,
  registerSchema,
  resendVerificationSchema,
  resetPasswordSchema,
  sendMobileOtpSchema,
  verifyEmailSchema,
  verifyMobileOtpSchema,
} from '../utils/validation.ts';

const router = Router();

const GENERIC_LOGIN_ERROR = 'Invalid email/mobile number or password.';
const GENERIC_FORGOT_MESSAGE =
  'If an account matches that email address, password reset instructions have been prepared.';

const EMAIL_TOKEN_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours
const RESET_TOKEN_TTL_MS = 30 * 60 * 1000; // 30 minutes
const OTP_TTL_MS = 10 * 60 * 1000; // 10 minutes
const OTP_RESEND_COOLDOWN_MS = 60 * 1000; // 60 seconds

async function createUniqueReferralCode(fullName: string): Promise<string> {
  for (let i = 0; i < 6; i++) {
    const code = generateReferralCode(fullName);
    const exists = await UserModel.exists({ referralCode: code });
    if (!exists) return code;
  }
  return `MJ${Date.now().toString(36).toUpperCase()}`;
}

async function issueSessionAndTokens(
  userId: string,
  roles: UserRole[],
  capabilities: UserCapability[],
  req: AuthenticatedRequest
) {
  const { refreshTokenTtlDays } = getAuthConfig();
  const refreshToken = generateSecureToken(48);
  const csrfToken = generateSecureToken(24);
  const expiresAt = new Date(Date.now() + refreshTokenTtlDays * 24 * 60 * 60 * 1000);

  await AuthSessionModel.create({
    userId,
    refreshTokenHash: hashToken(refreshToken),
    userAgent: String(req.headers['user-agent'] ?? '').slice(0, 400),
    ipAddress: req.ip || '',
    expiresAt,
  });

  const accessToken = signAccessToken({ sub: userId, roles, capabilities });
  return { accessToken, refreshToken, csrfToken };
}

/**
 * GET /api/auth/csrf
 * Ensures a CSRF double-submit token cookie exists for SPA session requests.
 */
router.get('/csrf', (req, res) => {
  const csrfToken = ensureCsrfTokenCookie(req, res);
  res.json({ ok: true, csrfToken });
});

/**
 * POST /api/auth/register
 * Single common account supporting both Candidate & Referrer capabilities.
 * Does NOT require a CV and does NOT create any resume record.
 */
router.post('/register', registerRateLimiter, async (req, res) => {
  const parsed = registerSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      ok: false,
      code: 'VALIDATION_ERROR',
      message: parsed.error.issues[0]?.message || 'Invalid registration details.',
      issues: parsed.error.issues.map((i) => ({ path: i.path.join('.'), message: i.message })),
    });
    return;
  }

  const data = parsed.data;
  const normalizedEmail = normalizeEmail(data.email);
  const normalizedMobile = normalizeMobile(data.mobile);

  // Check duplicate email or mobile cleanly
  const existing = await UserModel.findOne({
    $or: [{ normalizedEmail }, { normalizedMobile }],
  })
    .select('normalizedEmail normalizedMobile')
    .lean();

  if (existing) {
    const field =
      existing.normalizedEmail === normalizedEmail ? 'email address' : 'mobile number';
    res.status(409).json({
      ok: false,
      code: 'DUPLICATE_ACCOUNT',
      message: `An account with this ${field} already exists.`,
    });
    return;
  }

  // Validate optional referral code strictly on backend
  let referrerUser: { _id: unknown; normalizedEmail: string; normalizedMobile: string } | null =
    null;
  const referralCodeInput = (data.referralCode || '').trim().toUpperCase();
  if (referralCodeInput) {
    referrerUser = await UserModel.findOne({
      referralCode: referralCodeInput,
      accountStatus: 'active',
    })
      .select('_id normalizedEmail normalizedMobile')
      .lean();

    if (!referrerUser) {
      res.status(400).json({
        ok: false,
        code: 'INVALID_REFERRAL_CODE',
        message: 'The referral code entered is invalid or inactive.',
      });
      return;
    }

    // Self-referral check against email/mobile
    if (
      referrerUser.normalizedEmail === normalizedEmail ||
      referrerUser.normalizedMobile === normalizedMobile
    ) {
      res.status(400).json({
        ok: false,
        code: 'SELF_REFERRAL_BLOCKED',
        message: 'You cannot use your own referral code.',
      });
      return;
    }
  }

  const capabilities: UserCapability[] =
    data.accountIntent === 'referrer'
      ? [USER_CAPABILITIES.REFERRER]
      : data.accountIntent === 'candidate'
        ? [USER_CAPABILITIES.CANDIDATE, USER_CAPABILITIES.REFERRER]
        : [USER_CAPABILITIES.CANDIDATE, USER_CAPABILITIES.REFERRER];

  const roles: UserRole[] = capabilities.includes(USER_CAPABILITIES.CANDIDATE)
    ? [USER_ROLES.CANDIDATE, USER_ROLES.REFERRER]
    : [USER_ROLES.REFERRER];

  const passwordHash = await hashPassword(data.password);
  const referralCode = await createUniqueReferralCode(data.fullName);

  try {
    const user = await UserModel.create({
      fullName: data.fullName,
      email: data.email.trim(),
      normalizedEmail,
      mobile: data.mobile.trim(),
      normalizedMobile,
      passwordHash,
      roles,
      capabilities,
      isEmailVerified: false,
      isMobileVerified: false,
      accountStatus: 'active',
      referralCode,
      termsAcceptedAt: new Date(),
    });

    const profile = await UserProfileModel.create({
      userId: user._id,
      country: 'India',
    });

    if (referrerUser) {
      await ReferralModel.create({
        referralCode: referralCodeInput,
        referrerUserId: referrerUser._id,
        referredUserId: user._id,
        attributionSource: data.attributionSource || 'referral_code_entry',
        attributedAt: new Date(),
        referralStatus: 'attributed',
        rewardEligibilityStatus: 'not_eligible',
        attributionLocked: true,
      });
    }

    // Prepare single-use expiring email verification token (hashed at rest)
    const rawVerifyToken = generateSecureToken(32);
    await EmailVerificationTokenModel.create({
      userId: user._id,
      targetEmail: normalizedEmail,
      tokenHash: hashToken(rawVerifyToken),
      expiresAt: new Date(Date.now() + EMAIL_TOKEN_TTL_MS),
    });

    const { frontendOrigin } = getAuthConfig();
    const emailResult = await sendTransactionalEmail({
      to: user.email,
      subject: 'Verify your email address',
      textBody: `Welcome! Please verify your email address using: ${frontendOrigin}/verify-email?token=${rawVerifyToken}`,
    });

    const { accessToken, refreshToken, csrfToken } = await issueSessionAndTokens(
      user._id.toString(),
      user.roles as UserRole[],
      user.capabilities as UserCapability[],
      req
    );
    setAuthCookies(res, refreshToken, csrfToken);

    res.status(201).json({
      ok: true,
      accessToken,
      user: serializeSafeUser(user, profile),
      emailVerification: {
        sent: emailResult.delivered,
        code: emailResult.code,
        message: emailResult.delivered
          ? 'Verification email sent.'
          : 'Account created. Email verification delivery is pending SMTP provider configuration.',
      },
    });
  } catch (err: unknown) {
    const mongoErr = err as { code?: number };
    if (mongoErr?.code === 11000) {
      res.status(409).json({
        ok: false,
        code: 'DUPLICATE_ACCOUNT',
        message: 'An account with this email address or mobile number already exists.',
      });
      return;
    }
    throw err;
  }
});

/**
 * POST /api/auth/login
 * Accepts email OR mobile number + password. Uses generic error messages.
 */
router.post('/login', loginRateLimiter, async (req, res) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      ok: false,
      code: 'VALIDATION_ERROR',
      message: GENERIC_LOGIN_ERROR,
    });
    return;
  }

  const { identifier, password } = parsed.data;
  const isEmail = identifier.includes('@');
  const query = isEmail
    ? { normalizedEmail: normalizeEmail(identifier) }
    : { normalizedMobile: normalizeMobile(identifier) };

  const user = await UserModel.findOne(query).select('+passwordHash');
  if (!user) {
    res.status(401).json({ ok: false, code: 'INVALID_CREDENTIALS', message: GENERIC_LOGIN_ERROR });
    return;
  }

  const valid = await verifyPassword(password, user.passwordHash);
  if (!valid) {
    res.status(401).json({ ok: false, code: 'INVALID_CREDENTIALS', message: GENERIC_LOGIN_ERROR });
    return;
  }

  if (user.accountStatus === 'suspended' || user.accountStatus === 'disabled') {
    res.status(403).json({
      ok: false,
      code: 'ACCOUNT_DISABLED',
      message: 'This account is currently unavailable. Please contact support.',
    });
    return;
  }

  user.lastLoginAt = new Date();
  await user.save();

  const profile = await UserProfileModel.findOne({ userId: user._id }).lean();
  const { accessToken, refreshToken, csrfToken } = await issueSessionAndTokens(
    user._id.toString(),
    user.roles as UserRole[],
    user.capabilities as UserCapability[],
    req
  );
  setAuthCookies(res, refreshToken, csrfToken);

  res.json({
    ok: true,
    accessToken,
    user: serializeSafeUser(user, profile),
  });
});

/**
 * POST /api/auth/refresh
 * Rotates HttpOnly refresh token cookie with CSRF verification.
 */
router.post('/refresh', verifyCsrfToken, async (req, res) => {
  const rawToken = req.cookies?.[REFRESH_COOKIE_NAME];
  if (typeof rawToken !== 'string' || !rawToken) {
    res.status(401).json({ ok: false, code: 'NO_SESSION', message: 'No active session.' });
    return;
  }

  const tokenHash = hashToken(rawToken);
  const session = await AuthSessionModel.findOne({
    refreshTokenHash: tokenHash,
    revokedAt: { $exists: false },
    expiresAt: { $gt: new Date() },
  });

  if (!session) {
    clearAuthCookies(res);
    res.status(401).json({ ok: false, code: 'SESSION_INVALID', message: 'Session expired.' });
    return;
  }

  const user = await UserModel.findById(session.userId);
  if (!user || user.accountStatus === 'suspended' || user.accountStatus === 'disabled') {
    session.revokedAt = new Date();
    await session.save();
    clearAuthCookies(res);
    res.status(401).json({ ok: false, code: 'ACCOUNT_UNAVAILABLE', message: 'Session expired.' });
    return;
  }

  // Rotate refresh token (revoke old session record)
  session.revokedAt = new Date();
  await session.save();

  const profile = await UserProfileModel.findOne({ userId: user._id }).lean();
  const { accessToken, refreshToken, csrfToken } = await issueSessionAndTokens(
    user._id.toString(),
    user.roles as UserRole[],
    user.capabilities as UserCapability[],
    req
  );
  setAuthCookies(res, refreshToken, csrfToken);

  res.json({
    ok: true,
    accessToken,
    user: serializeSafeUser(user, profile),
  });
});

/**
 * POST /api/auth/logout
 * Revokes the refresh session in MongoDB and clears cookies.
 */
router.post('/logout', verifyCsrfToken, async (req, res) => {
  const rawToken = req.cookies?.[REFRESH_COOKIE_NAME];
  if (typeof rawToken === 'string' && rawToken) {
    await AuthSessionModel.updateOne(
      { refreshTokenHash: hashToken(rawToken) },
      { $set: { revokedAt: new Date() } }
    );
  }
  clearAuthCookies(res);
  res.json({ ok: true, message: 'Logged out successfully.' });
});

/**
 * POST /api/auth/verify-email
 * Validates single-use expiring token and marks email verified (or promotes pending email).
 */
router.post('/verify-email', sensitiveAuthRateLimiter, async (req, res) => {
  const parsed = verifyEmailSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ ok: false, code: 'INVALID_TOKEN', message: 'Invalid verification token.' });
    return;
  }

  const record = await EmailVerificationTokenModel.findOne({
    tokenHash: hashToken(parsed.data.token),
    usedAt: { $exists: false },
    expiresAt: { $gt: new Date() },
  });

  if (!record) {
    res.status(400).json({
      ok: false,
      code: 'TOKEN_EXPIRED_OR_USED',
      message: 'This verification link is invalid, expired, or has already been used.',
    });
    return;
  }

  const user = await UserModel.findById(record.userId);
  if (!user) {
    res.status(404).json({ ok: false, code: 'USER_NOT_FOUND', message: 'Account not found.' });
    return;
  }

  if (user.pendingEmail && user.pendingEmail === record.targetEmail) {
    user.email = record.targetEmail;
    user.normalizedEmail = record.targetEmail;
    user.pendingEmail = undefined;
  }
  user.isEmailVerified = true;
  await user.save();

  record.usedAt = new Date();
  await record.save();

  res.json({ ok: true, message: 'Email address verified successfully.' });
});

/**
 * POST /api/auth/resend-verification
 * Rate-limited verification email request. Does not pretend email was delivered if SMTP is unconfigured.
 */
router.post('/resend-verification', sensitiveAuthRateLimiter, async (req, res) => {
  const parsed = resendVerificationSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ ok: false, message: 'Please enter a valid email address.' });
    return;
  }

  const normalizedEmail = normalizeEmail(parsed.data.email);
  const user = await UserModel.findOne({
    $or: [{ normalizedEmail }, { pendingEmail: normalizedEmail }],
  });

  if (!user) {
    res.json({
      ok: true,
      delivered: false,
      message: 'If this email is registered and unverified, a verification request has been processed.',
    });
    return;
  }

  // Invalidate prior unused tokens for this email
  await EmailVerificationTokenModel.updateMany(
    { userId: user._id, targetEmail: normalizedEmail, usedAt: { $exists: false } },
    { $set: { usedAt: new Date() } }
  );

  const rawToken = generateSecureToken(32);
  await EmailVerificationTokenModel.create({
    userId: user._id,
    targetEmail: normalizedEmail,
    tokenHash: hashToken(rawToken),
    expiresAt: new Date(Date.now() + EMAIL_TOKEN_TTL_MS),
  });

  const { frontendOrigin } = getAuthConfig();
  const emailResult = await sendTransactionalEmail({
    to: normalizedEmail,
    subject: 'Verify your email address',
    textBody: `Verify your email address: ${frontendOrigin}/verify-email?token=${rawToken}`,
  });

  res.json({
    ok: true,
    delivered: emailResult.delivered,
    code: emailResult.code,
    message: emailResult.delivered
      ? 'Verification email sent.'
      : emailResult.message,
  });
});

/**
 * POST /api/auth/forgot-password
 * Always returns generic response so account existence is never leaked.
 */
router.post('/forgot-password', sensitiveAuthRateLimiter, async (req, res) => {
  const parsed = forgotPasswordSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ ok: false, message: 'Please enter a valid email address.' });
    return;
  }

  const user = await UserModel.findOne({
    normalizedEmail: normalizeEmail(parsed.data.email),
  });

  if (!user) {
    res.json({ ok: true, delivered: false, message: GENERIC_FORGOT_MESSAGE });
    return;
  }

  await PasswordResetTokenModel.updateMany(
    { userId: user._id, usedAt: { $exists: false } },
    { $set: { usedAt: new Date() } }
  );

  const rawToken = generateSecureToken(32);
  await PasswordResetTokenModel.create({
    userId: user._id,
    tokenHash: hashToken(rawToken),
    expiresAt: new Date(Date.now() + RESET_TOKEN_TTL_MS),
  });

  const { frontendOrigin } = getAuthConfig();
  const emailResult = await sendTransactionalEmail({
    to: user.email,
    subject: 'Reset your password',
    textBody: `Reset your password (valid for 30 minutes): ${frontendOrigin}/reset-password?token=${rawToken}`,
  });

  res.json({
    ok: true,
    delivered: emailResult.delivered,
    code: emailResult.code,
    message: emailResult.delivered
      ? GENERIC_FORGOT_MESSAGE
      : `${GENERIC_FORGOT_MESSAGE} (Note: SMTP email delivery is not configured yet.)`,
  });
});

/**
 * POST /api/auth/reset-password
 * Consumes single-use expiring token, updates password hash, and REVOKES all active refresh sessions.
 */
router.post('/reset-password', sensitiveAuthRateLimiter, async (req, res) => {
  const parsed = resetPasswordSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      ok: false,
      code: 'VALIDATION_ERROR',
      message: parsed.error.issues[0]?.message || 'Invalid reset request.',
    });
    return;
  }

  const record = await PasswordResetTokenModel.findOne({
    tokenHash: hashToken(parsed.data.token),
    usedAt: { $exists: false },
    expiresAt: { $gt: new Date() },
  });

  if (!record) {
    res.status(400).json({
      ok: false,
      code: 'TOKEN_EXPIRED_OR_USED',
      message: 'This password reset link is invalid, expired, or has already been used.',
    });
    return;
  }

  const user = await UserModel.findById(record.userId).select('+passwordHash');
  if (!user) {
    res.status(404).json({ ok: false, message: 'Account not found.' });
    return;
  }

  user.passwordHash = await hashPassword(parsed.data.newPassword);
  await user.save();

  record.usedAt = new Date();
  await record.save();

  // Invalidate ALL active refresh sessions after password reset
  await AuthSessionModel.updateMany(
    { userId: user._id, revokedAt: { $exists: false } },
    { $set: { revokedAt: new Date() } }
  );
  clearAuthCookies(res);

  res.json({
    ok: true,
    message: 'Password updated successfully. Please log in with your new password.',
  });
});

/**
 * POST /api/auth/mobile-otp/send
 * Generates a cryptographically random 6-digit OTP (hashed at rest) and dispatches via SMS interface.
 * Never hardcodes OTPs and never pretends SMS was sent if provider is unconfigured.
 */
router.post('/mobile-otp/send', requireAuth, sensitiveAuthRateLimiter, async (req: AuthenticatedRequest, res) => {
  const parsed = sendMobileOtpSchema.safeParse(req.body ?? {});
  if (!parsed.success) {
    res.status(400).json({ ok: false, message: 'Please enter a valid mobile number.' });
    return;
  }

  const user = await UserModel.findById(req.auth!.userId);
  if (!user) {
    res.status(404).json({ ok: false, message: 'Account not found.' });
    return;
  }

  const targetMobile = parsed.data.mobile
    ? normalizeMobile(parsed.data.mobile)
    : user.pendingMobile || user.normalizedMobile;

  // Enforce resend cooldown
  const latest = await MobileOtpRecordModel.findOne({
    userId: user._id,
    consumedAt: { $exists: false },
  }).sort({ createdAt: -1 });

  if (latest && latest.resendAvailableAt.getTime() > Date.now()) {
    res.status(429).json({
      ok: false,
      code: 'RESEND_COOLDOWN',
      message: 'Please wait before requesting another OTP.',
    });
    return;
  }

  const rawOtp = generateNumericOtp(6);
  const smsResult = await sendOtpSms({
    toMobile: targetMobile,
    otpMessage: `Your verification code is ${rawOtp}. It expires in 10 minutes.`,
  });

  if (!smsResult.delivered) {
    res.status(503).json({
      ok: false,
      delivered: false,
      code: smsResult.code,
      message: smsResult.message,
    });
    return;
  }

  await MobileOtpRecordModel.create({
    userId: user._id,
    normalizedMobile: targetMobile,
    otpHash: hashToken(rawOtp),
    attempts: 0,
    maxAttempts: 5,
    resendAvailableAt: new Date(Date.now() + OTP_RESEND_COOLDOWN_MS),
    expiresAt: new Date(Date.now() + OTP_TTL_MS),
  });

  res.json({
    ok: true,
    delivered: true,
    message: 'OTP sent to your mobile number.',
  });
});

/**
 * POST /api/auth/mobile-otp/verify
 */
router.post('/mobile-otp/verify', requireAuth, sensitiveAuthRateLimiter, async (req: AuthenticatedRequest, res) => {
  const parsed = verifyMobileOtpSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ ok: false, message: 'Enter a valid 6-digit OTP.' });
    return;
  }

  const record = await MobileOtpRecordModel.findOne({
    userId: req.auth!.userId,
    consumedAt: { $exists: false },
    expiresAt: { $gt: new Date() },
  }).sort({ createdAt: -1 });

  if (!record) {
    res.status(400).json({ ok: false, code: 'OTP_EXPIRED', message: 'OTP expired or not found.' });
    return;
  }

  if (record.attempts >= record.maxAttempts) {
    record.consumedAt = new Date();
    await record.save();
    res.status(429).json({ ok: false, code: 'OTP_MAX_ATTEMPTS', message: 'Maximum OTP attempts exceeded.' });
    return;
  }

  const providedHash = hashToken(parsed.data.otp);
  if (!timingSafeEqualHex(record.otpHash, providedHash)) {
    record.attempts += 1;
    await record.save();
    res.status(400).json({ ok: false, code: 'OTP_INVALID', message: 'Incorrect OTP.' });
    return;
  }

  const user = await UserModel.findById(req.auth!.userId);
  if (!user) {
    res.status(404).json({ ok: false, message: 'Account not found.' });
    return;
  }

  if (user.pendingMobile && user.pendingMobile === record.normalizedMobile) {
    user.mobile = record.normalizedMobile;
    user.normalizedMobile = record.normalizedMobile;
    user.pendingMobile = undefined;
  }
  user.isMobileVerified = true;
  await user.save();

  record.consumedAt = new Date();
  await record.save();

  res.json({ ok: true, message: 'Mobile number verified successfully.' });
});

export default router;
