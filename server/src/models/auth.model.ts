import mongoose, { Schema, type Model, type Types } from 'mongoose';

/**
 * Collection: authsessions
 * Stores SHA-256 hashes of issued refresh tokens (never raw tokens).
 * Automatic TTL cleanup after `expiresAt`.
 */
export interface IAuthSession {
  userId: Types.ObjectId;
  refreshTokenHash: string;
  userAgent?: string;
  ipAddress?: string;
  expiresAt: Date;
  revokedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const authSessionSchema = new Schema<IAuthSession>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    refreshTokenHash: { type: String, required: true, unique: true, index: true },
    userAgent: { type: String, trim: true, maxlength: 400 },
    ipAddress: { type: String, trim: true, maxlength: 100 },
    expiresAt: { type: Date, required: true },
    revokedAt: { type: Date },
  },
  { timestamps: true, collection: 'authsessions' }
);

authSessionSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

/**
 * Collection: emailverificationtokens
 * Single-use, expiring verification tokens stored only as SHA-256 hashes.
 */
export interface IEmailVerificationToken {
  userId: Types.ObjectId;
  targetEmail: string;
  tokenHash: string;
  expiresAt: Date;
  usedAt?: Date;
  createdAt: Date;
}

const emailVerificationTokenSchema = new Schema<IEmailVerificationToken>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    targetEmail: { type: String, required: true, lowercase: true, trim: true },
    tokenHash: { type: String, required: true, unique: true, index: true },
    expiresAt: { type: Date, required: true },
    usedAt: { type: Date },
  },
  { timestamps: { createdAt: true, updatedAt: false }, collection: 'emailverificationtokens' }
);

emailVerificationTokenSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

/**
 * Collection: passwordresettokens
 * Single-use, expiring reset tokens stored only as SHA-256 hashes.
 */
export interface IPasswordResetToken {
  userId: Types.ObjectId;
  tokenHash: string;
  expiresAt: Date;
  usedAt?: Date;
  createdAt: Date;
}

const passwordResetTokenSchema = new Schema<IPasswordResetToken>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    tokenHash: { type: String, required: true, unique: true, index: true },
    expiresAt: { type: Date, required: true },
    usedAt: { type: Date },
  },
  { timestamps: { createdAt: true, updatedAt: false }, collection: 'passwordresettokens' }
);

passwordResetTokenSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

/**
 * Collection: mobileotprecords
 * OTP verification records stored strictly as SHA-256 hashes (never plain OTP values).
 */
export interface IMobileOtpRecord {
  userId: Types.ObjectId;
  normalizedMobile: string;
  otpHash: string;
  attempts: number;
  maxAttempts: number;
  resendAvailableAt: Date;
  expiresAt: Date;
  consumedAt?: Date;
  createdAt: Date;
}

const mobileOtpRecordSchema = new Schema<IMobileOtpRecord>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    normalizedMobile: { type: String, required: true, trim: true, index: true },
    otpHash: { type: String, required: true },
    attempts: { type: Number, default: 0, min: 0 },
    maxAttempts: { type: Number, default: 5, min: 1 },
    resendAvailableAt: { type: Date, required: true },
    expiresAt: { type: Date, required: true },
    consumedAt: { type: Date },
  },
  { timestamps: { createdAt: true, updatedAt: false }, collection: 'mobileotprecords' }
);

mobileOtpRecordSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export const AuthSessionModel: Model<IAuthSession> =
  (mongoose.models.AuthSession as Model<IAuthSession>) ||
  mongoose.model<IAuthSession>('AuthSession', authSessionSchema);

export const EmailVerificationTokenModel: Model<IEmailVerificationToken> =
  (mongoose.models.EmailVerificationToken as Model<IEmailVerificationToken>) ||
  mongoose.model<IEmailVerificationToken>('EmailVerificationToken', emailVerificationTokenSchema);

export const PasswordResetTokenModel: Model<IPasswordResetToken> =
  (mongoose.models.PasswordResetToken as Model<IPasswordResetToken>) ||
  mongoose.model<IPasswordResetToken>('PasswordResetToken', passwordResetTokenSchema);

export const MobileOtpRecordModel: Model<IMobileOtpRecord> =
  (mongoose.models.MobileOtpRecord as Model<IMobileOtpRecord>) ||
  mongoose.model<IMobileOtpRecord>('MobileOtpRecord', mobileOtpRecordSchema);
