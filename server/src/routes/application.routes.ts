import { Router } from 'express';
import { requireAuth, type AuthenticatedRequest } from '../middleware/auth.middleware.ts';
import {
  CandidateApplicationModel,
  CandidateIdentityModel,
  ResumeRecordModel,
} from '../models/index.ts';
import { submitApplicationSchema } from '../utils/phase3Validation.ts';

const router = Router();

router.use(requireAuth);

/**
 * POST /api/applications
 * Submits a job application separate from CRM candidate creation.
 *
 * REQUIRED BUSINESS RULE:
 * - Same candidate identity + DIFFERENT job + same CV => ALLOWED.
 * - Same candidate identity + SAME job + same CV (SHA-256) => 409 Conflict ("Already Applied").
 * - Same candidate identity + SAME job + DIFFERENT CV => allowed with `needsDuplicateReview: true`.
 * - NO recruitment-stage tracking statuses.
 */
router.post('/', async (req: AuthenticatedRequest, res) => {
  const parsed = submitApplicationSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      ok: false,
      code: 'VALIDATION_ERROR',
      message: parsed.error.issues[0]?.message || 'Invalid application payload.',
    });
    return;
  }

  const identity = await CandidateIdentityModel.findOne({ userId: req.auth!.userId }).lean();
  if (!identity) {
    res.status(400).json({
      ok: false,
      code: 'CANDIDATE_PROFILE_REQUIRED',
      message: 'Please complete your candidate profile before applying.',
    });
    return;
  }

  const resume = parsed.data.resumeRecordId
    ? await ResumeRecordModel.findOne({
        _id: parsed.data.resumeRecordId,
        candidateIdentityId: identity._id,
        deletedByUserAt: null,
      }).lean()
    : await ResumeRecordModel.findOne({
        candidateIdentityId: identity._id,
        isCurrent: true,
        deletedByUserAt: null,
      }).lean();

  if (!resume) {
    res.status(400).json({
      ok: false,
      code: 'RESUME_REQUIRED',
      message: 'Please upload a resume before applying for this job.',
    });
    return;
  }

  // Exact duplicate check: same candidate identity + same job + same CV SHA-256
  const exactDuplicate = await CandidateApplicationModel.findOne({
    candidateIdentityId: identity._id,
    jobId: parsed.data.jobId,
    cvSha256Hash: resume.sha256Hash,
  }).lean();

  if (exactDuplicate) {
    res.status(409).json({
      ok: false,
      code: 'ALREADY_APPLIED',
      displayLabel: 'Already Applied',
      message: 'You have already applied for this job with this resume.',
    });
    return;
  }

  // Check if candidate previously applied to the same job with a different CV (flag for admin review)
  const sameJobDifferentCv = await CandidateApplicationModel.exists({
    candidateIdentityId: identity._id,
    jobId: parsed.data.jobId,
  });

  try {
    const application = await CandidateApplicationModel.create({
      candidateIdentityId: identity._id,
      userId: req.auth!.userId,
      jobId: parsed.data.jobId,
      jobTitleSnapshot: parsed.data.jobTitle,
      companySnapshot: parsed.data.company || undefined,
      resumeRecordId: resume._id,
      cvSha256Hash: resume.sha256Hash,
      normalizedTextFingerprint: resume.normalizedTextFingerprint ?? null,
      applicationSubmittedAt: new Date(),
      submissionSource: parsed.data.submissionSource,
      applicationStatus: 'submitted',
      needsDuplicateReview: Boolean(sameJobDifferentCv),
    });

    res.status(201).json({
      ok: true,
      message: 'Application submitted successfully.',
      application: {
        id: application._id.toString(),
        jobId: application.jobId,
        jobTitle: application.jobTitleSnapshot,
        company: application.companySnapshot ?? '',
        resumeRecordId: resume._id.toString(),
        resumeFileName: resume.originalFileName,
        resumeMimeType: resume.mimeType,
        applicationSubmittedAt: application.applicationSubmittedAt,
        applicationStatus: application.applicationStatus,
      },
    });
  } catch (err: unknown) {
    const mongoErr = err as { code?: number };
    // Concurrent race condition caught atomically by MongoDB unique compound index
    if (mongoErr?.code === 11000) {
      res.status(409).json({
        ok: false,
        code: 'ALREADY_APPLIED',
        displayLabel: 'Already Applied',
        message: 'You have already applied for this job with this resume.',
      });
      return;
    }
    throw err;
  }
});

/**
 * GET /api/applications/me
 * Never exposes internal CRM IDs, notes, or fake recruitment-stage statuses.
 */
router.get('/me', async (req: AuthenticatedRequest, res) => {
  const identity = await CandidateIdentityModel.findOne({ userId: req.auth!.userId }).lean();
  if (!identity) {
    res.json({ ok: true, applications: [] });
    return;
  }

  const apps = await CandidateApplicationModel.find({ candidateIdentityId: identity._id })
    .populate('resumeRecordId', 'originalFileName mimeType')
    .sort({ applicationSubmittedAt: -1 })
    .lean();

  res.json({
    ok: true,
    applications: apps.map((a) => {
      const resumeObj = a.resumeRecordId as {
        _id?: { toString(): string };
        originalFileName?: string;
        mimeType?: string;
      } | null;
      return {
        id: a._id.toString(),
        jobId: a.jobId,
        jobTitle: a.jobTitleSnapshot,
        company: a.companySnapshot ?? '',
        resumeRecordId: resumeObj?._id?.toString() ?? '',
        resumeFileName: resumeObj?.originalFileName ?? '',
        resumeMimeType: resumeObj?.mimeType ?? '',
        applicationSubmittedAt: a.applicationSubmittedAt,
        applicationStatus: a.applicationStatus,
      };
    }),
  });
});

/**
 * GET /api/applications/me/:applicationId
 * Strict ownership verification.
 */
router.get('/me/:applicationId', async (req: AuthenticatedRequest, res) => {
  const identity = await CandidateIdentityModel.findOne({ userId: req.auth!.userId }).lean();
  if (!identity) {
    res.status(404).json({ ok: false, message: 'Application not found.' });
    return;
  }

  const app = await CandidateApplicationModel.findOne({
    _id: req.params.applicationId,
    candidateIdentityId: identity._id,
  })
    .populate('resumeRecordId', 'originalFileName mimeType')
    .lean();

  if (!app) {
    res.status(404).json({ ok: false, message: 'Application not found.' });
    return;
  }

  const resumeObj = app.resumeRecordId as {
    _id?: { toString(): string };
    originalFileName?: string;
    mimeType?: string;
  } | null;

  res.json({
    ok: true,
    application: {
      id: app._id.toString(),
      jobId: app.jobId,
      jobTitle: app.jobTitleSnapshot,
      company: app.companySnapshot ?? '',
      resumeRecordId: resumeObj?._id?.toString() ?? '',
      resumeFileName: resumeObj?.originalFileName ?? '',
      resumeMimeType: resumeObj?.mimeType ?? '',
      applicationSubmittedAt: app.applicationSubmittedAt,
      applicationStatus: app.applicationStatus,
    },
  });
});

export default router;
