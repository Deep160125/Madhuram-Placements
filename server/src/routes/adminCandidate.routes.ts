import crypto from 'node:crypto';
import { Router } from 'express';
import {
  requireAuth,
  requireRoles,
  type AuthenticatedRequest,
} from '../middleware/auth.middleware.ts';
import {
  AdminAuditLogModel,
  CandidateApplicationModel,
  CandidateIdentityModel,
  CandidateVerificationModel,
  CrmSubmissionModel,
  ResumeRecordModel,
} from '../models/index.ts';
import { USER_ROLES } from '../models/roles.ts';
import { submitCandidateToCrm } from '../services/crm/crmAdapter.ts';
import { getCvStorage } from '../services/storage/cvStorage.ts';
import { adminVerificationActionSchema } from '../utils/phase3Validation.ts';

const router = Router();

// Strictly enforce Recruitment Admin or Super Admin for all CRM verification & submission endpoints
router.use(requireAuth, requireRoles([USER_ROLES.RECRUITMENT_ADMIN, USER_ROLES.SUPER_ADMIN]));

/**
 * GET /api/admin/candidates
 */
router.get('/candidates', async (_req, res) => {
  const candidates = await CandidateIdentityModel.find().sort({ createdAt: -1 }).limit(100).lean();
  res.json({ ok: true, candidates });
});

/**
 * GET /api/admin/candidates/:candidateId
 */
router.get('/candidates/:candidateId', async (req, res) => {
  const candidate = await CandidateIdentityModel.findById(req.params.candidateId).lean();
  if (!candidate) {
    res.status(404).json({ ok: false, message: 'Candidate not found.' });
    return;
  }

  const [verification, resumes, applications, crmSubmissions] = await Promise.all([
    CandidateVerificationModel.findOne({ candidateIdentityId: candidate._id }).lean(),
    ResumeRecordModel.find({ candidateIdentityId: candidate._id })
      .sort({ uploadedAt: -1 })
      .select('originalFileName mimeType fileSize sha256Hash normalizedTextFingerprint isCurrent uploadedAt')
      .lean(),
    CandidateApplicationModel.find({ candidateIdentityId: candidate._id })
      .sort({ applicationSubmittedAt: -1 })
      .lean(),
    CrmSubmissionModel.find({ candidateIdentityId: candidate._id })
      .sort({ createdAt: -1 })
      .lean(),
  ]);

  res.json({
    ok: true,
    candidate,
    verification,
    resumes,
    applications,
    crmSubmissions,
  });
});

/**
 * GET /api/admin/candidates/:candidateId/resumes/:resumeId/download
 * Authorized admin download of private CV documents.
 */
router.get('/candidates/:candidateId/resumes/:resumeId/download', async (req, res) => {
  const record = await ResumeRecordModel.findOne({
    _id: req.params.resumeId,
    candidateIdentityId: req.params.candidateId,
  }).lean();

  if (!record) {
    res.status(404).json({ ok: false, message: 'Resume not found.' });
    return;
  }

  try {
    const buffer = await getCvStorage().read(record.storageKey);
    const safeName = record.originalFileName.replace(/[^a-zA-Z0-9._-]/g, '_');
    const inline = req.query.inline === '1' && record.mimeType === 'application/pdf';
    res.setHeader('Content-Type', record.mimeType);
    res.setHeader(
      'Content-Disposition',
      `${inline ? 'inline' : 'attachment'}; filename="${safeName}"`
    );
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'no-store');
    res.send(buffer);
  } catch {
    res.status(404).json({ ok: false, message: 'Stored resume file could not be read.' });
  }
});

/**
 * GET /api/admin/candidate-verifications
 */
router.get('/candidate-verifications', async (_req, res) => {
  const queue = await CandidateVerificationModel.find()
    .populate('candidateIdentityId', 'fullName normalizedEmail normalizedMobile crmVerificationStatus crmCandidateId createdAt')
    .sort({ updatedAt: -1 })
    .limit(100)
    .lean();

  res.json({ ok: true, verifications: queue });
});

/**
 * PATCH /api/admin/candidates/:candidateId/verification
 * Supports:
 * - Action A: `existing_crm_candidate` (links CRM Candidate ID, does NOT call Add Candidate API)
 * - Action B: `new_crm_candidate` (approves candidate for explicit Add Candidate submission)
 * - Action C: `possible_duplicate` (holds in queue with review note)
 * - `reconcile_resolved` (resolves an uncertain CRM timeout outcome manually)
 */
router.patch('/candidates/:candidateId/verification', async (req: AuthenticatedRequest, res) => {
  const parsed = adminVerificationActionSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ ok: false, message: 'Invalid verification action.' });
    return;
  }

  const candidate = await CandidateIdentityModel.findById(req.params.candidateId);
  if (!candidate) {
    res.status(404).json({ ok: false, message: 'Candidate not found.' });
    return;
  }

  const { action, crmCandidateId, notes } = parsed.data;
  const verification =
    (await CandidateVerificationModel.findOne({ candidateIdentityId: candidate._id })) ||
    new CandidateVerificationModel({ candidateIdentityId: candidate._id });

  if (action === 'existing_crm_candidate' || action === 'reconcile_resolved') {
    if (!crmCandidateId?.trim()) {
      res.status(400).json({
        ok: false,
        message: 'An existing CRM Candidate ID/reference is required for this action.',
      });
      return;
    }
    candidate.crmCandidateId = crmCandidateId.trim();
    candidate.crmVerificationStatus = 'verified_existing_crm';
    candidate.crmLinkedAt = new Date();
    candidate.crmLinkedByUserId = req.auth!.userId as unknown as typeof candidate.crmLinkedByUserId;
    await candidate.save();

    verification.reviewStatus = 'verified_existing_crm';
    verification.crmCandidateIdAssigned = crmCandidateId.trim();
    verification.crmSubmissionPermitted = false; // Do NOT call Add Candidate API
    verification.reviewedByUserId = req.auth!.userId as unknown as typeof verification.reviewedByUserId;
    verification.reviewedAt = new Date();
    verification.notes = notes || verification.notes;
    await verification.save();
  } else if (action === 'new_crm_candidate') {
    candidate.crmVerificationStatus = 'verified_new_crm';
    await candidate.save();

    verification.reviewStatus = 'verified_new_crm';
    verification.crmSubmissionPermitted = true;
    verification.reviewedByUserId = req.auth!.userId as unknown as typeof verification.reviewedByUserId;
    verification.reviewedAt = new Date();
    verification.notes = notes || verification.notes;
    await verification.save();
  } else {
    candidate.crmVerificationStatus = 'possible_duplicate';
    await candidate.save();

    verification.reviewStatus = 'possible_duplicate';
    verification.crmSubmissionPermitted = false;
    verification.reviewedByUserId = req.auth!.userId as unknown as typeof verification.reviewedByUserId;
    verification.reviewedAt = new Date();
    verification.notes = notes || verification.notes;
    await verification.save();
  }

  await AdminAuditLogModel.create({
    actorUserId: req.auth!.userId,
    actorRoles: req.auth!.roles,
    action: `CANDIDATE_VERIFICATION_${action.toUpperCase()}`,
    targetCollection: 'candidateverifications',
    targetDocumentId: verification._id,
    summary: `Updated verification status for candidate ${candidate._id.toString()} to ${verification.reviewStatus}`,
    metadata: { crmCandidateIdAssigned: crmCandidateId || null },
  });

  res.json({ ok: true, candidate, verification });
});

/**
 * POST /api/admin/candidates/:candidateId/crm-submit
 * Calls CRM Add Candidate API strictly once with atomic locking & idempotency key.
 * If timed out/uncertain, locks status to `reconciliation_required` (no blind retries!).
 */
router.post('/candidates/:candidateId/crm-submit', async (req: AuthenticatedRequest, res) => {
  const candidate = await CandidateIdentityModel.findById(req.params.candidateId);
  if (!candidate) {
    res.status(404).json({ ok: false, message: 'Candidate not found.' });
    return;
  }

  if (candidate.crmCandidateId) {
    res.status(409).json({
      ok: false,
      code: 'ALREADY_LINKED_TO_CRM',
      message: 'This candidate is already linked to a CRM Candidate ID.',
    });
    return;
  }

  if (candidate.crmVerificationStatus === 'reconciliation_required') {
    res.status(409).json({
      ok: false,
      code: 'RECONCILIATION_REQUIRED',
      message:
        'A previous CRM submission timed out or returned an uncertain result. Reconcile manually before retrying.',
    });
    return;
  }

  // Atomic lock acquisition: only permitted if explicitly approved & not currently locked
  const lockedVerification = await CandidateVerificationModel.findOneAndUpdate(
    {
      candidateIdentityId: candidate._id,
      crmSubmissionPermitted: true,
      submissionLockAt: { $exists: false },
    },
    { $set: { submissionLockAt: new Date() } },
    { new: true }
  );

  if (!lockedVerification) {
    res.status(409).json({
      ok: false,
      code: 'SUBMISSION_NOT_PERMITTED_OR_LOCKED',
      message:
        'Candidate is not approved as a New CRM Candidate or another submission is already in progress.',
    });
    return;
  }

  const resume = await ResumeRecordModel.findOne({
    candidateIdentityId: candidate._id,
    isCurrent: true,
  }).lean();

  if (!resume) {
    lockedVerification.submissionLockAt = undefined;
    await lockedVerification.save();
    res.status(400).json({ ok: false, message: 'Candidate has no current resume uploaded.' });
    return;
  }

  const idempotencyKey = `cand-${candidate._id.toString()}-${crypto.createHash('sha256').update(resume.sha256Hash).digest('hex').slice(0, 12)}`;
  const submissionLog = await CrmSubmissionModel.create({
    candidateIdentityId: candidate._id,
    resumeRecordId: resume._id,
    idempotencyKey,
    approvedByUserId: req.auth!.userId,
    status: 'in_progress',
  });

  try {
    const fileBuffer = await getCvStorage().read(resume.storageKey);
    const crmRes = await submitCandidateToCrm({
      idempotencyKey,
      fullName: candidate.fullName,
      email: candidate.normalizedEmail,
      mobile: candidate.normalizedMobile,
      fileName: resume.originalFileName,
      mimeType: resume.mimeType,
      fileBuffer,
    });

    submissionLog.httpStatus = crmRes.httpStatus;
    submissionLog.errorSummary = crmRes.outcome === 'succeeded' ? undefined : crmRes.message;

    if (crmRes.outcome === 'succeeded' && crmRes.crmCandidateId) {
      submissionLog.status = 'succeeded';
      submissionLog.crmCandidateIdReturned = crmRes.crmCandidateId;
      await submissionLog.save();

      candidate.crmCandidateId = crmRes.crmCandidateId;
      candidate.crmVerificationStatus = 'verified_new_crm';
      candidate.crmLinkedAt = new Date();
      candidate.crmLinkedByUserId = req.auth!.userId as unknown as typeof candidate.crmLinkedByUserId;
      await candidate.save();

      lockedVerification.crmCandidateIdAssigned = crmRes.crmCandidateId;
      lockedVerification.crmSubmissionPermitted = false;
      lockedVerification.submissionLockAt = undefined;
      await lockedVerification.save();

      res.json({ ok: true, message: crmRes.message, crmCandidateId: crmRes.crmCandidateId });
      return;
    }

    if (crmRes.outcome === 'reconciliation_required') {
      submissionLog.status = 'reconciliation_required';
      await submissionLog.save();

      candidate.crmVerificationStatus = 'reconciliation_required';
      await candidate.save();

      lockedVerification.reviewStatus = 'reconciliation_required';
      lockedVerification.crmSubmissionPermitted = false; // Prevent blind retry!
      await lockedVerification.save();

      res.status(504).json({
        ok: false,
        code: 'RECONCILIATION_REQUIRED',
        message: crmRes.message,
      });
      return;
    }

    submissionLog.status = crmRes.outcome === 'not_configured' ? 'not_configured' : 'failed';
    await submissionLog.save();

    lockedVerification.submissionLockAt = undefined;
    await lockedVerification.save();

    res.status(crmRes.outcome === 'not_configured' ? 503 : 502).json({
      ok: false,
      code: crmRes.outcome === 'not_configured' ? 'CRM_NOT_CONFIGURED' : 'CRM_SUBMISSION_FAILED',
      message: crmRes.message,
    });
  } catch {
    submissionLog.status = 'reconciliation_required';
    submissionLog.errorSummary = 'Unexpected error during CRM submission; outcome uncertain.';
    await submissionLog.save();

    candidate.crmVerificationStatus = 'reconciliation_required';
    await candidate.save();

    res.status(500).json({
      ok: false,
      code: 'RECONCILIATION_REQUIRED',
      message: 'Unexpected error occurred; marked for manual reconciliation.',
    });
  }
});

/**
 * GET /api/admin/applications
 */
router.get('/applications', async (_req, res) => {
  const apps = await CandidateApplicationModel.find()
    .populate('candidateIdentityId', 'fullName normalizedEmail normalizedMobile crmVerificationStatus')
    .populate('resumeRecordId', 'originalFileName sha256Hash')
    .sort({ applicationSubmittedAt: -1 })
    .limit(150)
    .lean();

  res.json({ ok: true, applications: apps });
});

export default router;
