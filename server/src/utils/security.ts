import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import jwt, { type SignOptions } from 'jsonwebtoken';
import { getAuthConfig } from '../config/env.ts';
import type { IUser, IUserProfile } from '../models/user.model.ts';
import type { UserCapability, UserRole } from '../models/roles.ts';

const BCRYPT_ROUNDS = 12;

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

/**
 * Consistently normalises mobile numbers to digits only (keeping Indian 10-digit numbers
 * prefixed consistently as 91XXXXXXXXXX when 10 digits are entered).
 */
export function normalizeMobile(mobile: string): string {
  const digits = mobile.replace(/\D/g, '');
  if (digits.length === 10) {
    return `91${digits}`;
  }
  return digits;
}

export async function hashPassword(plainPassword: string): Promise<string> {
  return bcrypt.hash(plainPassword, BCRYPT_ROUNDS);
}

export async function verifyPassword(
  plainPassword: string,
  passwordHash: string
): Promise<boolean> {
  if (!plainPassword || !passwordHash) return false;
  return bcrypt.compare(plainPassword, passwordHash);
}

export function generateSecureToken(bytes = 32): string {
  return crypto.randomBytes(bytes).toString('base64url');
}

export function hashToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

export function generateNumericOtp(digits = 6): string {
  const min = 10 ** (digits - 1);
  const max = 10 ** digits;
  return String(crypto.randomInt(min, max));
}

export function generateReferralCode(fullName: string): string {
  const letters = fullName
    .replace(/[^a-zA-Z]/g, '')
    .toUpperCase()
    .slice(0, 4)
    .padEnd(4, 'X');
  const suffix = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `MJ${letters}${suffix}`;
}

export interface AccessTokenPayload {
  sub: string;
  roles: UserRole[];
  capabilities: UserCapability[];
  type: 'access';
}

export function signAccessToken(payload: Omit<AccessTokenPayload, 'type'>): string {
  const { jwtSecret, accessTokenTtl } = getAuthConfig();
  return jwt.sign(
    { ...payload, type: 'access' } satisfies AccessTokenPayload,
    jwtSecret,
    { expiresIn: accessTokenTtl as SignOptions['expiresIn'] }
  );
}

export function verifyAccessToken(token: string): AccessTokenPayload {
  const { jwtSecret } = getAuthConfig();
  const decoded = jwt.verify(token, jwtSecret) as AccessTokenPayload;
  if (!decoded || decoded.type !== 'access' || !decoded.sub) {
    throw new Error('Invalid access token payload.');
  }
  return decoded;
}

export function timingSafeEqualHex(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export function serializeSafeUser(
  user: IUser & { _id: { toString(): string } },
  profile?: IUserProfile | null
) {
  return {
    id: user._id.toString(),
    fullName: user.fullName,
    email: user.email,
    mobile: user.mobile,
    roles: user.roles,
    capabilities: user.capabilities,
    isEmailVerified: user.isEmailVerified,
    isMobileVerified: user.isMobileVerified,
    pendingEmail: user.pendingEmail ?? null,
    pendingMobile: user.pendingMobile ?? null,
    accountStatus: user.accountStatus,
    referralCode: user.referralCode,
    lastLoginAt: user.lastLoginAt ?? null,
    createdAt: user.createdAt,
    profile: profile
      ? {
          profileImage: profile.profileImage ?? '',
          address: profile.address ?? '',
          city: profile.city ?? '',
          state: profile.state ?? '',
          country: profile.country ?? 'India',
          currentLocation: profile.currentLocation ?? '',
          totalExperienceYears: profile.totalExperienceYears ?? null,
          preferredIndustry: profile.preferredIndustry ?? '',
          bio: profile.bio ?? '',
          linkedinUrl: profile.linkedinUrl ?? '',
        }
      : null,
  };
}
