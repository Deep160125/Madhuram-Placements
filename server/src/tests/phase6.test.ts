import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import mongoose from 'mongoose';
import { hasAnyRole } from '../middleware/auth.middleware.ts';
import {
  REWARD_STATUSES,
  REWARD_TYPES,
  ReferralRewardModel,
  RewardCatalogModel,
} from '../models/referral.model.ts';
import { USER_ROLES } from '../models/roles.ts';
import {
  assignRewardSchema,
  cancelRewardSchema,
  createCatalogItemSchema,
  declineRewardSchema,
  redeemRewardSchema,
} from '../utils/phase6Validation.ts';
import {
  generateRewardCode,
  isValidRewardTransition,
  serializeRewardForOwner,
} from '../utils/rewards.ts';

describe('Phase 6 Reward Catalog & Validation', () => {
  it('supports all 5 required reward types and generates formatted codes', () => {
    assert.deepEqual(REWARD_TYPES, ['cash', 'voucher', 'physical_gift', 'points', 'custom']);
    assert.match(generateRewardCode('Amazon Voucher'), /^RW-AMAZ-[A-F0-9]{4}$/);
  });

  it('validates catalog creation and rejects negative monetary or quantity values', () => {
    assert.equal(
      createCatalogItemSchema.safeParse({
        name: 'Joining Bonus Voucher',
        rewardType: 'voucher',
        monetaryValue: 5000,
        availableQuantity: 25,
      }).success,
      true
    );
    assert.equal(
      createCatalogItemSchema.safeParse({
        name: 'Invalid Negative',
        rewardType: 'cash',
        monetaryValue: -100,
      }).success,
      false
    );
    assert.equal(
      createCatalogItemSchema.safeParse({
        name: 'Invalid Stock',
        rewardType: 'physical_gift',
        availableQuantity: -1,
      }).success,
      false
    );
  });

  it('enforces unique rewardCode in RewardCatalogModel and unique referralId in ReferralRewardModel', () => {
    assert.equal(RewardCatalogModel.schema.paths.rewardCode.options.unique, true);
    assert.equal(ReferralRewardModel.schema.paths.referralId.options.unique, true);
  });
});

describe('Phase 6 Reward Lifecycle State Machine & Mandatory Reasons', () => {
  it('defines complete lifecycle statuses and blocks invalid backward/skip transitions', () => {
    assert.ok(REWARD_STATUSES.includes('eligible'));
    assert.ok(REWARD_STATUSES.includes('pending_approval'));
    assert.ok(REWARD_STATUSES.includes('approved'));
    assert.ok(REWARD_STATUSES.includes('redeemed'));
    assert.ok(REWARD_STATUSES.includes('declined'));
    assert.ok(REWARD_STATUSES.includes('cancelled'));

    // Valid forward path
    assert.equal(isValidRewardTransition('eligible', 'pending_approval'), true);
    assert.equal(isValidRewardTransition('pending_approval', 'approved'), true);
    assert.equal(isValidRewardTransition('approved', 'redeemed'), true);

    // Invalid skips & duplicates & backward transitions
    assert.equal(isValidRewardTransition('pending_probation', 'pending_approval'), false);
    assert.equal(isValidRewardTransition('eligible', 'approved'), false);
    assert.equal(isValidRewardTransition('pending_approval', 'redeemed'), false);
    assert.equal(isValidRewardTransition('approved', 'approved'), false);
    assert.equal(isValidRewardTransition('redeemed', 'redeemed'), false);
    assert.equal(isValidRewardTransition('redeemed', 'cancelled'), false);
    assert.equal(isValidRewardTransition('declined', 'approved'), false);
  });

  it('requires mandatory reason for decline and cancel, and allows optional deliveryRef for redeem', () => {
    assert.equal(declineRewardSchema.safeParse({ reason: '' }).success, false);
    assert.equal(cancelRewardSchema.safeParse({ reason: 'ok' }).success, false);
    assert.equal(declineRewardSchema.safeParse({ reason: 'Budget hold on voucher tier' }).success, true);
    assert.equal(cancelRewardSchema.safeParse({ reason: 'Duplicate check pending' }).success, true);
    assert.equal(redeemRewardSchema.safeParse({}).success, true);
    assert.equal(
      assignRewardSchema.safeParse({ rewardCatalogId: new mongoose.Types.ObjectId().toString() }).success,
      true
    );
  });
});

describe('Phase 6 RBAC & Privacy-Safe Owner Serialization', () => {
  const managers = [USER_ROLES.REWARD_ADMIN, USER_ROLES.SUPER_ADMIN];

  it('allows only reward_admin and super_admin to manage/approve/redeem rewards', () => {
    assert.equal(hasAnyRole([USER_ROLES.REWARD_ADMIN], managers), true);
    assert.equal(hasAnyRole([USER_ROLES.SUPER_ADMIN], managers), true);
    assert.equal(hasAnyRole([USER_ROLES.HR_ADMIN], managers), false);
    assert.equal(hasAnyRole([USER_ROLES.RECRUITMENT_ADMIN], managers), false);
    assert.equal(hasAnyRole([USER_ROLES.CANDIDATE, USER_ROLES.REFERRER], managers), false);
  });

  it('strictly hides admin notes, HR/employment/probation IDs and internal audit metadata from owners', () => {
    const view = serializeRewardForOwner({
      _id: new mongoose.Types.ObjectId(),
      referralId: new mongoose.Types.ObjectId(),
      referrerUserId: new mongoose.Types.ObjectId(),
      employmentRecordId: new mongoose.Types.ObjectId(),
      probationRecordId: new mongoose.Types.ObjectId(),
      rewardNameSnapshot: 'Festival Voucher',
      rewardTypeSnapshot: 'voucher',
      monetaryValueSnapshot: 3000,
      currency: 'INR',
      termsSnapshot: 'Valid for 6 months.',
      eligibilityStatus: 'approved',
      adminNotes: 'SECRET INTERNAL HR NOTE',
      assignedAt: new Date('2027-01-05'),
      approvedAt: new Date('2027-01-06'),
      createdAt: new Date('2027-01-04'),
      updatedAt: new Date('2027-01-06'),
    });
    assert.equal('adminNotes' in view, false);
    assert.equal('employmentRecordId' in view, false);
    assert.equal('probationRecordId' in view, false);
    assert.equal(view.rewardName, 'Festival Voucher');
    assert.equal(view.status, 'approved');
  });
});
