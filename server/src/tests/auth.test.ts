import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import { hasAnyRole } from '../middleware/auth.middleware.ts';
import { ReferralModel } from '../models/referral.model.ts';
import { ADMIN_ROLES, USER_CAPABILITIES, USER_ROLES } from '../models/roles.ts';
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
  verifyAccessToken,
  verifyPassword,
} from '../utils/security.ts';
import {
  loginSchema,
  registerSchema,
  resetPasswordSchema,
  updateProfileSchema,
} from '../utils/validation.ts';

process.env.JWT_SECRET = 'test-only-secret-key-at-least-32-chars-long!!';

describe('Normalization & Password Security', () => {
  it('normalizes emails consistently', () => {
    assert.equal(normalizeEmail('  User.Name@Example.COM '), 'user.name@example.com');
  });

  it('normalizes 10-digit Indian mobile numbers consistently', () => {
    assert.equal(normalizeMobile('98765 43210'), '919876543210');
    assert.equal(normalizeMobile('+91-98765-43210'), '919876543210');
  });

  it('hashes and verifies passwords using bcrypt without storing plaintext', async () => {
    const hash = await hashPassword('StrongPass123');
    assert.notEqual(hash, 'StrongPass123');
    assert.equal(await verifyPassword('StrongPass123', hash), true);
    assert.equal(await verifyPassword('WrongPass123', hash), false);
  });

  it('generates SHA-256 token hashes and compares securely', () => {
    const raw = generateSecureToken(32);
    const h1 = hashToken(raw);
    const h2 = hashToken(raw);
    assert.equal(h1.length, 64);
    assert.equal(timingSafeEqualHex(h1, h2), true);
    assert.equal(timingSafeEqualHex(h1, hashToken('other-token')), false);
  });

  it('generates 6-digit OTPs and uppercase referral codes', () => {
    const otp = generateNumericOtp(6);
    assert.match(otp, /^\d{6}$/);
    const code = generateReferralCode('Deep Agrawal');
    assert.match(code, /^MJ[A-Z]{4}[A-F0-9]{6}$/);
  });
});

describe('JWT Signing & Expiry', () => {
  it('signs and verifies access token with dual candidate + referrer capabilities', () => {
    const token = signAccessToken({
      sub: new mongoose.Types.ObjectId().toString(),
      roles: [USER_ROLES.CANDIDATE, USER_ROLES.REFERRER],
      capabilities: [USER_CAPABILITIES.CANDIDATE, USER_CAPABILITIES.REFERRER],
    });
    const decoded = verifyAccessToken(token);
    assert.equal(decoded.type, 'access');
    assert.deepEqual(decoded.capabilities, ['candidate', 'referrer']);
  });

  it('rejects expired JWT tokens', () => {
    const expired = jwt.sign(
      { sub: '123', roles: ['candidate'], capabilities: ['candidate'], type: 'access' },
      process.env.JWT_SECRET!,
      { expiresIn: -10 }
    );
    assert.throws(() => verifyAccessToken(expired));
  });
});

describe('Validation & Mass-Assignment Protection', () => {
  it('accepts valid registration without CV and with optional referral code', () => {
    const parsed = registerSchema.safeParse({
      fullName: 'Aarav Shah',
      email: 'aarav@example.com',
      mobile: '9876543210',
      password: 'Password123',
      confirmPassword: 'Password123',
      termsAccepted: true,
      referralCode: 'MJABCD123456',
      accountIntent: 'referrer',
    });
    assert.equal(parsed.success, true);
  });

  it('rejects mismatched passwords or missing terms', () => {
    const bad = registerSchema.safeParse({
      fullName: 'Aarav Shah',
      email: 'aarav@example.com',
      mobile: '9876543210',
      password: 'Password123',
      confirmPassword: 'Password999',
      termsAccepted: false,
    });
    assert.equal(bad.success, false);
  });

  it('validates login and password reset schemas', () => {
    assert.equal(loginSchema.safeParse({ identifier: 'a@b.com', password: 'x' }).success, true);
    assert.equal(
      resetPasswordSchema.safeParse({
        token: 'a'.repeat(32),
        newPassword: 'NewPassword1',
        confirmPassword: 'NewPassword2',
      }).success,
      false
    );
  });

  it('strictly blocks normal users from modifying administrative roles via profile update', () => {
    const attempt = updateProfileSchema.safeParse({
      fullName: 'Aarav Shah',
      roles: [USER_ROLES.SUPER_ADMIN],
    });
    assert.equal(attempt.success, false);

    const statusAttempt = updateProfileSchema.safeParse({
      accountStatus: 'active',
      isEmailVerified: true,
    });
    assert.equal(statusAttempt.success, false);
  });
});

describe('RBAC & Safe Serialization', () => {
  it('blocks normal candidate/referrer from admin routes', () => {
    assert.equal(hasAnyRole([USER_ROLES.CANDIDATE, USER_ROLES.REFERRER], ADMIN_ROLES), false);
  });

  it('permits super_admin on admin routes', () => {
    assert.equal(hasAnyRole([USER_ROLES.SUPER_ADMIN], ADMIN_ROLES), true);
  });

  it('never exposes passwordHash in serialized user objects', () => {
    const fakeId = new mongoose.Types.ObjectId();
    const out = serializeSafeUser({
      _id: fakeId,
      fullName: 'Test User',
      email: 'test@example.com',
      normalizedEmail: 'test@example.com',
      mobile: '9876543210',
      normalizedMobile: '919876543210',
      passwordHash: '$2a$12$SECRET_HASH_MUST_NOT_LEAK',
      roles: [USER_ROLES.CANDIDATE, USER_ROLES.REFERRER],
      capabilities: [USER_CAPABILITIES.CANDIDATE, USER_CAPABILITIES.REFERRER],
      isEmailVerified: false,
      isMobileVerified: false,
      accountStatus: 'active',
      referralCode: 'MJTEST123456',
      termsAcceptedAt: new Date(),
      createdAt: new Date(),
      updatedAt: new Date(),
    });
    assert.equal('passwordHash' in out, false);
  });
});

describe('Self-Referral Schema Guard', () => {
  it('rejects self-referral when referrerUserId equals referredUserId', async () => {
    const sameId = new mongoose.Types.ObjectId();
    const doc = new ReferralModel({
      referralCode: 'MJTEST123456',
      referrerUserId: sameId,
      referredUserId: sameId,
      attributionSource: 'referral_code_entry',
    });
    await assert.rejects(() => doc.validate(), /Self-referral is not permitted/);
  });
});

describe('Email & SMS Provider Interfaces (Honest Unconfigured State)', () => {
  it('reports PROVIDER_NOT_CONFIGURED instead of pretending email was delivered', async () => {
    const res = await sendTransactionalEmail({
      to: 'test@example.com',
      subject: 'Test',
      textBody: 'Test body',
    });
    assert.equal(res.delivered, false);
    assert.equal(res.code, 'PROVIDER_NOT_CONFIGURED');
  });

  it('reports PROVIDER_NOT_CONFIGURED instead of pretending SMS OTP was sent', async () => {
    const res = await sendOtpSms({
      toMobile: '919876543210',
      otpMessage: 'Test OTP message',
    });
    assert.equal(res.delivered, false);
    assert.equal(res.code, 'PROVIDER_NOT_CONFIGURED');
  });
});
