import { z } from 'zod';
import { ALL_USER_CAPABILITIES, ALL_USER_ROLES } from '../models/roles.ts';

const passwordSchema = z
  .string()
  .min(8, 'Password must be at least 8 characters long.')
  .max(128, 'Password is too long.')
  .regex(/[A-Za-z]/, 'Password must include at least one letter.')
  .regex(/\d/, 'Password must include at least one number.');

const mobileSchema = z
  .string()
  .trim()
  .refine(
    (val) => {
      const digits = val.replace(/\D/g, '');
      return digits.length >= 10 && digits.length <= 15;
    },
    { message: 'Please enter a valid 10–15 digit mobile number.' }
  );

export const registerSchema = z
  .object({
    fullName: z.string().trim().min(2, 'Full name is required.').max(120),
    email: z.string().trim().email('Please enter a valid email address.').max(180),
    mobile: mobileSchema,
    password: passwordSchema,
    confirmPassword: z.string(),
    termsAccepted: z.literal(true, {
      errorMap: () => ({ message: 'You must accept the Terms & Conditions.' }),
    }),
    referralCode: z.string().trim().max(40).optional().or(z.literal('')),
    attributionSource: z
      .enum(['referral_link', 'referral_code_entry'])
      .optional()
      .default('referral_code_entry'),
    accountIntent: z
      .enum(['candidate', 'referrer', 'both'])
      .optional()
      .default('both'),
  })
  .strict()
  .refine((data) => data.password === data.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Passwords do not match.',
  });

export const loginSchema = z
  .object({
    identifier: z.string().trim().min(3, 'Enter your email address or mobile number.').max(180),
    password: z.string().min(1, 'Password is required.').max(128),
  })
  .strict();

export const forgotPasswordSchema = z
  .object({
    email: z.string().trim().email('Please enter a valid email address.').max(180),
  })
  .strict();

export const resetPasswordSchema = z
  .object({
    token: z.string().trim().min(16, 'Reset token is invalid.').max(200),
    newPassword: passwordSchema,
    confirmPassword: z.string(),
  })
  .strict()
  .refine((data) => data.newPassword === data.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Passwords do not match.',
  });

export const verifyEmailSchema = z
  .object({
    token: z.string().trim().min(16, 'Verification token is invalid.').max(200),
  })
  .strict();

export const resendVerificationSchema = z
  .object({
    email: z.string().trim().email('Please enter a valid email address.').max(180),
  })
  .strict();

export const sendMobileOtpSchema = z
  .object({
    mobile: mobileSchema.optional(),
  })
  .strict();

export const verifyMobileOtpSchema = z
  .object({
    otp: z.string().trim().regex(/^\d{6}$/, 'OTP must be a 6-digit number.'),
  })
  .strict();

/**
 * Strict schema explicitly REJECTING any attempt by users to send `roles`,
 * `accountStatus`, `isEmailVerified`, or `isMobileVerified` in profile updates.
 */
export const updateProfileSchema = z
  .object({
    fullName: z.string().trim().min(2).max(120).optional(),
    email: z.string().trim().email().max(180).optional(),
    mobile: mobileSchema.optional(),
    profileImage: z.string().trim().max(500).optional().or(z.literal('')),
    address: z.string().trim().max(300).optional().or(z.literal('')),
    city: z.string().trim().max(100).optional().or(z.literal('')),
    state: z.string().trim().max(100).optional().or(z.literal('')),
    country: z.string().trim().max(100).optional().or(z.literal('')),
    currentLocation: z.string().trim().max(150).optional().or(z.literal('')),
    totalExperienceYears: z.number().min(0).max(60).nullable().optional(),
    preferredIndustry: z.string().trim().max(120).optional().or(z.literal('')),
    bio: z.string().trim().max(1000).optional().or(z.literal('')),
    linkedinUrl: z.string().trim().max(300).optional().or(z.literal('')),
    capabilities: z.array(z.enum(ALL_USER_CAPABILITIES as [string, ...string[]])).optional(),
  })
  .strict();

export const adminUpdateRolesSchema = z
  .object({
    roles: z
      .array(z.enum(ALL_USER_ROLES as [string, ...string[]]))
      .min(1, 'At least one role is required.'),
  })
  .strict();
