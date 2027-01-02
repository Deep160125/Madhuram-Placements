import mongoose, { Schema, type Model, type Types } from 'mongoose';
import {
  ALL_USER_CAPABILITIES,
  ALL_USER_ROLES,
  USER_CAPABILITIES,
  USER_ROLES,
  type UserCapability,
  type UserRole,
} from './roles.ts';

/**
 * Collection: users
 * Common account supporting both `candidate` and `referrer` capabilities on one login.
 * Referrers may register without uploading a CV and later enable/complete candidate details.
 */
export interface IUser {
  fullName: string;
  email: string;
  normalizedEmail: string;
  mobile: string;
  normalizedMobile: string;
  passwordHash: string;
  roles: UserRole[];
  capabilities: UserCapability[];
  isEmailVerified: boolean;
  isMobileVerified: boolean;
  pendingEmail?: string;
  pendingMobile?: string;
  accountStatus: 'active' | 'suspended' | 'disabled' | 'pending_verification';
  referralCode: string;
  termsAcceptedAt: Date;
  lastLoginAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const userSchema = new Schema<IUser>(
  {
    fullName: { type: String, required: true, trim: true, maxlength: 120 },
    email: { type: String, required: true, trim: true },
    normalizedEmail: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    mobile: { type: String, required: true, trim: true },
    normalizedMobile: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      index: true,
    },
    passwordHash: {
      type: String,
      required: true,
      select: false,
    },
    roles: {
      type: [{ type: String, enum: ALL_USER_ROLES }],
      default: [USER_ROLES.CANDIDATE, USER_ROLES.REFERRER],
      validate: {
        validator: (arr: UserRole[]) => Array.isArray(arr) && arr.length > 0,
        message: 'A user must have at least one role.',
      },
      index: true,
    },
    capabilities: {
      type: [{ type: String, enum: ALL_USER_CAPABILITIES }],
      default: [USER_CAPABILITIES.REFERRER],
      index: true,
    },
    isEmailVerified: { type: Boolean, default: false, index: true },
    isMobileVerified: { type: Boolean, default: false, index: true },
    pendingEmail: { type: String, lowercase: true, trim: true },
    pendingMobile: { type: String, trim: true },
    accountStatus: {
      type: String,
      enum: ['active', 'suspended', 'disabled', 'pending_verification'],
      default: 'active',
      index: true,
    },
    referralCode: {
      type: String,
      required: true,
      uppercase: true,
      trim: true,
      unique: true,
      index: true,
    },
    termsAcceptedAt: { type: Date, required: true },
    lastLoginAt: { type: Date },
  },
  { timestamps: true, collection: 'users' }
);

/**
 * Collection: userprofiles
 * Personal details separated from authentication credentials.
 */
export interface IUserProfile {
  userId: Types.ObjectId;
  profileImage?: string;
  address?: string;
  city?: string;
  state?: string;
  country?: string;
  currentLocation?: string;
  totalExperienceYears?: number;
  preferredIndustry?: string;
  bio?: string;
  linkedinUrl?: string;
  additionalProfileDetails?: Record<string, unknown>;
  createdAt: Date;
  updatedAt: Date;
}

const userProfileSchema = new Schema<IUserProfile>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
      index: true,
    },
    profileImage: { type: String, trim: true },
    address: { type: String, trim: true, maxlength: 300 },
    city: { type: String, trim: true, maxlength: 100 },
    state: { type: String, trim: true, maxlength: 100 },
    country: { type: String, trim: true, default: 'India', maxlength: 100 },
    currentLocation: { type: String, trim: true, maxlength: 150 },
    totalExperienceYears: { type: Number, min: 0, max: 60 },
    preferredIndustry: { type: String, trim: true, maxlength: 120 },
    bio: { type: String, trim: true, maxlength: 1000 },
    linkedinUrl: { type: String, trim: true, maxlength: 300 },
    additionalProfileDetails: { type: Schema.Types.Mixed },
  },
  { timestamps: true, collection: 'userprofiles' }
);

export const UserModel: Model<IUser> =
  (mongoose.models.User as Model<IUser>) || mongoose.model<IUser>('User', userSchema);
export const UserProfileModel: Model<IUserProfile> =
  (mongoose.models.UserProfile as Model<IUserProfile>) ||
  mongoose.model<IUserProfile>('UserProfile', userProfileSchema);
