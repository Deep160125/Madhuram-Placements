import { Router } from 'express';
import multer from 'multer';
import { getStorageConfig } from '../config/env.ts';
import {
  requireAuth,
  requireRoles,
  type AuthenticatedRequest,
} from '../middleware/auth.middleware.ts';
import {
  CandidateIdentityModel,
  CandidateVerificationModel,
  ReferralModel,
  ResumeRecordModel,
  UserModel,
  UserProfileModel,
} from '../models/index.ts';
import { USER_CAPABILITIES, USER_ROLES } from '../models/roles.ts';
import {
  computeNormalizedTextFingerprint,
  computeSha256Hex,
  validateCvBuffer,
} from '../services/cv/cvFingerprint.ts';
import { getCvStorage } from '../services/storage/cvStorage.ts';
import { normalizeEmail, normalizeMobile } from '../utils/security.ts';
import { candidateProfileSchema } from '../utils/phase3Validation.ts';

const router = Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: getStorageConfig().maxCvBytes },
});

/**
 * Strips internal CRM fields & admin notes from candidate-facing responses.
 */
function serializeCandidateForOwner(
  identity: Record<string, unknown>,
  resumes: Array<Record<string, unknown>>
) {
  const currentResume = resumes.find((r) => r.isCurrent) ?? null;
  const requiredFields = [
    identity.fullName,
    identity.normalizedEmail,
    identity.normalizedMobile,
    identity.currentCity,
    identity.state,
    identity.totalExperienceYears,
    identity.highestQualification,
    identity.preferredJobRole,
    identity.preferredIndustry,
    currentResume,
  ];
  const completedCount = requiredFields.filter(
    (v) => v !== undefined && v !== null && v !== ''
  ).length;

  return {
    id: String(identity._id),
    fullName: identity.fullName,
    email: identity.normalizedEmail,
    mobile: identity.normalizedMobile,
    currentCity: identity.currentCity ?? '',
    state: identity.state ?? '',
    totalExperienceYears: identity.totalExperienceYears ?? null,
    currentEmploymentStatus: identity.currentEmploymentStatus ?? '',
    highestQualification: identity.highestQualification ?? '',
    preferredJobRole: identity.preferredJobRole ?? '',
    preferredIndustry: identity.preferredIndustry ?? '',
    linkedinUrl: identity.linkedinUrl ?? '',
    additionalInfo: identity.additionalInfo ?? '',
    profileCompletionPercent: Math.round((completedCount / requiredFields.length) * 100),
    currentResume: currentResume
      ? {
          id: String(currentResume._id),
          originalFileName: currentResume.originalFileName,
          mimeType: currentResume.mimeType,
          fileSize: currentResume.fileSize,
          isCurrent: Boolean(currentResume.isCurrent),
          uploadedAt: currentResume.uploadedAt,
        }
      : null,
    createdAt: identity.createdAt,
    updatedAt: identity.updatedAt,
  };
}

/**
 * Helper to flag possible duplicate identities (normalized email/mobile) for manual admin review.
 * Never auto-merges or rejects based on name similarity.
 */
async function ensureVerificationQueueEntry(
  candidateIdentityId: string,
  normalizedEmail: string,
  normalizedMobile: string
): Promise<void> {
  const matches = await CandidateIdentityModel.find({
    _id: { $ne: candidateIdentityId },
    $or: [{ normalizedEmail }, { normalizedMobile }],
  })
    .select('_id')
    .lean();

  const existing = await CandidateVerificationModel.findOne({ candidateIdentityId });
  if (!existing) {
    await CandidateVerificationModel.create({
      candidateIdentityId,
      reviewStatus: matches.length > 0 ? 'possible_duplicate' : 'pending_review',
      matchedCandidateIdentityIds: matches.map((m) => m._id),
      crmSubmissionPermitted: false,
    });
    if (matches.length > 0) {
      await CandidateIdentityModel.updateOne(
        { _id: candidateIdentityId },
        { $set: { crmVerificationStatus: 'possible_duplicate' } }
      );
    }
  } else if (matches.length > 0 && existing.reviewStatus === 'pending_review') {
    existing.reviewStatus = 'possible_duplicate';
    existing.matchedCandidateIdentityIds = matches.map((m) => m._id);
    await existing.save();
  }
}

router.use(requireAuth);

/**
 * GET /api/candidates/me
 */
router.get('/me', async (req: AuthenticatedRequest, res) => {
  const identity = await CandidateIdentityModel.findOne({ userId: req.auth!.userId }).lean();
  if (!identity) {
    res.json({ ok: true, candidate: null });
    return;
  }
  const resumes = await ResumeRecordModel.find({ candidateIdentityId: identity._id })
    .sort({ uploadedAt: -1 })
    .lean();

  res.json({
    ok: true,
    candidate: serializeCandidateForOwner(
      identity as unknown as Record<string, unknown>,
      resumes as unknown as Array<Record<string, unknown>>
    ),
  });
});

/**
 * PATCH /api/candidates/me
 * Creates (if missing) or updates the user's SINGLE candidate identity atomically.
 */
router.patch('/me', async (req: AuthenticatedRequest, res) => {
  const parsed = candidateProfileSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      ok: false,
      code: 'VALIDATION_ERROR',
      message: parsed.error.issues[0]?.message || 'Invalid candidate profile details.',
    });
    return;
  }

  const user = await UserModel.findById(req.auth!.userId);
  if (!user) {
    res.status(404).json({ ok: false, message: 'Account not found.' });
    return;
  }

  // Ensure candidate capability is enabled on this unified account
  if (!user.capabilities.includes(USER_CAPABILITIES.CANDIDATE)) {
    user.capabilities.push(USER_CAPABILITIES.CANDIDATE);
  }
  if (!user.roles.includes(USER_ROLES.CANDIDATE)) {
    user.roles.push(USER_ROLES.CANDIDATE);
  }
  await user.save();

  const data = parsed.data;
  const normalizedEmail = data.email ? normalizeEmail(data.email) : user.normalizedEmail;
  const normalizedMobile = data.mobile ? normalizeMobile(data.mobile) : user.normalizedMobile;

  const updateFields: Record<string, unknown> = {
    fullName: data.fullName || user.fullName,
    normalizedEmail,
    normalizedMobile,
  };
  const optionalKeys = [
    'currentCity',
    'state',
    'totalExperienceYears',
    'currentEmploymentStatus',
    'highestQualification',
    'preferredJobRole',
    'preferredIndustry',
    'linkedinUrl',
    'additionalInfo',
  ] as const;
  for (const key of optionalKeys) {
    if (data[key] !== undefined) {
      updateFields[key] = data[key] === null ? undefined : data[key];
    }
  }

  // Atomic upsert keyed on unique `userId` prevents accidental duplicate identities
  const identity = await CandidateIdentityModel.findOneAndUpdate(
    { userId: user._id },
    { $set: updateFields, $setOnInsert: { userId: user._id } },
    { new: true, upsert: true }
  );

  // Sync convenient fields into userprofiles
  await UserProfileModel.findOneAndUpdate(
    { userId: user._id },
    {
      $set: {
        city: data.currentCity ?? undefined,
        state: data.state ?? undefined,
        totalExperienceYears: data.totalExperienceYears ?? undefined,
        preferredIndustry: data.preferredIndustry ?? undefined,
        linkedinUrl: data.linkedinUrl ?? undefined,
      },
    },
    { upsert: true }
  );

  await ensureVerificationQueueEntry(
    identity._id.toString(),
    identity.normalizedEmail,
    identity.normalizedMobile
  );

  // Preserve existing referral relationship by linking candidateIdentityId without creating a new referral
  await ReferralModel.updateOne(
    { referredUserId: user._id, candidateIdentityId: { $exists: false } },
    { $set: { candidateIdentityId: identity._id } }
  );

  const resumes = await ResumeRecordModel.find({ candidateIdentityId: identity._id })
    .sort({ uploadedAt: -1 })
    .lean();

  res.json({
    ok: true,
    candidate: serializeCandidateForOwner(
      identity.toObject() as unknown as Record<string, unknown>,
      resumes as unknown as Array<Record<string, unknown>>
    ),
    message: 'Candidate profile saved successfully.',
  });
});

/**
 * POST /api/candidates/me/resume
 * Validates actual file magic bytes, saves privately, computes SHA-256 + normalized text fingerprint,
 * keeps previous resume history, marks new resume as current, and NEVER auto-submits to CRM.
 */
router.post('/me/resume', (req: AuthenticatedRequest, res) => {
  upload.single('resume')(req, res, async (multerErr: unknown) => {
    if (multerErr) {
      const msg =
        multerErr instanceof multer.MulterError && multerErr.code === 'LIMIT_FILE_SIZE'
          ? `Resume file exceeds the ${Math.round(getStorageConfig().maxCvBytes / (1024 * 1024))} MB limit.`
          : 'Invalid file upload request.';
      res.status(400).json({ ok: false, code: 'UPLOAD_ERROR', message: msg });
      return;
    }

    if (!req.file) {
      res.status(400).json({ ok: false, code: 'FILE_REQUIRED', message: 'Please attach a resume file.' });
      return;
    }

    const validation = validateCvBuffer(
      req.file.buffer,
      req.file.originalname,
      req.file.mimetype,
      getStorageConfig().maxCvBytes
    );
    if (!validation.ok) {
      res.status(400).json({ ok: false, code: 'INVALID_FILE', message: validation.message });
      return;
    }

    const user = await UserModel.findById(req.auth!.userId);
    if (!user) {
      res.status(404).json({ ok: false, message: 'Account not found.' });
      return;
    }

    const identity = await CandidateIdentityModel.findOneAndUpdate(
      { userId: user._id },
      {
        $setOnInsert: {
          userId: user._id,
          fullName: user.fullName,
          normalizedEmail: user.normalizedEmail,
          normalizedMobile: user.normalizedMobile,
        },
      },
      { new: true, upsert: true }
    );

    const sha256Hash = computeSha256Hex(req.file.buffer);
    const normalizedTextFingerprint = computeNormalizedTextFingerprint(
      req.file.buffer,
      validation.file.extension
    );

    // Check if an identical CV was already uploaded for this candidate identity
    const identicalExisting = await ResumeRecordModel.findOne({
      candidateIdentityId: identity._id,
      sha256Hash,
    }).lean();

    if (identicalExisting) {
      await ResumeRecordModel.updateMany(
        { candidateIdentityId: identity._id },
        { $set: { isCurrent: false } }
      );
      await ResumeRecordModel.updateOne(
        { _id: identicalExisting._id },
        { $set: { isCurrent: true } }
      );
      res.json({
        ok: true,
        reusedExisting: true,
        message: 'This exact resume file is already saved and has been set as your current CV.',
        resume: {
          id: identicalExisting._id.toString(),
          originalFileName: identicalExisting.originalFileName,
          mimeType: identicalExisting.mimeType,
          fileSize: identicalExisting.fileSize,
          isCurrent: true,
          hasTextFingerprint: Boolean(identicalExisting.normalizedTextFingerprint),
          uploadedAt: identicalExisting.uploadedAt,
        },
      });
      return;
    }

    const storage = getCvStorage();
    const stored = await storage.save(req.file.buffer, validation.file.extension);

    // Preserve previous CV records — mark old ones as historical (`isCurrent: false`)
    await ResumeRecordModel.updateMany(
      { candidateIdentityId: identity._id, isCurrent: true },
      { $set: { isCurrent: false } }
    );

    const record = await ResumeRecordModel.create({
      candidateIdentityId: identity._id,
      userId: user._id,
      originalFileName: req.file.originalname,
      storedFileName: stored.storedFileName,
      storageProvider: stored.storageProvider,
      storageKey: stored.storageKey,
      mimeType: validation.file.mimeType,
      fileSize: req.file.size,
      sha256Hash,
      normalizedTextFingerprint,
      isPublic: false,
      isCurrent: true,
    });

    await ensureVerificationQueueEntry(
      identity._id.toString(),
      identity.normalizedEmail,
      identity.normalizedMobile
    );

    res.status(201).json({
      ok: true,
      reusedExisting: false,
      message: 'Resume uploaded securely to private storage.',
      resume: {
        id: record._id.toString(),
        originalFileName: record.originalFileName,
        mimeType: record.mimeType,
        fileSize: record.fileSize,
        isCurrent: record.isCurrent,
        hasTextFingerprint: Boolean(record.normalizedTextFingerprint),
        uploadedAt: record.uploadedAt,
      },
    });
  });
});

/**
 * GET /api/candidates/me/resumes
 * Never exposes internal storage paths or storage credentials.
 */
router.get('/me/resumes', async (req: AuthenticatedRequest, res) => {
  const identity = await CandidateIdentityModel.findOne({ userId: req.auth!.userId }).lean();
  if (!identity) {
    res.json({ ok: true, resumes: [] });
    return;
  }
  const resumes = await ResumeRecordModel.find({ candidateIdentityId: identity._id })
    .sort({ uploadedAt: -1 })
    .select('originalFileName mimeType fileSize isCurrent normalizedTextFingerprint uploadedAt')
    .lean();

  res.json({
    ok: true,
    resumes: resumes.map((r) => ({
      id: r._id.toString(),
      originalFileName: r.originalFileName,
      mimeType: r.mimeType,
      fileSize: r.fileSize,
      isCurrent: r.isCurrent,
      hasTextFingerprint: Boolean(r.normalizedTextFingerprint),
      uploadedAt: r.uploadedAt,
    })),
  });
});

/**
 * GET /api/candidates/me/resumes/:resumeId/download
 * Strict ownership check — only the owning candidate can download through this route.
 */
router.get('/me/resumes/:resumeId/download', async (req: AuthenticatedRequest, res) => {
  const identity = await CandidateIdentityModel.findOne({ userId: req.auth!.userId }).lean();
  if (!identity) {
    res.status(404).json({ ok: false, message: 'Resume not found.' });
    return;
  }

  const record = await ResumeRecordModel.findOne({
    _id: req.params.resumeId,
    candidateIdentityId: identity._id,
  }).lean();

  if (!record) {
    res.status(404).json({ ok: false, message: 'Resume not found.' });
    return;
  }

  try {
    const buffer = await getCvStorage().read(record.storageKey);
    res.setHeader('Content-Type', record.mimeType);
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="${record.originalFileName.replace(/[^a-zA-Z0-9._-]/g, '_')}"`
    );
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.send(buffer);
  } catch {
    res.status(404).json({ ok: false, message: 'Stored resume file could not be read.' });
  }
});

// Keep explicit admin-check note export safe
export const ensureAdminCanDownloadResume = requireRoles([
  USER_ROLES.RECRUITMENT_ADMIN,
  USER_ROLES.SUPER_ADMIN,
]);

export default router;
