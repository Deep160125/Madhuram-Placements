import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import mongoose from 'mongoose';
import { hasAnyRole } from '../middleware/auth.middleware.ts';
import {
  EMPLOYMENT_STATUSES,
  PROBATION_STATUSES,
  ProbationRecordModel,
} from '../models/employment.model.ts';
import { ReferralRewardModel } from '../models/referral.model.ts';
import { USER_ROLES } from '../models/roles.ts';
import {
  completeProbationSchema,
  configureProbationSchema,
  createEmploymentSchema,
  extendProbationSchema,
  failProbationSchema,
  resignProbationSchema,
} from '../utils/phase5Validation.ts';
import {
  addCalendarDaysUtc,
  buildProbationReminderDedupeKey,
  evaluateProbationReminder,
  formatUtcDateIso,
} from '../utils/probation.ts';

describe('Phase 5 Calendar-Day Probation Calculations (UTC)', () => {
  it('calculates exact expected completion dates matching HR policy without timezone shift', () => {
    assert.equal(formatUtcDateIso(addCalendarDaysUtc('2027-01-01', 60)), '2027-03-02');
    assert.equal(formatUtcDateIso(addCalendarDaysUtc('2027-01-01', 90)), '2027-04-01');
    assert.equal(formatUtcDateIso(addCalendarDaysUtc('2027-01-01', 120)), '2027-05-01');
  });

  it('rejects non-positive or excessive probation durations', () => {
    assert.throws(() => addCalendarDaysUtc('2027-01-01', 0));
    assert.throws(() => addCalendarDaysUtc('2027-01-01', 900));
  });
});

describe('Phase 5 Probation Reminders (Informational Only)', () => {
  it('identifies 7-day, due-today, and overdue pending reminders without mutating closed statuses', () => {
    const today = new Date('2027-03-01T00:00:00Z');
    assert.equal(
      evaluateProbationReminder(new Date('2027-03-08T00:00:00Z'), 'Probation Active', today),
      '7_days_before'
    );
    assert.equal(
      evaluateProbationReminder(new Date('2027-03-01T00:00:00Z'), 'Probation Extended', today),
      'due_today'
    );
    assert.equal(
      evaluateProbationReminder(new Date('2027-02-20T00:00:00Z'), 'Probation Active', today),
      'overdue_pending_confirmation'
    );
    assert.equal(
      evaluateProbationReminder(new Date('2027-02-20T00:00:00Z'), 'Successfully Completed', today),
      null
    );
  });

  it('produces deterministic reminder dedupe keys', () => {
    const k1 = buildProbationReminderDedupeKey('prob-1', 'due_today', new Date('2027-04-01T00:00:00Z'));
    const k2 = buildProbationReminderDedupeKey('prob-1', 'due_today', new Date('2027-04-01T12:00:00Z'));
    assert.equal(k1, k2);
  });
});

describe('Phase 5 Schemas, Status Enums & Uniqueness', () => {
  it('defines all required employment & probation statuses', () => {
    assert.ok(EMPLOYMENT_STATUSES.includes('Joined'));
    assert.ok(EMPLOYMENT_STATUSES.includes('Probation Successfully Completed'));
    assert.ok(EMPLOYMENT_STATUSES.includes('Employment On Hold'));
    assert.ok(PROBATION_STATUSES.includes('Successfully Completed'));
    assert.ok(PROBATION_STATUSES.includes('Failed'));
    assert.ok(PROBATION_STATUSES.includes('Resigned'));
  });

  it('enforces unique probation record per employment record and unique reward per referral', () => {
    assert.equal(ProbationRecordModel.schema.paths.employmentRecordId.options.unique, true);
    assert.equal(ReferralRewardModel.schema.paths.referralId.options.unique, true);
  });

  it('requires explicit confirmation flag, extension reason, failure reason, and resignation date', () => {
    assert.equal(completeProbationSchema.safeParse({ explicitlyConfirmed: false }).success, false);
    assert.equal(completeProbationSchema.safeParse({ explicitlyConfirmed: true }).success, true);
    assert.equal(extendProbationSchema.safeParse({ additionalDays: 30, reason: '' }).success, false);
    assert.equal(failProbationSchema.safeParse({ failureReason: 'No' }).success, false);
    assert.equal(resignProbationSchema.safeParse({ resignationDate: '2027-02-15' }).success, true);
    assert.equal(
      createEmploymentSchema.safeParse({
        candidateIdentityId: new mongoose.Types.ObjectId().toString(),
        employerName: 'Sample Bank',
        jobTitle: 'Relationship Manager',
        joiningDate: '2027-01-01',
      }).success,
      true
    );
    assert.equal(configureProbationSchema.safeParse({ probationDurationDays: 60 }).success, true);
  });
});

describe('Phase 5 HR RBAC Enforcement', () => {
  const hrAllowed = [USER_ROLES.HR_ADMIN, USER_ROLES.SUPER_ADMIN];

  it('permits HR Admin and Super Admin', () => {
    assert.equal(hasAnyRole([USER_ROLES.HR_ADMIN], hrAllowed), true);
    assert.equal(hasAnyRole([USER_ROLES.SUPER_ADMIN], hrAllowed), true);
  });

  it('blocks Recruitment Admin, Candidate, and Referrer from HR modification routes', () => {
    assert.equal(hasAnyRole([USER_ROLES.RECRUITMENT_ADMIN], hrAllowed), false);
    assert.equal(hasAnyRole([USER_ROLES.CANDIDATE, USER_ROLES.REFERRER], hrAllowed), false);
  });
});
