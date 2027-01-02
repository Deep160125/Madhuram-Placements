import { z } from 'zod';
import { REWARD_TYPES } from '../models/referral.model.ts';

export const createCatalogItemSchema = z
  .object({
    rewardCode: z.string().trim().min(2).max(40).optional(),
    name: z.string().trim().min(2, 'Reward name is required.').max(160),
    description: z.string().trim().max(1500).optional().or(z.literal('')),
    rewardType: z.enum(REWARD_TYPES),
    monetaryValue: z.number().min(0).nullable().optional(),
    currency: z.string().trim().min(3).max(8).optional().default('INR'),
    pointsValue: z.number().int().min(0).nullable().optional(),
    termsAndConditions: z.string().trim().max(2500).optional().or(z.literal('')),
    availableQuantity: z.number().int().min(0).nullable().optional(),
    isActive: z.boolean().optional().default(true),
  })
  .strict();

export const updateCatalogItemSchema = z
  .object({
    name: z.string().trim().min(2).max(160).optional(),
    description: z.string().trim().max(1500).optional().or(z.literal('')),
    rewardType: z.enum(REWARD_TYPES).optional(),
    monetaryValue: z.number().min(0).nullable().optional(),
    currency: z.string().trim().min(3).max(8).optional(),
    pointsValue: z.number().int().min(0).nullable().optional(),
    termsAndConditions: z.string().trim().max(2500).optional().or(z.literal('')),
    availableQuantity: z.number().int().min(0).nullable().optional(),
  })
  .strict();

export const toggleCatalogStatusSchema = z
  .object({
    isActive: z.boolean(),
  })
  .strict();

export const assignRewardSchema = z
  .object({
    rewardCatalogId: z.string().trim().min(12, 'Valid reward catalog ID is required.'),
    adminNotes: z.string().trim().max(1500).optional().or(z.literal('')),
  })
  .strict();

export const approveRewardSchema = z
  .object({
    adminNotes: z.string().trim().max(1500).optional().or(z.literal('')),
  })
  .strict();

export const declineRewardSchema = z
  .object({
    reason: z.string().trim().min(5, 'A reason is required to decline a reward.').max(1500),
    adminNotes: z.string().trim().max(1500).optional().or(z.literal('')),
  })
  .strict();

export const cancelRewardSchema = z
  .object({
    reason: z.string().trim().min(5, 'A reason is required to cancel a reward.').max(1500),
    adminNotes: z.string().trim().max(1500).optional().or(z.literal('')),
  })
  .strict();

export const redeemRewardSchema = z
  .object({
    redemptionDate: z
      .string()
      .trim()
      .regex(/^\d{4}-\d{2}-\d{2}/, 'Date must be formatted as YYYY-MM-DD.')
      .optional(),
    deliveryMethod: z.string().trim().max(120).optional().or(z.literal('')),
    deliveryReference: z.string().trim().max(180).optional().or(z.literal('')),
    adminNotes: z.string().trim().max(1500).optional().or(z.literal('')),
  })
  .strict();
