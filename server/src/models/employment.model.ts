import mongoose, { Schema, type Model, type Types } from 'mongoose';

export const EMPLOYMENT_STATUSES = [
  'Joined',
  'Probation Active',
  'Probation Extended',
  'Probation Successfully Completed',
  'Probation Failed',
  'Resigned',
  'Employment On Hold',
] as const;

export type EmploymentStatus = (typeof EMPLOYMENT_STATUSES)[number];

export const PROBATION_STATUSES = [
  'Probation Active',
  'Probation Extended',
  'Successfully Completed',
  'Failed',
  'Resigned',
] as const;

export type ProbationStatus = (typeof PROBATION_STATUSES)[number];

export const PRESET_PROBATION_DURATIONS = [30, 45, 60, 90, 120, 180] as const;

/**
 * Collection: employmentrecords
 * HR-managed historical employment and joining records.
 * Previous employment records are preserved when a candidate joins another employer later.
 */
export interface IEmploymentRecord {
  candidateIdentityId: Types.ObjectId;
  userId?: Types.ObjectId;
  crmCandidateId?: string;
  crmReferenceVerified: boolean;
  employerName: string;
  jobTitle: string;
  department?: string;
  employmentType?: string;
  joiningDate: Date;
  resignationDate?: Date;
  employmentStatus: EmploymentStatus;
  createdByUserId: Types.ObjectId;
  internalRemarks?: string;
  createdAt: Date;
  updatedAt: Date;
}

const employmentRecordSchema = new Schema<IEmploymentRecord>(
  {
    candidateIdentityId: {
      type: Schema.Types.ObjectId,
      ref: 'CandidateIdentity',
      required: true,
      index: true,
    },
    userId: { type: Schema.Types.ObjectId, ref: 'User', index: true },
    crmCandidateId: { type: String, trim: true, index: true },
    crmReferenceVerified: { type: Boolean, default: false },
    employerName: { type: String, required: true, trim: true, maxlength: 180, index: true },
    jobTitle: { type: String, required: true, trim: true, maxlength: 180 },
    department: { type: String, trim: true, maxlength: 120 },
    employmentType: { type: String, trim: true, maxlength: 80 },
    joiningDate: { type: Date, required: true, index: true },
    resignationDate: { type: Date },
    employmentStatus: {
      type: String,
      enum: EMPLOYMENT_STATUSES,
      default: 'Joined',
      index: true,
    },
    createdByUserId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    internalRemarks: { type: String, trim: true, maxlength: 2000 },
  },
  { timestamps: true, collection: 'employmentrecords' }
);

employmentRecordSchema.index({ candidateIdentityId: 1, joiningDate: -1 });

export interface IProbationExtensionEntry {
  previousDurationDays: number;
  previousExpectedCompletionDate: Date;
  additionalDays: number;
  newDurationDays: number;
  newExpectedCompletionDate: Date;
  reason: string;
  internalRemarks?: string;
  extendedByUserId: Types.ObjectId;
  extendedAt: Date;
}

/**
 * Collection: probationrecords
 * Individual configurable probation record per employment record.
 * Expected completion date is purely informational — NEVER auto-completes probation.
 */
export interface IProbationRecord {
  employmentRecordId: Types.ObjectId;
  candidateIdentityId: Types.ObjectId;
  userId?: Types.ObjectId;
  probationDurationDays: number;
  probationStartDate: Date;
  expectedCompletionDate: Date;
  actualCompletionDate?: Date;
  probationStatus: ProbationStatus;
  isExtended: boolean;
  extensionHistory: IProbationExtensionEntry[];
  completionConfirmedBy?: Types.ObjectId;
  completionConfirmedAt?: Date;
  failureReason?: string;
  failedByUserId?: Types.ObjectId;
  failedAt?: Date;
  resignationDate?: Date;
  resignedByUserId?: Types.ObjectId;
  resignedAt?: Date;
  internalRemarks?: string;
  createdAt: Date;
  updatedAt: Date;
}

const extensionHistorySchema = new Schema<IProbationExtensionEntry>(
  {
    previousDurationDays: { type: Number, required: true, min: 1 },
    previousExpectedCompletionDate: { type: Date, required: true },
    additionalDays: { type: Number, required: true, min: 1 },
    newDurationDays: { type: Number, required: true, min: 1 },
    newExpectedCompletionDate: { type: Date, required: true },
    reason: { type: String, required: true, trim: true, maxlength: 1000 },
    internalRemarks: { type: String, trim: true, maxlength: 1000 },
    extendedByUserId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    extendedAt: { type: Date, default: () => new Date() },
  },
  { _id: false }
);

const probationRecordSchema = new Schema<IProbationRecord>(
  {
    employmentRecordId: {
      type: Schema.Types.ObjectId,
      ref: 'EmploymentRecord',
      required: true,
      unique: true,
      index: true,
    },
    candidateIdentityId: {
      type: Schema.Types.ObjectId,
      ref: 'CandidateIdentity',
      required: true,
      index: true,
    },
    userId: { type: Schema.Types.ObjectId, ref: 'User', index: true },
    probationDurationDays: { type: Number, required: true, min: 1, max: 730 },
    probationStartDate: { type: Date, required: true, index: true },
    expectedCompletionDate: { type: Date, required: true, index: true },
    actualCompletionDate: { type: Date },
    probationStatus: {
      type: String,
      enum: PROBATION_STATUSES,
      default: 'Probation Active',
      index: true,
    },
    isExtended: { type: Boolean, default: false, index: true },
    extensionHistory: { type: [extensionHistorySchema], default: [] },
    completionConfirmedBy: { type: Schema.Types.ObjectId, ref: 'User' },
    completionConfirmedAt: { type: Date },
    failureReason: { type: String, trim: true, maxlength: 1500 },
    failedByUserId: { type: Schema.Types.ObjectId, ref: 'User' },
    failedAt: { type: Date },
    resignationDate: { type: Date },
    resignedByUserId: { type: Schema.Types.ObjectId, ref: 'User' },
    resignedAt: { type: Date },
    internalRemarks: { type: String, trim: true, maxlength: 2000 },
  },
  { timestamps: true, collection: 'probationrecords' }
);

probationRecordSchema.index({ probationStatus: 1, expectedCompletionDate: 1 });

export const EmploymentRecordModel: Model<IEmploymentRecord> =
  (mongoose.models.EmploymentRecord as Model<IEmploymentRecord>) ||
  mongoose.model<IEmploymentRecord>('EmploymentRecord', employmentRecordSchema);

export const ProbationRecordModel: Model<IProbationRecord> =
  (mongoose.models.ProbationRecord as Model<IProbationRecord>) ||
  mongoose.model<IProbationRecord>('ProbationRecord', probationRecordSchema);
