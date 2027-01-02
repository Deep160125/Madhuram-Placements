import mongoose, { Schema, type Model, type Types } from 'mongoose';

/**
 * Collection: candidateidentities
 * Independent of login account so:
 * - A referrer can register without a candidate identity or CV.
 * - Repeated profile submissions never create duplicate identities for the same user (`userId` unique sparse).
 * - External CRM references are stored ONLY after authorized manual admin verification.
 */
export interface ICandidateIdentity {
  userId?: Types.ObjectId;
  fullName: string;
  normalizedEmail: string;
  normalizedMobile: string;
  currentCity?: string;
  state?: string;
  totalExperienceYears?: number;
  currentEmploymentStatus?: 'employed' | 'unemployed' | 'student' | 'notice_period' | 'freelance' | '';
  highestQualification?: string;
  preferredJobRole?: string;
  preferredIndustry?: string;
  linkedinUrl?: string;
  additionalInfo?: string;
  crmVerificationStatus:
    | 'pending_review'
    | 'verified_existing_crm'
    | 'verified_new_crm'
    | 'possible_duplicate'
    | 'reconciliation_required';
  crmCandidateId?: string;
  crmLinkedAt?: Date;
  crmLinkedByUserId?: Types.ObjectId;
  potentialDuplicateGroupKey?: string;
  createdAt: Date;
  updatedAt: Date;
}

const candidateIdentitySchema = new Schema<ICandidateIdentity>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', sparse: true, unique: true },
    fullName: { type: String, required: true, trim: true, maxlength: 140 },
    normalizedEmail: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    normalizedMobile: { type: String, required: true, trim: true, index: true },
    currentCity: { type: String, trim: true, maxlength: 100 },
    state: { type: String, trim: true, maxlength: 100 },
    totalExperienceYears: { type: Number, min: 0, max: 60 },
    currentEmploymentStatus: {
      type: String,
      enum: ['employed', 'unemployed', 'student', 'notice_period', 'freelance', ''],
      default: '',
    },
    highestQualification: { type: String, trim: true, maxlength: 140 },
    preferredJobRole: { type: String, trim: true, maxlength: 140 },
    preferredIndustry: { type: String, trim: true, maxlength: 140 },
    linkedinUrl: { type: String, trim: true, maxlength: 300 },
    additionalInfo: { type: String, trim: true, maxlength: 2000 },
    crmVerificationStatus: {
      type: String,
      enum: [
        'pending_review',
        'verified_existing_crm',
        'verified_new_crm',
        'possible_duplicate',
        'reconciliation_required',
      ],
      default: 'pending_review',
      index: true,
    },
    crmCandidateId: { type: String, trim: true, sparse: true, unique: true },
    crmLinkedAt: { type: Date },
    crmLinkedByUserId: { type: Schema.Types.ObjectId, ref: 'User' },
    potentialDuplicateGroupKey: { type: String, trim: true, index: true },
  },
  { timestamps: true, collection: 'candidateidentities' }
);

candidateIdentitySchema.index({ normalizedEmail: 1, normalizedMobile: 1 });

/**
 * Collection: candidateverifications
 * Manual admin verification queue BEFORE any Add Candidate API call.
 */
export interface ICandidateVerification {
  candidateIdentityId: Types.ObjectId;
  reviewStatus:
    | 'pending_review'
    | 'verified_existing_crm'
    | 'verified_new_crm'
    | 'possible_duplicate'
    | 'reconciliation_required';
  matchedCandidateIdentityIds: Types.ObjectId[];
  crmCandidateIdAssigned?: string;
  reviewedByUserId?: Types.ObjectId;
  reviewedAt?: Date;
  notes?: string;
  crmSubmissionPermitted: boolean;
  submissionLockAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const candidateVerificationSchema = new Schema<ICandidateVerification>(
  {
    candidateIdentityId: {
      type: Schema.Types.ObjectId,
      ref: 'CandidateIdentity',
      required: true,
      unique: true,
      index: true,
    },
    reviewStatus: {
      type: String,
      enum: [
        'pending_review',
        'verified_existing_crm',
        'verified_new_crm',
        'possible_duplicate',
        'reconciliation_required',
      ],
      default: 'pending_review',
      index: true,
    },
    matchedCandidateIdentityIds: [
      { type: Schema.Types.ObjectId, ref: 'CandidateIdentity' },
    ],
    crmCandidateIdAssigned: { type: String, trim: true },
    reviewedByUserId: { type: Schema.Types.ObjectId, ref: 'User' },
    reviewedAt: { type: Date },
    notes: { type: String, trim: true, maxlength: 2000 },
    crmSubmissionPermitted: { type: Boolean, default: false, index: true },
    submissionLockAt: { type: Date },
  },
  { timestamps: true, collection: 'candidateverifications' }
);

/**
 * Collection: resumerecords
 * Private CV file metadata + exact SHA-256 hash + optional normalized text fingerprint.
 * Sensitive CV bytes live strictly in private storage (never public URLs).
 */
export interface IResumeRecord {
  candidateIdentityId: Types.ObjectId;
  userId?: Types.ObjectId;
  originalFileName: string;
  storedFileName: string;
  storageProvider: string;
  storageKey: string;
  mimeType: string;
  fileSize: number;
  sha256Hash: string;
  normalizedTextFingerprint?: string | null;
  isPublic: false;
  isCurrent: boolean;
  deletedByUserAt?: Date | null;
  uploadedAt: Date;
  updatedAt: Date;
}

const resumeRecordSchema = new Schema<IResumeRecord>(
  {
    candidateIdentityId: {
      type: Schema.Types.ObjectId,
      ref: 'CandidateIdentity',
      required: true,
      index: true,
    },
    userId: { type: Schema.Types.ObjectId, ref: 'User', index: true },
    originalFileName: { type: String, required: true, trim: true },
    storedFileName: { type: String, required: true, trim: true },
    storageProvider: { type: String, required: true, trim: true },
    storageKey: { type: String, required: true, trim: true, unique: true },
    mimeType: { type: String, required: true, trim: true },
    fileSize: { type: Number, required: true, min: 1 },
    sha256Hash: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    normalizedTextFingerprint: {
      type: String,
      lowercase: true,
      trim: true,
      default: null,
      index: true,
    },
    isPublic: { type: Boolean, default: false, immutable: true },
    isCurrent: { type: Boolean, default: true, index: true },
    deletedByUserAt: { type: Date, default: null, index: true },
  },
  {
    timestamps: { createdAt: 'uploadedAt', updatedAt: 'updatedAt' },
    collection: 'resumerecords',
  }
);

resumeRecordSchema.index({ candidateIdentityId: 1, sha256Hash: 1 });

/**
 * Collection: candidateapplications
 * IMPORTANT:
 * - NO recruitment-stage tracking timeline (no Under Review / Interview / Selected / Rejected / Joined).
 * - Unique compound index on (candidateIdentityId, jobId, cvSha256Hash):
 *     * Same candidate + SAME job + SAME CV => blocked ("Already Applied" / 409 Conflict)
 *     * Same candidate + DIFFERENT job + SAME CV => allowed!
 */
export interface ICandidateApplication {
  candidateIdentityId: Types.ObjectId;
  userId?: Types.ObjectId;
  jobId: string;
  jobTitleSnapshot: string;
  companySnapshot?: string;
  resumeRecordId: Types.ObjectId;
  cvSha256Hash: string;
  normalizedTextFingerprint?: string | null;
  applicationSubmittedAt: Date;
  submissionSource: 'web_portal' | 'apply_form';
  applicationStatus: 'submitted';
  needsDuplicateReview: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const candidateApplicationSchema = new Schema<ICandidateApplication>(
  {
    candidateIdentityId: {
      type: Schema.Types.ObjectId,
      ref: 'CandidateIdentity',
      required: true,
      index: true,
    },
    userId: { type: Schema.Types.ObjectId, ref: 'User', index: true },
    jobId: { type: String, required: true, trim: true, index: true },
    jobTitleSnapshot: { type: String, required: true, trim: true },
    companySnapshot: { type: String, trim: true },
    resumeRecordId: {
      type: Schema.Types.ObjectId,
      ref: 'ResumeRecord',
      required: true,
    },
    cvSha256Hash: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    normalizedTextFingerprint: {
      type: String,
      lowercase: true,
      trim: true,
      default: null,
      index: true,
    },
    applicationSubmittedAt: { type: Date, default: () => new Date(), index: true },
    submissionSource: {
      type: String,
      enum: ['web_portal', 'apply_form'],
      default: 'web_portal',
    },
    applicationStatus: {
      type: String,
      enum: ['submitted'],
      default: 'submitted',
      immutable: true,
    },
    needsDuplicateReview: { type: Boolean, default: false, index: true },
  },
  { timestamps: true, collection: 'candidateapplications' }
);

candidateApplicationSchema.index(
  { candidateIdentityId: 1, jobId: 1, cvSha256Hash: 1 },
  { unique: true, name: 'uniq_candidate_job_cv_sha256' }
);

/**
 * Collection: crmsubmissions
 * Audit-safe CRM submission history & reconciliation log.
 * Never stores raw CV bytes or secret API keys.
 */
export interface ICrmSubmission {
  candidateIdentityId: Types.ObjectId;
  resumeRecordId?: Types.ObjectId;
  idempotencyKey: string;
  approvedByUserId: Types.ObjectId;
  status: 'in_progress' | 'succeeded' | 'failed' | 'reconciliation_required' | 'not_configured';
  crmCandidateIdReturned?: string;
  httpStatus?: number;
  errorSummary?: string;
  reconciledByUserId?: Types.ObjectId;
  reconciledAt?: Date;
  reconciliationNotes?: string;
  createdAt: Date;
  updatedAt: Date;
}

const crmSubmissionSchema = new Schema<ICrmSubmission>(
  {
    candidateIdentityId: {
      type: Schema.Types.ObjectId,
      ref: 'CandidateIdentity',
      required: true,
      index: true,
    },
    resumeRecordId: { type: Schema.Types.ObjectId, ref: 'ResumeRecord' },
    idempotencyKey: { type: String, required: true, unique: true, index: true },
    approvedByUserId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    status: {
      type: String,
      enum: ['in_progress', 'succeeded', 'failed', 'reconciliation_required', 'not_configured'],
      default: 'in_progress',
      index: true,
    },
    crmCandidateIdReturned: { type: String, trim: true },
    httpStatus: { type: Number },
    errorSummary: { type: String, trim: true, maxlength: 1000 },
    reconciledByUserId: { type: Schema.Types.ObjectId, ref: 'User' },
    reconciledAt: { type: Date },
    reconciliationNotes: { type: String, trim: true, maxlength: 1500 },
  },
  { timestamps: true, collection: 'crmsubmissions' }
);

export const CandidateIdentityModel: Model<ICandidateIdentity> =
  (mongoose.models.CandidateIdentity as Model<ICandidateIdentity>) ||
  mongoose.model<ICandidateIdentity>('CandidateIdentity', candidateIdentitySchema);

export const CandidateVerificationModel: Model<ICandidateVerification> =
  (mongoose.models.CandidateVerification as Model<ICandidateVerification>) ||
  mongoose.model<ICandidateVerification>('CandidateVerification', candidateVerificationSchema);

export const ResumeRecordModel: Model<IResumeRecord> =
  (mongoose.models.ResumeRecord as Model<IResumeRecord>) ||
  mongoose.model<IResumeRecord>('ResumeRecord', resumeRecordSchema);

export const CandidateApplicationModel: Model<ICandidateApplication> =
  (mongoose.models.CandidateApplication as Model<ICandidateApplication>) ||
  mongoose.model<ICandidateApplication>('CandidateApplication', candidateApplicationSchema);

export const CrmSubmissionModel: Model<ICrmSubmission> =
  (mongoose.models.CrmSubmission as Model<ICrmSubmission>) ||
  mongoose.model<ICrmSubmission>('CrmSubmission', crmSubmissionSchema);
