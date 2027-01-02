import { Router } from 'express';
import mongoose from 'mongoose';
import {
  requireAuth,
  requireRoles,
  type AuthenticatedRequest,
} from '../middleware/auth.middleware.ts';
import {
  AdminAuditLogModel,
  CandidateIdentityModel,
  EmploymentRecordModel,
  NotificationModel,
  ProbationRecordModel,
  ReferralModel,
  ReferralRewardModel,
} from '../models/index.ts';
import { USER_ROLES } from '../models/roles.ts';
import { generateProbationReminders } from '../services/hr/probationReminders.ts';
import {
  addCalendarDaysUtc,
  formatUtcDateIso,
  parseUtcDateOnly,
} from '../utils/probation.ts';
import {
  completeProbationSchema,
  configureProbationSchema,
  createEmploymentSchema,
  extendProbationSchema,
  failProbationSchema,
  resignProbationSchema,
  updateEmploymentSchema,
} from '../utils/phase5Validation.ts';

const router = Router();

// Strictly enforce HR Admin or Super Admin across all HR employment & probation routes
router.use(requireAuth, requireRoles([USER_ROLES.HR_ADMIN, USER_ROLES.SUPER_ADMIN]));

/**
 * Helper to create idempotent referral reward eligibility record AFTER manual HR probation completion.
 * Does NOT approve the reward or assign a reward catalog item (Phase 6 handles approval/redemption).
 */
async function triggerReferralRewardEligibility(params: {
  candidateIdentityId: mongoose.Types.ObjectId;
  userId?: mongoose.Types.ObjectId;
  employmentRecordId: mongoose.Types.ObjectId;
  probationRecordId: mongoose.Types.ObjectId;
  actorUserId: string;
  actorRoles: string[];
}): Promise<{ eligibleCreated: boolean; referralId?: string }> {
  const referralQuery: Array<Record<string, unknown>> = [
    { candidateIdentityId: params.candidateIdentityId },
  ];
  if (params.userId) referralQuery.push({ referredUserId: params.userId });

  const referral = await ReferralModel.findOne({
    $or: referralQuery,
    referralStatus: 'attributed',
  });

  if (!referral) {
    return { eligibleCreated: false };
  }

  // Idempotent guard: only create reward eligibility once per referral (unique `referralId`)
  const existingReward = await ReferralRewardModel.findOne({ referralId: referral._id }).lean();
  if (existingReward) {
    return { eligibleCreated: false, referralId: referral._id.toString() };
  }

  try {
    const reward = await ReferralRewardModel.create({
      referralId: referral._id,
      referrerUserId: referral.referrerUserId,
      employmentRecordId: params.employmentRecordId,
      probationRecordId: params.probationRecordId,
      eligibilityStatus: 'eligible',
      currency: 'INR',
    });

    referral.rewardEligibilityStatus = 'eligible';
    if (!referral.candidateIdentityId) {
      referral.candidateIdentityId = params.candidateIdentityId;
    }
    await referral.save();

    await AdminAuditLogModel.create({
      actorUserId: params.actorUserId,
      actorRoles: params.actorRoles,
      action: 'REFERRAL_REWARD_ELIGIBILITY_CREATED',
      targetCollection: 'referralrewards',
      targetDocumentId: reward._id,
      summary: `Referral ${referral._id.toString()} marked eligible after manual HR probation confirmation`,
      metadata: {
        employmentRecordId: params.employmentRecordId.toString(),
        probationRecordId: params.probationRecordId.toString(),
      },
    });

    return { eligibleCreated: true, referralId: referral._id.toString() };
  } catch (err: unknown) {
    if ((err as { code?: number })?.code === 11000) {
      return { eligibleCreated: false, referralId: referral._id.toString() };
    }
    throw err;
  }
}

/**
 * POST /api/admin/employment
 * Manual creation of employment record when a candidate joins.
 */
router.post('/employment', async (req: AuthenticatedRequest, res) => {
  const parsed = createEmploymentSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      ok: false,
      code: 'VALIDATION_ERROR',
      message: parsed.error.issues[0]?.message || 'Invalid employment payload.',
    });
    return;
  }

  if (!mongoose.Types.ObjectId.isValid(parsed.data.candidateIdentityId)) {
    res.status(400).json({ ok: false, message: 'Invalid candidate identity ID.' });
    return;
  }

  const candidate = await CandidateIdentityModel.findById(parsed.data.candidateIdentityId).lean();
  if (!candidate) {
    res.status(404).json({ ok: false, message: 'Candidate identity not found.' });
    return;
  }

  const joiningDate = parseUtcDateOnly(parsed.data.joiningDate);
  const record = await EmploymentRecordModel.create({
    candidateIdentityId: candidate._id,
    userId: candidate.userId,
    crmCandidateId: candidate.crmCandidateId,
    crmReferenceVerified: Boolean(candidate.crmCandidateId),
    employerName: parsed.data.employerName,
    jobTitle: parsed.data.jobTitle,
    department: parsed.data.department || undefined,
    employmentType: parsed.data.employmentType || undefined,
    joiningDate,
    employmentStatus: parsed.data.employmentStatus,
    createdByUserId: req.auth!.userId,
    internalRemarks: parsed.data.internalRemarks || undefined,
  });

  await AdminAuditLogModel.create({
    actorUserId: req.auth!.userId,
    actorRoles: req.auth!.roles,
    action: 'EMPLOYMENT_RECORD_CREATED',
    targetCollection: 'employmentrecords',
    targetDocumentId: record._id,
    summary: `Created employment record for ${candidate.fullName} at ${record.employerName}`,
    metadata: {
      joiningDate: formatUtcDateIso(joiningDate),
      crmReferenceVerified: record.crmReferenceVerified,
    },
  });

  res.status(201).json({ ok: true, employment: record });
});

/**
 * GET /api/admin/employment
 */
router.get('/employment', async (req, res) => {
  const statusFilter = String(req.query.status ?? '').trim();
  const filter: Record<string, unknown> = {};
  if (statusFilter && statusFilter !== 'all') filter.employmentStatus = statusFilter;

  const records = await EmploymentRecordModel.find(filter)
    .populate('candidateIdentityId', 'fullName normalizedEmail normalizedMobile crmCandidateId crmVerificationStatus')
    .sort({ joiningDate: -1 })
    .limit(200)
    .lean();

  res.json({ ok: true, count: records.length, employmentRecords: records });
});

/**
 * GET /api/admin/employment/:employmentId
 */
router.get('/employment/:employmentId', async (req, res) => {
  if (!mongoose.Types.ObjectId.isValid(req.params.employmentId)) {
    res.status(400).json({ ok: false, message: 'Invalid employment record ID.' });
    return;
  }

  const employment = await EmploymentRecordModel.findById(req.params.employmentId)
    .populate('candidateIdentityId', 'fullName normalizedEmail normalizedMobile crmCandidateId crmVerificationStatus')
    .lean();

  if (!employment) {
    res.status(404).json({ ok: false, message: 'Employment record not found.' });
    return;
  }

  const probation = await ProbationRecordModel.findOne({ employmentRecordId: employment._id }).lean();
  res.json({ ok: true, employment, probation });
});

/**
 * PATCH /api/admin/employment/:employmentId
 */
router.patch('/employment/:employmentId', async (req: AuthenticatedRequest, res) => {
  const parsed = updateEmploymentSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ ok: false, message: parsed.error.issues[0]?.message || 'Invalid update payload.' });
    return;
  }

  const record = await EmploymentRecordModel.findById(req.params.employmentId);
  if (!record) {
    res.status(404).json({ ok: false, message: 'Employment record not found.' });
    return;
  }

  const prev = {
    employerName: record.employerName,
    jobTitle: record.jobTitle,
    employmentStatus: record.employmentStatus,
  };

  Object.assign(record, parsed.data);
  await record.save();

  await AdminAuditLogModel.create({
    actorUserId: req.auth!.userId,
    actorRoles: req.auth!.roles,
    action: 'EMPLOYMENT_RECORD_UPDATED',
    targetCollection: 'employmentrecords',
    targetDocumentId: record._id,
    summary: `Updated employment record ${record._id.toString()}`,
    metadata: { previous: prev, next: parsed.data },
  });

  res.json({ ok: true, employment: record });
});

/**
 * POST /api/admin/employment/:employmentId/probation
 * Configures individual probation duration (calendar-day UTC expected completion date).
 */
router.post('/employment/:employmentId/probation', async (req: AuthenticatedRequest, res) => {
  const parsed = configureProbationSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ ok: false, message: parsed.error.issues[0]?.message || 'Invalid probation payload.' });
    return;
  }

  const employment = await EmploymentRecordModel.findById(req.params.employmentId);
  if (!employment) {
    res.status(404).json({ ok: false, message: 'Employment record not found.' });
    return;
  }

  const existing = await ProbationRecordModel.exists({ employmentRecordId: employment._id });
  if (existing) {
    res.status(409).json({
      ok: false,
      code: 'PROBATION_ALREADY_CONFIGURED',
      message: 'A probation record already exists for this employment record.',
    });
    return;
  }

  const startDate = parsed.data.probationStartDate
    ? parseUtcDateOnly(parsed.data.probationStartDate)
    : parseUtcDateOnly(employment.joiningDate);
  const expectedCompletionDate = addCalendarDaysUtc(startDate, parsed.data.probationDurationDays);

  const probation = await ProbationRecordModel.create({
    employmentRecordId: employment._id,
    candidateIdentityId: employment.candidateIdentityId,
    userId: employment.userId,
    probationDurationDays: parsed.data.probationDurationDays,
    probationStartDate: startDate,
    expectedCompletionDate,
    probationStatus: 'Probation Active',
    isExtended: false,
    extensionHistory: [],
    internalRemarks: parsed.data.internalRemarks || undefined,
  });

  employment.employmentStatus = 'Probation Active';
  await employment.save();

  await AdminAuditLogModel.create({
    actorUserId: req.auth!.userId,
    actorRoles: req.auth!.roles,
    action: 'PROBATION_CONFIGURED',
    targetCollection: 'probationrecords',
    targetDocumentId: probation._id,
    summary: `Configured ${probation.probationDurationDays}-day probation for employment ${employment._id.toString()}`,
    metadata: {
      startDate: formatUtcDateIso(startDate),
      expectedCompletionDate: formatUtcDateIso(expectedCompletionDate),
    },
  });

  res.status(201).json({ ok: true, probation });
});

/**
 * PATCH /api/admin/probation/:probationId/extend
 * Extends probation while preserving complete historical duration/date records.
 */
router.patch('/probation/:probationId/extend', async (req: AuthenticatedRequest, res) => {
  const parsed = extendProbationSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ ok: false, message: parsed.error.issues[0]?.message || 'Invalid extension payload.' });
    return;
  }

  const probation = await ProbationRecordModel.findById(req.params.probationId);
  if (!probation) {
    res.status(404).json({ ok: false, message: 'Probation record not found.' });
    return;
  }

  if (!['Probation Active', 'Probation Extended'].includes(probation.probationStatus)) {
    res.status(409).json({
      ok: false,
      code: 'PROBATION_CLOSED',
      message: `Cannot extend probation with status "${probation.probationStatus}".`,
    });
    return;
  }

  const previousDurationDays = probation.probationDurationDays;
  const previousExpectedCompletionDate = probation.expectedCompletionDate;
  const newDurationDays = previousDurationDays + parsed.data.additionalDays;
  const newExpectedCompletionDate = parsed.data.newExpectedCompletionDate
    ? parseUtcDateOnly(parsed.data.newExpectedCompletionDate)
    : addCalendarDaysUtc(previousExpectedCompletionDate, parsed.data.additionalDays);

  probation.extensionHistory.push({
    previousDurationDays,
    previousExpectedCompletionDate,
    additionalDays: parsed.data.additionalDays,
    newDurationDays,
    newExpectedCompletionDate,
    reason: parsed.data.reason,
    internalRemarks: parsed.data.internalRemarks || undefined,
    extendedByUserId: new mongoose.Types.ObjectId(req.auth!.userId),
    extendedAt: new Date(),
  });
  probation.probationDurationDays = newDurationDays;
  probation.expectedCompletionDate = newExpectedCompletionDate;
  probation.probationStatus = 'Probation Extended';
  probation.isExtended = true;
  if (parsed.data.internalRemarks) probation.internalRemarks = parsed.data.internalRemarks;
  await probation.save();

  await EmploymentRecordModel.updateOne(
    { _id: probation.employmentRecordId },
    { $set: { employmentStatus: 'Probation Extended' } }
  );

  await AdminAuditLogModel.create({
    actorUserId: req.auth!.userId,
    actorRoles: req.auth!.roles,
    action: 'PROBATION_EXTENDED',
    targetCollection: 'probationrecords',
    targetDocumentId: probation._id,
    summary: `Extended probation by ${parsed.data.additionalDays} days`,
    metadata: {
      previousDurationDays,
      newDurationDays,
      previousExpectedCompletionDate: formatUtcDateIso(previousExpectedCompletionDate),
      newExpectedCompletionDate: formatUtcDateIso(newExpectedCompletionDate),
      reason: parsed.data.reason,
    },
  });

  res.json({ ok: true, probation });
});

/**
 * POST /api/admin/probation/:probationId/complete
 * Explicit MANUAL HR confirmation of successful probation completion.
 * Prevents duplicate/concurrent completion events atomically.
 */
router.post('/probation/:probationId/complete', async (req: AuthenticatedRequest, res) => {
  const parsed = completeProbationSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ ok: false, message: parsed.error.issues[0]?.message || 'Explicit confirmation required.' });
    return;
  }

  const existing = await ProbationRecordModel.findById(req.params.probationId).lean();
  if (!existing) {
    res.status(404).json({ ok: false, message: 'Probation record not found.' });
    return;
  }

  const actualCompletionDate = parsed.data.actualCompletionDate
    ? parseUtcDateOnly(parsed.data.actualCompletionDate)
    : parseUtcDateOnly(new Date());

  if (actualCompletionDate.getTime() < parseUtcDateOnly(existing.probationStartDate).getTime()) {
    res.status(400).json({
      ok: false,
      code: 'INVALID_COMPLETION_DATE',
      message: 'Actual completion date cannot be earlier than the probation start date.',
    });
    return;
  }

  // Atomic conditional update prevents concurrent duplicate completion confirmations
  const updated = await ProbationRecordModel.findOneAndUpdate(
    {
      _id: existing._id,
      probationStatus: { $in: ['Probation Active', 'Probation Extended'] },
    },
    {
      $set: {
        probationStatus: 'Successfully Completed',
        actualCompletionDate,
        completionConfirmedBy: req.auth!.userId,
        completionConfirmedAt: new Date(),
        ...(parsed.data.internalRemarks ? { internalRemarks: parsed.data.internalRemarks } : {}),
      },
    },
    { new: true }
  );

  if (!updated) {
    res.status(409).json({
      ok: false,
      code: 'PROBATION_ALREADY_CLOSED',
      message: 'Probation has already been completed, failed, or resigned.',
    });
    return;
  }

  await EmploymentRecordModel.updateOne(
    { _id: updated.employmentRecordId },
    { $set: { employmentStatus: 'Probation Successfully Completed' } }
  );

  await AdminAuditLogModel.create({
    actorUserId: req.auth!.userId,
    actorRoles: req.auth!.roles,
    action: 'PROBATION_COMPLETED_CONFIRMED',
    targetCollection: 'probationrecords',
    targetDocumentId: updated._id,
    summary: `HR manually confirmed successful probation completion`,
    metadata: {
      previousStatus: existing.probationStatus,
      actualCompletionDate: formatUtcDateIso(actualCompletionDate),
    },
  });

  const rewardResult = await triggerReferralRewardEligibility({
    candidateIdentityId: updated.candidateIdentityId,
    userId: updated.userId,
    employmentRecordId: updated.employmentRecordId,
    probationRecordId: updated._id,
    actorUserId: req.auth!.userId,
    actorRoles: req.auth!.roles,
  });

  res.json({
    ok: true,
    probation: updated,
    referralRewardEligibility: rewardResult,
  });
});

/**
 * POST /api/admin/probation/:probationId/fail
 */
router.post('/probation/:probationId/fail', async (req: AuthenticatedRequest, res) => {
  const parsed = failProbationSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ ok: false, message: parsed.error.issues[0]?.message || 'Failure reason required.' });
    return;
  }

  const updated = await ProbationRecordModel.findOneAndUpdate(
    {
      _id: req.params.probationId,
      probationStatus: { $in: ['Probation Active', 'Probation Extended'] },
    },
    {
      $set: {
        probationStatus: 'Failed',
        failureReason: parsed.data.failureReason,
        failedByUserId: req.auth!.userId,
        failedAt: new Date(),
        ...(parsed.data.internalRemarks ? { internalRemarks: parsed.data.internalRemarks } : {}),
      },
    },
    { new: true }
  );

  if (!updated) {
    res.status(409).json({ ok: false, message: 'Probation record not found or already closed.' });
    return;
  }

  await EmploymentRecordModel.updateOne(
    { _id: updated.employmentRecordId },
    { $set: { employmentStatus: 'Probation Failed' } }
  );

  await AdminAuditLogModel.create({
    actorUserId: req.auth!.userId,
    actorRoles: req.auth!.roles,
    action: 'PROBATION_FAILED',
    targetCollection: 'probationrecords',
    targetDocumentId: updated._id,
    summary: `Marked probation as Failed`,
    metadata: { failureReason: parsed.data.failureReason },
  });

  res.json({ ok: true, probation: updated });
});

/**
 * POST /api/admin/probation/:probationId/resign
 */
router.post('/probation/:probationId/resign', async (req: AuthenticatedRequest, res) => {
  const parsed = resignProbationSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ ok: false, message: parsed.error.issues[0]?.message || 'Resignation date required.' });
    return;
  }

  const resignationDate = parseUtcDateOnly(parsed.data.resignationDate);
  const updated = await ProbationRecordModel.findOneAndUpdate(
    {
      _id: req.params.probationId,
      probationStatus: { $in: ['Probation Active', 'Probation Extended'] },
    },
    {
      $set: {
        probationStatus: 'Resigned',
        resignationDate,
        resignedByUserId: req.auth!.userId,
        resignedAt: new Date(),
        ...(parsed.data.internalRemarks ? { internalRemarks: parsed.data.internalRemarks } : {}),
      },
    },
    { new: true }
  );

  if (!updated) {
    res.status(409).json({ ok: false, message: 'Probation record not found or already closed.' });
    return;
  }

  await EmploymentRecordModel.updateOne(
    { _id: updated.employmentRecordId },
    { $set: { employmentStatus: 'Resigned', resignationDate } }
  );

  await AdminAuditLogModel.create({
    actorUserId: req.auth!.userId,
    actorRoles: req.auth!.roles,
    action: 'PROBATION_RESIGNED',
    targetCollection: 'probationrecords',
    targetDocumentId: updated._id,
    summary: `Marked candidate as Resigned during probation`,
    metadata: { resignationDate: formatUtcDateIso(resignationDate) },
  });

  res.json({ ok: true, probation: updated });
});

/**
 * GET /api/admin/hr/dashboard
 * Real MongoDB summary counts for HR Dashboard.
 */
router.get('/hr/dashboard', async (_req, res) => {
  const todayUtc = parseUtcDateOnly(new Date());
  const next7DaysUtc = addCalendarDaysUtc(todayUtc, 7);

  const [
    totalEmploymentRecords,
    currentlyOnProbation,
    dueForReview,
    probationExtended,
    successfullyCompleted,
    probationFailed,
    resigned,
  ] = await Promise.all([
    EmploymentRecordModel.countDocuments(),
    ProbationRecordModel.countDocuments({
      probationStatus: { $in: ['Probation Active', 'Probation Extended'] },
    }),
    ProbationRecordModel.countDocuments({
      probationStatus: { $in: ['Probation Active', 'Probation Extended'] },
      expectedCompletionDate: { $lte: next7DaysUtc },
    }),
    ProbationRecordModel.countDocuments({ probationStatus: 'Probation Extended' }),
    ProbationRecordModel.countDocuments({ probationStatus: 'Successfully Completed' }),
    ProbationRecordModel.countDocuments({ probationStatus: 'Failed' }),
    EmploymentRecordModel.countDocuments({ employmentStatus: 'Resigned' }),
  ]);

  res.json({
    ok: true,
    summary: {
      totalEmploymentRecords,
      currentlyOnProbation,
      dueForReview,
      probationExtended,
      successfullyCompleted,
      probationFailed,
      resigned,
    },
  });
});

/**
 * GET /api/admin/hr/probation
 * Filtered, sorted, paginated probation management table.
 */
router.get('/hr/probation', async (req, res) => {
  const status = String(req.query.status ?? '').trim();
  const candidateSearch = String(req.query.candidate ?? '').trim().toLowerCase();
  const employerSearch = String(req.query.employer ?? '').trim().toLowerCase();
  const expectedFrom = String(req.query.expectedFrom ?? '').trim();
  const expectedTo = String(req.query.expectedTo ?? '').trim();
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 20));
  const sortOrder = req.query.sort === 'desc' ? -1 : 1;

  const filter: Record<string, unknown> = {};
  if (status && status !== 'all') filter.probationStatus = status;
  if (expectedFrom || expectedTo) {
    const range: Record<string, Date> = {};
    if (expectedFrom) range.$gte = parseUtcDateOnly(expectedFrom);
    if (expectedTo) range.$lte = parseUtcDateOnly(expectedTo);
    filter.expectedCompletionDate = range;
  }

  const rawRecords = await ProbationRecordModel.find(filter)
    .populate('candidateIdentityId', 'fullName normalizedEmail crmCandidateId')
    .populate('employmentRecordId', 'employerName jobTitle joiningDate employmentStatus')
    .sort({ expectedCompletionDate: sortOrder })
    .lean();

  const filtered = rawRecords.filter((rec) => {
    const cand = rec.candidateIdentityId as { fullName?: string } | null;
    const emp = rec.employmentRecordId as { employerName?: string } | null;
    const okCand = !candidateSearch || (cand?.fullName ?? '').toLowerCase().includes(candidateSearch);
    const okEmp = !employerSearch || (emp?.employerName ?? '').toLowerCase().includes(employerSearch);
    return okCand && okEmp;
  });

  const total = filtered.length;
  const paginated = filtered.slice((page - 1) * limit, page * limit);

  res.json({
    ok: true,
    total,
    page,
    limit,
    records: paginated,
  });
});

/**
 * POST /api/admin/hr/reminders/generate
 * Runs idempotent reminder check and returns counts. Never alters probation status.
 */
router.post('/hr/reminders/generate', async (_req, res) => {
  const result = await generateProbationReminders(new Date());
  res.json({ ok: true, ...result });
});

/**
 * GET /api/admin/hr/reminders
 */
router.get('/hr/reminders', async (_req, res) => {
  const reminders = await NotificationModel.find({
    eventType: { $regex: /^PROBATION_REMINDER_/ },
  })
    .sort({ createdAt: -1 })
    .limit(50)
    .lean();
  res.json({ ok: true, reminders });
});

export default router;
