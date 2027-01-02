import crypto from 'node:crypto';
import type { IReferralReward, RewardStatus } from '../models/referral.model.ts';

/**
 * Valid strict forward transitions for the Phase 6 Reward Lifecycle:
 *   eligible -> pending_approval -> approved -> redeemed
 *   pending_approval -> declined | cancelled
 *   approved -> cancelled
 * Backward transitions, duplicate approvals, and duplicate redemptions are blocked.
 */
const ALLOWED_TRANSITIONS: Record<RewardStatus, readonly RewardStatus[]> = {
  pending_probation: [],
  eligible: ['pending_approval'],
  pending_approval: ['approved', 'declined', 'cancelled'],
  approved: ['redeemed', 'cancelled'],
  redeemed: [],
  declined: [],
  cancelled: [],
};

export function isValidRewardTransition(from: RewardStatus, to: RewardStatus): boolean {
  return ALLOWED_TRANSITIONS[from]?.includes(to) ?? false;
}

export function generateRewardCode(name: string): string {
  const prefix = name
    .replace(/[^a-zA-Z]/g, '')
    .toUpperCase()
    .slice(0, 4)
    .padEnd(4, 'R');
  const suffix = crypto.randomBytes(2).toString('hex').toUpperCase();
  return `RW-${prefix}-${suffix}`;
}

export interface ReferrerRewardView {
  id: string;
  rewardName: string;
  rewardType: string | null;
  monetaryValue: number | null;
  currency: string;
  pointsValue: number | null;
  status: string;
  assignedAt: Date | null;
  approvedAt: Date | null;
  redemptionDate: Date | null;
  termsAndConditions: string;
}

/**
 * Strictly allow-listed projection for Candidate / Referrer dashboards.
 * NEVER exposes internal HR remarks, salary, employment details, probation notes,
 * other candidates' PII, or administrator audit logs.
 */
export function serializeRewardForOwner(
  record: IReferralReward & { _id: { toString(): string } }
): ReferrerRewardView {
  return {
    id: record._id.toString(),
    rewardName: record.rewardNameSnapshot || 'Reward Pending Selection',
    rewardType: record.rewardTypeSnapshot ?? null,
    monetaryValue: record.monetaryValueSnapshot ?? null,
    currency: record.currency || 'INR',
    pointsValue: record.pointsValueSnapshot ?? null,
    status: record.eligibilityStatus,
    assignedAt: record.assignedAt ?? null,
    approvedAt: record.approvedAt ?? null,
    redemptionDate: record.redemptionDate ?? record.redeemedAt ?? null,
    termsAndConditions: record.termsSnapshot || '',
  };
}
