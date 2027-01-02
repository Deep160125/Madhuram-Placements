import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import mongoose from 'mongoose';
import { hasAnyRole } from '../middleware/auth.middleware.ts';
import { ReferralModel } from '../models/referral.model.ts';
import { USER_ROLES } from '../models/roles.ts';
import {
  adminCorrectAttributionSchema,
  adminReviewReferralSchema,
} from '../utils/phase4Validation.ts';
import {
  buildReferralLink,
  buildWhatsappReferralShareUrl,
  countUniqueReferredApplicants,
  serializeReferralForReferrer,
  toPrivacySafeDisplayName,
} from '../utils/referral.ts';

describe('Phase 4 Referral Privacy & Link Sharing', () => {
  it('formats referred candidate display names safely without exposing PII', () => {
    assert.equal(toPrivacySafeDisplayName('Aarav Sharma', '66a1b2c3d4e5'), 'Aarav S.');
    assert.equal(toPrivacySafeDisplayName('Priya', '66a1b2c3d4e5'), 'Priya');
    assert.equal(toPrivacySafeDisplayName('', '66a1b2c3d4e5'), 'Candidate #D4E5');
  });

  it('builds properly encoded referral link and WhatsApp share URL', () => {
    const link = buildReferralLink('MJABCD123456', 'https://madhuramjobs.in/');
    assert.equal(link, 'https://madhuramjobs.in/register?ref=MJABCD123456');
    const waUrl = buildWhatsappReferralShareUrl(link);
    assert.ok(waUrl.startsWith('https://wa.me/?text='));
    assert.ok(waUrl.includes(encodeURIComponent(link)));
  });

  it('strictly allow-lists referrer-facing fields (no email, mobile, CV, CRM ID, notes)', () => {
    const out = serializeReferralForReferrer({
      id: 'ref-1',
      referredFullName: 'Neha Patel',
      referredRefId: 'user-9876',
      attributedAt: new Date('2027-01-01'),
      hasSubmittedApplication: true,
      rewardEligibilityStatus: 'not_eligible',
      referralStatus: 'attributed',
    });
    assert.deepEqual(Object.keys(out).sort(), [
      'displayName',
      'hasSubmittedApplication',
      'id',
      'referralStatus',
      'registeredAt',
      'rewardEligibilityStatus',
    ]);
    assert.equal(out.displayName, 'Neha P.');
  });

  it('counts multiple job applications by the same referred candidate as ONE referred applicant', () => {
    const count = countUniqueReferredApplicants(
      ['cand-1', 'cand-1', 'cand-1', 'cand-2'],
      ['cand-1', 'cand-1', 'cand-3']
    );
    assert.equal(count, 1);
  });
});

describe('Phase 4 Referral Schema Rules & Fraud Prevention', () => {
  it('defaults rewardEligibilityStatus strictly to not_eligible', () => {
    const doc = new ReferralModel({
      referralCode: 'MJABCD123456',
      referrerUserId: new mongoose.Types.ObjectId(),
      referredUserId: new mongoose.Types.ObjectId(),
      attributionSource: 'referral_link',
    });
    assert.equal(doc.rewardEligibilityStatus, 'not_eligible');
    assert.equal(doc.attributionLocked, true);
  });

  it('defines unique sparse indexes preventing multiple referrers per user or candidate identity', () => {
    const paths = ReferralModel.schema.paths;
    assert.equal(paths.referredUserId.options.unique, true);
    assert.equal(paths.referredUserId.options.sparse, true);
    assert.equal(paths.candidateIdentityId.options.unique, true);
    assert.equal(paths.candidateIdentityId.options.sparse, true);
  });

  it('rejects self-referral in Mongoose validation', async () => {
    const sameId = new mongoose.Types.ObjectId();
    const doc = new ReferralModel({
      referralCode: 'MJSELF123456',
      referrerUserId: sameId,
      referredUserId: sameId,
      attributionSource: 'referral_link',
    });
    await assert.rejects(() => doc.validate(), /Self-referral is not permitted/);
  });
});

describe('Phase 4 Admin Attribution RBAC & Validation', () => {
  it('requires a reason for attribution correction and rejects empty reason', () => {
    assert.equal(
      adminCorrectAttributionSchema.safeParse({
        newReferrerUserId: new mongoose.Types.ObjectId().toString(),
        reason: '',
      }).success,
      false
    );
    assert.equal(
      adminCorrectAttributionSchema.safeParse({
        newReferrerUserId: new mongoose.Types.ObjectId().toString(),
        reason: 'Verified correct referrer link timestamp.',
      }).success,
      true
    );
  });

  it('validates review status and disallows arbitrary rewardEligibilityStatus modification', () => {
    assert.equal(
      adminReviewReferralSchema.safeParse({
        referralStatus: 'flagged_duplicate',
        rewardEligibilityStatus: 'approved',
      }).success,
      false
    );
  });

  it('blocks ordinary recruitment_admin from super_admin-only attribution correction', () => {
    assert.equal(hasAnyRole([USER_ROLES.RECRUITMENT_ADMIN], [USER_ROLES.SUPER_ADMIN]), false);
    assert.equal(hasAnyRole([USER_ROLES.SUPER_ADMIN], [USER_ROLES.SUPER_ADMIN]), true);
  });
});
