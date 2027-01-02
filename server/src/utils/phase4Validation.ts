import { z } from 'zod';

export const adminCorrectAttributionSchema = z
  .object({
    newReferrerUserId: z.string().trim().min(12, 'Valid referrer user ID is required.'),
    reason: z.string().trim().min(5, 'A reason for the attribution change is required.').max(1000),
    notes: z.string().trim().max(1500).optional().or(z.literal('')),
  })
  .strict();

export const adminReviewReferralSchema = z
  .object({
    referralStatus: z.enum(['attributed', 'flagged_duplicate', 'voided_self_referral', 'voided_admin']),
    notes: z.string().trim().max(1500).optional().or(z.literal('')),
  })
  .strict();
