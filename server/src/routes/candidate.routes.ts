import { Router, type NextFunction, type Request, type Response } from 'express';
import multer from 'multer';
import { getStorageConfig } from '../config/env.ts';
import {
  requireAuth,
  requireRoles,
  type AuthenticatedRequest,
} from '../middleware/auth.middleware.ts';
import {
  CandidateApplicationModel,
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

function maybeParseMultipartResume(req: Request, res: Response, next: NextFunction): void {
  const ct = String(req.headers['content-type'] || '').toLowerCase();
  if (!ct.startsWith('multipart/form-data')) {
    next();
    return;
  }
  upload.single('resume')(req, res, (err: unknown) => {
    if (err) {
      const msg =
        err instanceof multer.MulterError && err.code === 'LIMIT_FILE_SIZE'
          ? `Resume file exceeds the ${Math.round(getStorageConfig().maxCvBytes / (1024 * 1024))} MB limit.`
          : 'Invalid multipart upload request.';
      res.status(400).json({ ok: false, code: 'UPLOAD_ERROR', message: msg });
      return;
    }
    next();
  });
}

function serializeResumeSummary(r: Record<string, unknown>) {
  const mimeType = String(r.mimeType ?? '');
  return {
    id: String(r._id ?? r.id),
    originalFileName: String(r.originalFileName ?? ''),
    mimeType,
    isPdf: mimeType === 'application/pdf',
    fileSize: Number(r.fileSize ?? 0),
    isCurrent: Boolean(r.isCurrent),
    hasTextFingerprint: Boolean(r.normalizedTextFingerprint),
    uploadedAt: r.uploadedAt,
  };
}

export const MAX_SAVED_CVS = 4;

/**
 * Removes an unused CV permanently from DB + private disk storage, OR soft-archives it
 * if referenced by any past submitted job application so application history remains intact.
 */
async function archiveOrRemoveResume(record: {
  _id: unknown;
  storageKey: string;
}): Promise<boolean> {
  const usedInApplication = await CandidateApplicationModel.exists({
    resumeRecordId: record._id,
  });
  if (usedInApplication) {
    await ResumeRecordModel.updateOne(
      { _id: record._id },
      { $set: { isCurrent: false, deletedByUserAt: new Date() } }
    );
    return true;
  }
  await ResumeRecordModel.deleteOne({ _id: record._id });
  try {
    await getCvStorage().remove(record.storageKey);
  } catch {
    // Missing local file should not block freeing the DB slot
  }
  return false;
}

/**
 * Validates, deduplicates, enforces MAX_SAVED_CVS (4), supports atomic slot swapping
 * (`replaceResumeId`), stores privately, and preserves application history.
 */
async function storeOrReuseResumeForIdentity(
  identityId: unknown,
  userId: unknown,
  file: Express.Multer.File,
  makeCurrent: boolean,
  replaceResumeId?: string
): Promise<
  | {
      ok: true;
      reusedExisting: boolean;
      swapped: boolean;
      archivedPrevious: boolean;
      resume: ReturnType<typeof serializeResumeSummary>;
    }
  | { ok: false; status: number; code: string; message: string }
> {
  const validation = validateCvBuffer(
    file.buffer,
    file.originalname,
    file.mimetype,
    getStorageConfig().maxCvBytes
  );
  if (!validation.ok) {
    return { ok: false, status: 400, code: 'INVALID_FILE', message: validation.message };
  }

  const sha256Hash = computeSha256Hex(file.buffer);
  const normalizedTextFingerprint = computeNormalizedTextFingerprint(
    file.buffer,
    validation.file.extension
  );

  const existingCount = await ResumeRecordModel.countDocuments({
    candidateIdentityId: identityId,
    deletedByUserAt: null,
  });

  // Resolve swap target upfront if provided
  let swapTarget: { _id: unknown; storageKey: string; isCurrent: boolean } | null = null;
  if (replaceResumeId) {
    const foundTarget = await ResumeRecordModel.findOne({
      _id: replaceResumeId,
      candidateIdentityId: identityId,
      deletedByUserAt: null,
    }).lean();
    if (!foundTarget) {
      return {
        ok: false,
        status: 404,
        code: 'SWAP_TARGET_NOT_FOUND',
        message: 'The CV slot you selected to swap was not found.',
      };
    }
    swapTarget = {
      _id: foundTarget._id,
      storageKey: foundTarget.storageKey,
      isCurrent: Boolean(foundTarget.isCurrent),
    };
  }

  const identicalExisting = await ResumeRecordModel.findOne({
    candidateIdentityId: identityId,
    sha256Hash,
  }).lean();

  if (identicalExisting) {
    const isAlreadyActive = !identicalExisting.deletedByUserAt;
    if (!isAlreadyActive && existingCount >= MAX_SAVED_CVS && !swapTarget) {
      return {
        ok: false,
        status: 400,
        code: 'CV_LIMIT_REACHED',
        message: `Maximum of ${MAX_SAVED_CVS} saved CVs reached. Please choose an existing CV to swap with your new one, or delete one first.`,
      };
    }

    let archivedPrevious = false;
    let swapped = false;
    if (
      swapTarget &&
      String(swapTarget._id) !== String(identicalExisting._id)
    ) {
      archivedPrevious = await archiveOrRemoveResume(swapTarget);
      swapped = true;
    }

    const shouldSetCurrent =
      makeCurrent || existingCount === 0 || Boolean(swapTarget?.isCurrent);

    if (shouldSetCurrent) {
      await ResumeRecordModel.updateMany(
        { candidateIdentityId: identityId, deletedByUserAt: null },
        { $set: { isCurrent: false } }
      );
    }
    await ResumeRecordModel.updateOne(
      { _id: identicalExisting._id },
      {
        $set: {
          deletedByUserAt: null,
          isCurrent: shouldSetCurrent ? true : identicalExisting.isCurrent,
        },
      }
    );
    return {
      ok: true,
      reusedExisting: isAlreadyActive,
      swapped,
      archivedPrevious,
      resume: serializeResumeSummary({
        ...(identicalExisting as unknown as Record<string, unknown>),
        deletedByUserAt: null,
        isCurrent: shouldSetCurrent ? true : identicalExisting.isCurrent,
      }),
    };
  }

  // Enforce 4-CV slot cap for brand new uploads
  if (existingCount >= MAX_SAVED_CVS && !swapTarget) {
    return {
      ok: false,
      status: 400,
      code: 'CV_LIMIT_REACHED',
      message: `Maximum of ${MAX_SAVED_CVS} saved CVs reached. Please choose an existing CV to swap with your new one, or delete one first.`,
    };
  }

  const shouldSetCurrent =
    makeCurrent || existingCount === 0 || Boolean(swapTarget?.isCurrent);

  const storage = getCvStorage();
  const stored = await storage.save(file.buffer, validation.file.extension);

  if (shouldSetCurrent) {
    await ResumeRecordModel.updateMany(
      { candidateIdentityId: identityId, isCurrent: true },
      { $set: { isCurrent: false } }
    );
  }

  const record = await ResumeRecordModel.create({
    candidateIdentityId: identityId,
    userId,
    originalFileName: file.originalname,
    storedFileName: stored.storedFileName,
    storageProvider: stored.storageProvider,
    storageKey: stored.storageKey,
    mimeType: validation.file.mimeType,
    fileSize: file.size,
    sha256Hash,
    normalizedTextFingerprint,
    isPublic: false,
    isCurrent: shouldSetCurrent,
  });

  // Remove or archive the swapped CV ONLY AFTER the new file is safely stored in disk + DB
  let archivedPrevious = false;
  let swapped = false;
  if (swapTarget) {
    archivedPrevious = await archiveOrRemoveResume(swapTarget);
    swapped = true;
  }

  return {
    ok: true,
    reusedExisting: false,
    swapped,
    archivedPrevious,
    resume: serializeResumeSummary(record.toObject() as unknown as Record<string, unknown>),
  };
}

/**
 * Strips internal CRM fields & admin notes from candidate-facing responses
 * while merging user + userprofiles fallbacks so profile data always renders accurately.
 */
function serializeCandidateForOwner(
  identity: Record<string, unknown> | null,
  resumes: Array<Record<string, unknown>>,
  userDoc?: Record<string, unknown> | null,
  profileDoc?: Record<string, unknown> | null
) {
  const serializedResumes = resumes.map(serializeResumeSummary);
  const currentResume = serializedResumes.find((r) => r.isCurrent) ?? serializedResumes[0] ?? null;

  const fullName = String(identity?.fullName || userDoc?.fullName || '');
  const email = String(userDoc?.email || identity?.normalizedEmail || '');
  const mobile = String(userDoc?.mobile || identity?.normalizedMobile || '');
  const address = String(profileDoc?.address || '');
  const currentCity = String(identity?.currentCity || profileDoc?.city || '');
  const state = String(identity?.state || profileDoc?.state || '');
  const country = String(profileDoc?.country || 'India');
  const currentLocation = String(
    profileDoc?.currentLocation || [currentCity, state].filter(Boolean).join(', ')
  );
  const totalExperienceYears =
    identity?.totalExperienceYears ?? profileDoc?.totalExperienceYears ?? null;
  const currentEmploymentStatus = String(identity?.currentEmploymentStatus || '');
  const highestQualification = String(identity?.highestQualification || '');
  const preferredJobRole = String(identity?.preferredJobRole || '');
  const preferredIndustry = String(
    identity?.preferredIndustry || profileDoc?.preferredIndustry || ''
  );
  const linkedinUrl = String(identity?.linkedinUrl || profileDoc?.linkedinUrl || '');
  const bio = String(profileDoc?.bio || '');
  const additionalInfo = String(identity?.additionalInfo || '');

  const requiredFields = [
    fullName,
    email,
    mobile,
    currentCity,
    state,
    totalExperienceYears,
    highestQualification,
    preferredJobRole,
    preferredIndustry,
    currentResume,
  ];
  const completedCount = requiredFields.filter(
    (v) => v !== undefined && v !== null && v !== ''
  ).length;

  return {
    id: identity?._id ? String(identity._id) : '',
    fullName,
    email,
    mobile,
    address,
    currentCity,
    state,
    country,
    currentLocation,
    totalExperienceYears,
    currentEmploymentStatus,
    highestQualification,
    preferredJobRole,
    preferredIndustry,
    linkedinUrl,
    bio,
    additionalInfo,
    profileCompletionPercent: Math.round((completedCount / requiredFields.length) * 100),
    currentResume,
    resumes: serializedResumes,
    maxSavedCvs: MAX_SAVED_CVS,
    createdAt: identity?.createdAt ?? userDoc?.createdAt ?? null,
    updatedAt: identity?.updatedAt ?? profileDoc?.updatedAt ?? null,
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
 * Always merges account + userprofiles + candidateidentities + ALL saved resumes
 * so profile data displays accurately everywhere.
 */
router.get('/me', async (req: AuthenticatedRequest, res) => {
  const [user, profile, identity] = await Promise.all([
    UserModel.findById(req.auth!.userId).lean(),
    UserProfileModel.findOne({ userId: req.auth!.userId }).lean(),
    CandidateIdentityModel.findOne({ userId: req.auth!.userId }).lean(),
  ]);

  if (!user) {
    res.status(404).json({ ok: false, message: 'Account not found.' });
    return;
  }

  const resumes = identity
    ? await ResumeRecordModel.find({
        candidateIdentityId: identity._id,
        deletedByUserAt: null,
      })
        .sort({ isCurrent: -1, uploadedAt: -1 })
        .lean()
    : [];

  res.json({
    ok: true,
    hasCandidateRecord: Boolean(identity),
    candidate: serializeCandidateForOwner(
      (identity as unknown as Record<string, unknown>) || null,
      resumes as unknown as Array<Record<string, unknown>>,
      user as unknown as Record<string, unknown>,
      (profile as unknown as Record<string, unknown>) || null
    ),
  });
});

/**
 * PATCH /api/candidates/me
 * Accepts JSON or multipart/form-data (with optional `resume` file).
 * - Creates or updates the user's SINGLE candidate identity + syncs users & userprofiles.
 * - Enforces mandatory CV rule: saving a candidate profile requires either an attached
 *   CV file, a valid `selectedResumeId`, or at least one existing saved CV.
 * - Supports switching which older CV is current via `selectedResumeId` (older CVs are preserved).
 */
router.patch('/me', maybeParseMultipartResume, async (req: AuthenticatedRequest, res) => {
  const rawBody = { ...(req.body || {}) } as Record<string, unknown>;
  if (typeof rawBody.totalExperienceYears === 'string') {
    rawBody.totalExperienceYears =
      rawBody.totalExperienceYears.trim() === ''
        ? null
        : Number(rawBody.totalExperienceYears);
  }
  if (typeof rawBody.totalExperienceYears === 'number' && Number.isNaN(rawBody.totalExperienceYears)) {
    rawBody.totalExperienceYears = null;
  }

  const parsed = candidateProfileSchema.safeParse(rawBody);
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

  const data = parsed.data;
  const existingIdentity = await CandidateIdentityModel.findOne({ userId: user._id }).lean();
  const existingResumeCount = existingIdentity
    ? await ResumeRecordModel.countDocuments({
        candidateIdentityId: existingIdentity._id,
        deletedByUserAt: null,
      })
    : 0;

  if (!req.file && !data.selectedResumeId && existingResumeCount === 0) {
    res.status(400).json({
      ok: false,
      code: 'RESUME_REQUIRED',
      message: 'Please attach your CV (PDF, DOC, or DOCX) to complete your profile.',
    });
    return;
  }

  // Validate selectedResumeId belongs to this user before updating
  if (data.selectedResumeId) {
    if (!existingIdentity) {
      res.status(404).json({ ok: false, code: 'RESUME_NOT_FOUND', message: 'Selected CV was not found.' });
      return;
    }
    const owned = await ResumeRecordModel.exists({
      _id: data.selectedResumeId,
      candidateIdentityId: existingIdentity._id,
      deletedByUserAt: null,
    });
    if (!owned) {
      res.status(404).json({ ok: false, code: 'RESUME_NOT_FOUND', message: 'Selected CV was not found.' });
      return;
    }
  }

  // Ensure candidate capability is enabled on this unified account
  if (!user.capabilities.includes(USER_CAPABILITIES.CANDIDATE)) {
    user.capabilities.push(USER_CAPABILITIES.CANDIDATE);
  }
  if (!user.roles.includes(USER_ROLES.CANDIDATE)) {
    user.roles.push(USER_ROLES.CANDIDATE);
  }
  if (data.fullName) {
    user.fullName = data.fullName;
  }
  await user.save();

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

  // Sync personal profile fields into userprofiles so both views stay identical
  const profileSync: Record<string, unknown> = {};
  if (data.address !== undefined) profileSync.address = data.address;
  if (data.currentCity !== undefined) profileSync.city = data.currentCity;
  if (data.state !== undefined) profileSync.state = data.state;
  if (data.country !== undefined) profileSync.country = data.country || 'India';
  if (data.currentLocation !== undefined) {
    profileSync.currentLocation = data.currentLocation;
  } else if (data.currentCity !== undefined || data.state !== undefined) {
    const loc = [data.currentCity ?? identity.currentCity, data.state ?? identity.state]
      .filter(Boolean)
      .join(', ');
    if (loc) profileSync.currentLocation = loc;
  }
  if (data.totalExperienceYears !== undefined) {
    profileSync.totalExperienceYears = data.totalExperienceYears ?? undefined;
  }
  if (data.preferredIndustry !== undefined) {
    profileSync.preferredIndustry = data.preferredIndustry;
  }
  if (data.linkedinUrl !== undefined) {
    profileSync.linkedinUrl = data.linkedinUrl;
  }
  if (data.bio !== undefined) {
    profileSync.bio = data.bio;
  }

  const updatedProfile = await UserProfileModel.findOneAndUpdate(
    { userId: user._id },
    { $set: profileSync },
    { new: true, upsert: true }
  ).lean();

  let resumeMessage = '';
  if (req.file) {
    const storedRes = await storeOrReuseResumeForIdentity(
      identity._id,
      user._id,
      req.file,
      Boolean(!data.replaceResumeId),
      data.replaceResumeId
    );
    if (!storedRes.ok) {
      res.status(storedRes.status).json({
        ok: false,
        code: storedRes.code,
        message: storedRes.message,
      });
      return;
    }
    resumeMessage = storedRes.swapped
      ? storedRes.archivedPrevious
        ? ' CV slot swapped with your new file (previous CV archived privately for past application history).'
        : ' CV slot swapped with your new file.'
      : storedRes.reusedExisting
        ? ' Same resume file was already saved and set as your current CV.'
        : ` New CV saved (${MAX_SAVED_CVS} max slots).`;
  } else if (data.selectedResumeId) {
    await ResumeRecordModel.updateMany(
      { candidateIdentityId: identity._id, deletedByUserAt: null },
      { $set: { isCurrent: false } }
    );
    await ResumeRecordModel.updateOne(
      { _id: data.selectedResumeId, candidateIdentityId: identity._id, deletedByUserAt: null },
      { $set: { isCurrent: true } }
    );
    resumeMessage = ' Selected CV set as your current resume.';
  }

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

  const resumes = await ResumeRecordModel.find({
    candidateIdentityId: identity._id,
    deletedByUserAt: null,
  })
    .sort({ isCurrent: -1, uploadedAt: -1 })
    .lean();

  res.json({
    ok: true,
    hasCandidateRecord: true,
    candidate: serializeCandidateForOwner(
      identity.toObject() as unknown as Record<string, unknown>,
      resumes as unknown as Array<Record<string, unknown>>,
      user.toObject() as unknown as Record<string, unknown>,
      (updatedProfile as unknown as Record<string, unknown>) || null
    ),
    message: `Profile saved successfully.${resumeMessage}`,
  });
});

/**
 * POST /api/candidates/me/resume
 * CV changes outside Update Profile are ONLY permitted as part of applying for a job
 * (`purpose=apply`). Standalone profile-less CV swaps are blocked so CV stays coupled
 * to the Update Profile or Apply workflow. All older CVs are preserved.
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

    const purpose = String(req.body?.purpose || req.query.purpose || '').trim().toLowerCase();
    if (purpose !== 'apply') {
      res.status(400).json({
        ok: false,
        code: 'PROFILE_UPDATE_REQUIRED',
        message:
          'CV cannot be changed alone. Please update your CV via Update Profile or while applying for a job.',
      });
      return;
    }

    if (!req.file) {
      res.status(400).json({ ok: false, code: 'FILE_REQUIRED', message: 'Please attach a resume file.' });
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

    const setAsCurrentRaw = String(req.body?.setAsCurrent ?? 'true').toLowerCase();
    const makeCurrent = setAsCurrentRaw !== 'false';
    const replaceResumeId = String(req.body?.replaceResumeId || '').trim() || undefined;

    const storedRes = await storeOrReuseResumeForIdentity(
      identity._id,
      user._id,
      req.file,
      makeCurrent,
      replaceResumeId
    );
    if (!storedRes.ok) {
      res.status(storedRes.status).json({
        ok: false,
        code: storedRes.code,
        message: storedRes.message,
      });
      return;
    }

    await ensureVerificationQueueEntry(
      identity._id.toString(),
      identity.normalizedEmail,
      identity.normalizedMobile
    );

    res.status(storedRes.reusedExisting ? 200 : 201).json({
      ok: true,
      reusedExisting: storedRes.reusedExisting,
      swapped: storedRes.swapped,
      archivedPrevious: storedRes.archivedPrevious,
      maxSavedCvs: MAX_SAVED_CVS,
      message: storedRes.swapped
        ? 'CV slot swapped cleanly with your new resume.'
        : storedRes.reusedExisting
          ? 'This exact resume file is already saved on your account.'
          : 'Resume saved securely to your account CV library.',
      resume: storedRes.resume,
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
    res.json({ ok: true, resumes: [], maxSavedCvs: MAX_SAVED_CVS });
    return;
  }
  const resumes = await ResumeRecordModel.find({
    candidateIdentityId: identity._id,
    deletedByUserAt: null,
  })
    .sort({ isCurrent: -1, uploadedAt: -1 })
    .select('originalFileName mimeType fileSize isCurrent normalizedTextFingerprint uploadedAt')
    .lean();

  res.json({
    ok: true,
    maxSavedCvs: MAX_SAVED_CVS,
    resumes: resumes.map((r) => serializeResumeSummary(r as unknown as Record<string, unknown>)),
  });
});

/**
 * GET /api/candidates/me/resumes/:resumeId/download
 * Strict ownership check — only the owning candidate can view/download through this route.
 * Pass `?inline=1` to render PDF files inside the website PDF viewer.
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
 * DELETE /api/candidates/me/resumes/:resumeId
 * Allows a user to delete a CV from inside Update Profile.
 * - Requires at least one remaining active CV on the profile (mandatory CV rule).
 * - If not referenced by any submitted job application: deletes file from private storage + DB record.
 * - If referenced by past submitted job applications: soft-deletes (`deletedByUserAt`) so it leaves
 *   the user's CV library without breaking historical application records or audit integrity.
 * - If the deleted CV was current, automatically promotes the newest remaining CV.
 */
router.delete('/me/resumes/:resumeId', async (req: AuthenticatedRequest, res) => {
  const identity = await CandidateIdentityModel.findOne({ userId: req.auth!.userId }).lean();
  if (!identity) {
    res.status(404).json({ ok: false, message: 'Candidate profile not found.' });
    return;
  }

  const record = await ResumeRecordModel.findOne({
    _id: req.params.resumeId,
    candidateIdentityId: identity._id,
    deletedByUserAt: null,
  });

  if (!record) {
    res.status(404).json({ ok: false, message: 'Resume not found.' });
    return;
  }

  const activeCount = await ResumeRecordModel.countDocuments({
    candidateIdentityId: identity._id,
    deletedByUserAt: null,
  });

  if (activeCount <= 1) {
    res.status(400).json({
      ok: false,
      code: 'LAST_CV_PROTECTED',
      message:
        'At least one CV is required on your profile. Please upload another CV first before deleting this one.',
    });
    return;
  }

  const wasCurrent = record.isCurrent;
  const usedInApplication = await CandidateApplicationModel.exists({
    resumeRecordId: record._id,
  });

  if (usedInApplication) {
    record.isCurrent = false;
    record.deletedByUserAt = new Date();
    await record.save();
  } else {
    const storageKey = record.storageKey;
    await ResumeRecordModel.deleteOne({ _id: record._id });
    try {
      await getCvStorage().remove(storageKey);
    } catch {
      // Missing local file shouldn't fail the DB deletion response
    }
  }

  if (wasCurrent) {
    const nextCurrent = await ResumeRecordModel.findOne({
      candidateIdentityId: identity._id,
      deletedByUserAt: null,
    }).sort({ uploadedAt: -1 });
    if (nextCurrent) {
      nextCurrent.isCurrent = true;
      await nextCurrent.save();
    }
  }

  const remaining = await ResumeRecordModel.find({
    candidateIdentityId: identity._id,
    deletedByUserAt: null,
  })
    .sort({ isCurrent: -1, uploadedAt: -1 })
    .lean();

  res.json({
    ok: true,
    archivedForHistory: Boolean(usedInApplication),
    resumes: remaining.map((r) => serializeResumeSummary(r as unknown as Record<string, unknown>)),
    message: usedInApplication
      ? 'CV removed from your profile library. Because it was used in a past job application, a private archive is retained solely for application history.'
      : 'CV deleted permanently from your profile and private storage.',
  });
});

// Keep explicit admin-check note export safe
export const ensureAdminCanDownloadResume = requireRoles([
  USER_ROLES.RECRUITMENT_ADMIN,
  USER_ROLES.SUPER_ADMIN,
]);

export default router;
