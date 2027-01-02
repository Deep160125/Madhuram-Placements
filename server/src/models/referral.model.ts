import mongoose, { Schema, type Model, type Types } from 'mongoose';

export interface IReferralAttributionChange {
  previousReferrerUserId: Types.ObjectId;
  newReferrerUserId: Types.ObjectId;
  changedByUserId: Types.ObjectId;
  reason: string;
  changedAt: Date;
}

/**
 * Collection: referrals
 * Enforces:
 * - One referring user per referred user (`referredUserId` unique sparse)
 * - One referring user per candidate identity (`candidateIdentityId` unique sparse)
 * - Self-referral blocked at schema validation level
 * - `rewardEligibilityStatus` defaults strictly to `not_eligible` and is ONLY unlocked
 *   after HR manually confirms probation completion (Phase 5) and admin approval (Phase 6).
 */
export interface IReferral {
  referrerUserId: Types.ObjectId;
  referredUserId?: Types.ObjectId;
  candidateIdentityId?: Types.ObjectId;
  referralCode: string;
  attributionSource: 'referral_link' | 'referral_code_entry' | 'admin_entry';
  attributedAt: Date;
  referralStatus: 'attributed' | 'flagged_duplicate' | 'voided_self_referral' | 'voided_admin';
  rewardEligibilityStatus:
    | 'not_eligible'
    | 'pending_hr_probation'
    | 'eligible'
    | 'approved'
    | 'redeemed';
  attributionLocked: boolean;
  attributionHistory: IReferralAttributionChange[];
  notes?: string;
  createdAt: Date;
  updatedAt: Date;
}

const attributionChangeSchema = new Schema<IReferralAttributionChange>(
  {
    previousReferrerUserId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    newReferrerUserId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    changedByUserId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    reason: { type: String, required: true, trim: true, maxlength: 1000 },
    changedAt: { type: Date, default: () => new Date() },
  },
  { _id: false }
);

const referralSchema = new Schema<IReferral>(
  {
    referrerUserId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    referredUserId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      sparse: true,
      unique: true,
    },
    candidateIdentityId: {
      type: Schema.Types.ObjectId,
      ref: 'CandidateIdentity',
      sparse: true,
      unique: true,
    },
    referralCode: {
      type: String,
      required: true,
      uppercase: true,
      trim: true,
      index: true,
    },
    attributionSource: {
      type: String,
      enum: ['referral_link', 'referral_code_entry', 'admin_entry'],
      required: true,
    },
    attributedAt: {
      type: Date,
      default: () => new Date(),
      index: true,
    },
    referralStatus: {
      type: String,
      enum: ['attributed', 'flagged_duplicate', 'voided_self_referral', 'voided_admin'],
      default: 'attributed',
      index: true,
    },
    rewardEligibilityStatus: {
      type: String,
      enum: ['not_eligible', 'pending_hr_probation', 'eligible', 'approved', 'redeemed'],
      default: 'not_eligible',
      index: true,
    },
    attributionLocked: { type: Boolean, default: true },
    attributionHistory: { type: [attributionChangeSchema], default: [] },
    notes: { type: String, trim: true, maxlength: 1500 },
  },
  { timestamps: true, collection: 'referrals' }
);

referralSchema.index({ referrerUserId: 1, attributedAt: -1 });

// Prevent self-referral strictly at the schema validation level
referralSchema.pre('validate', function (next) {
  if (
    this.referredUserId &&
    this.referrerUserId &&
    this.referrerUserId.equals(this.referredUserId)
  ) {
    this.invalidate('referredUserId', 'Self-referral is not permitted.');
  }
  next();
});

export const REWARD_TYPES = [
  'cash',
  'voucher',
  'physical_gift',
  'points',
  'custom',
] as const;

export type RewardType = (typeof REWARD_TYPES)[number];

export const REWARD_STATUSES = [
  'pending_probation',
  'eligible',
  'pending_approval',
  'approved',
  'redeemed',
  'declined',
  'cancelled',
] as const;

export type RewardStatus = (typeof REWARD_STATUSES)[number];

/**
 * Collection: rewardcatalog
 * Administrator-managed reward catalog.
 * Referenced catalog items must be deactivated rather than deleted to preserve history.
 */
export interface IRewardCatalogItem {
  rewardCode: string;
  name: string;
  description?: string;
  rewardType: RewardType;
  monetaryValue?: number;
  currency: string;
  pointsValue?: number;
  termsAndConditions?: string;
  availableQuantity?: number | null;
  isActive: boolean;
  createdByUserId?: Types.ObjectId;
  updatedByUserId?: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const rewardCatalogSchema = new Schema<IRewardCatalogItem>(
  {
    rewardCode: { type: String, required: true, unique: true, uppercase: true, trim: true, index: true },
    name: { type: String, required: true, trim: true, maxlength: 160 },
    description: { type: String, trim: true, maxlength: 1500 },
    rewardType: { type: String, enum: REWARD_TYPES, required: true, index: true },
    monetaryValue: { type: Number, min: 0 },
    currency: { type: String, default: 'INR', uppercase: true, trim: true },
    pointsValue: { type: Number, min: 0 },
    termsAndConditions: { type: String, trim: true, maxlength: 2500 },
    availableQuantity: { type: Number, min: 0, default: null },
    isActive: { type: Boolean, default: true, index: true },
    createdByUserId: { type: Schema.Types.ObjectId, ref: 'User' },
    updatedByUserId: { type: Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true, collection: 'rewardcatalog' }
);

/**
 * Collection: referralrewards
 * Reuses Phase 5 eligibility records (`referralId` unique) and tracks the complete
 * manual assignment -> approval -> redemption lifecycle with immutable snapshots.
 */
export interface IReferralReward {
  referralId: Types.ObjectId;
  referrerUserId: Types.ObjectId;
  employmentRecordId: Types.ObjectId;
  probationRecordId: Types.ObjectId;
  rewardCatalogId?: Types.ObjectId;
  // Immutable snapshots captured at manual assignment time
  rewardNameSnapshot?: string;
  rewardTypeSnapshot?: RewardType;
  monetaryValueSnapshot?: number;
  currency: string;
  pointsValueSnapshot?: number;
  termsSnapshot?: string;
  eligibilityStatus: RewardStatus;
  assignedByUserId?: Types.ObjectId;
  assignedAt?: Date;
  approvedByUserId?: Types.ObjectId;
  approvedAt?: Date;
  declinedByUserId?: Types.ObjectId;
  declinedAt?: Date;
  declineReason?: string;
  cancelledByUserId?: Types.ObjectId;
  cancelledAt?: Date;
  cancelReason?: string;
  redeemedByUserId?: Types.ObjectId;
  redeemedAt?: Date;
  redemptionDate?: Date;
  deliveryMethod?: string;
  deliveryReference?: string;
  quantityReserved?: boolean;
  adminNotes?: string;
  createdAt: Date;
  updatedAt: Date;
}

const referralRewardSchema = new Schema<IReferralReward>(
  {
    referralId: {
      type: Schema.Types.ObjectId,
      ref: 'Referral',
      required: true,
      unique: true,
      index: true,
    },
    referrerUserId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    employmentRecordId: {
      type: Schema.Types.ObjectId,
      ref: 'EmploymentRecord',
      required: true,
      index: true,
    },
    probationRecordId: {
      type: Schema.Types.ObjectId,
      ref: 'ProbationRecord',
      required: true,
      index: true,
    },
    rewardCatalogId: { type: Schema.Types.ObjectId, ref: 'RewardCatalog', index: true },
    rewardNameSnapshot: { type: String, trim: true, maxlength: 160 },
    rewardTypeSnapshot: { type: String, enum: REWARD_TYPES },
    monetaryValueSnapshot: { type: Number, min: 0 },
    currency: { type: String, default: 'INR', uppercase: true, trim: true },
    pointsValueSnapshot: { type: Number, min: 0 },
    termsSnapshot: { type: String, trim: true, maxlength: 2500 },
    eligibilityStatus: {
      type: String,
      enum: REWARD_STATUSES,
      default: 'pending_probation',
      index: true,
    },
    assignedByUserId: { type: Schema.Types.ObjectId, ref: 'User' },
    assignedAt: { type: Date },
    approvedByUserId: { type: Schema.Types.ObjectId, ref: 'User' },
    approvedAt: { type: Date },
    declinedByUserId: { type: Schema.Types.ObjectId, ref: 'User' },
    declinedAt: { type: Date },
    declineReason: { type: String, trim: true, maxlength: 1500 },
    cancelledByUserId: { type: Schema.Types.ObjectId, ref: 'User' },
    cancelledAt: { type: Date },
    cancelReason: { type: String, trim: true, maxlength: 1500 },
    redeemedByUserId: { type: Schema.Types.ObjectId, ref: 'User' },
    redeemedAt: { type: Date },
    redemptionDate: { type: Date },
    deliveryMethod: { type: String, trim: true, maxlength: 120 },
    deliveryReference: { type: String, trim: true, maxlength: 180 },
    quantityReserved: { type: Boolean, default: false },
    adminNotes: { type: String, trim: true, maxlength: 1500 },
  },
  { timestamps: true, collection: 'referralrewards' }
);

referralRewardSchema.index({ eligibilityStatus: 1, rewardTypeSnapshot: 1 });
referralRewardSchema.index({ referrerUserId: 1, updatedAt: -1 });

export const ReferralModel: Model<IReferral> =
  (mongoose.models.Referral as Model<IReferral>) ||
  mongoose.model<IReferral>('Referral', referralSchema);

export const RewardCatalogModel: Model<IRewardCatalogItem> =
  (mongoose.models.RewardCatalog as Model<IRewardCatalogItem>) ||
  mongoose.model<IRewardCatalogItem>('RewardCatalog', rewardCatalogSchema);

export const ReferralRewardModel: Model<IReferralReward> =
  (mongoose.models.ReferralReward as Model<IReferralReward>) ||
  mongoose.model<IReferralReward>('ReferralReward', referralRewardSchema);
