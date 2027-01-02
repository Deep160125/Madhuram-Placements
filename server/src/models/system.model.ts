import mongoose, { Schema, type Model, type Types } from 'mongoose';

/**
 * Collection: adminauditlogs
 * Immutable audit record for sensitive admin, HR, CRM-linking, referral and reward actions.
 * Never store passwords, tokens, raw CV bytes, or secret credentials inside `metadata`.
 */
export interface IAdminAuditLog {
  actorUserId: Types.ObjectId;
  actorRoles: string[];
  action: string;
  targetCollection: string;
  targetDocumentId?: Types.ObjectId;
  summary: string;
  metadata?: Record<string, unknown>;
  createdAt: Date;
}

const adminAuditLogSchema = new Schema<IAdminAuditLog>(
  {
    actorUserId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    actorRoles: { type: [String], required: true },
    action: { type: String, required: true, trim: true, index: true },
    targetCollection: { type: String, required: true, trim: true, index: true },
    targetDocumentId: { type: Schema.Types.ObjectId, index: true },
    summary: { type: String, required: true, trim: true },
    metadata: { type: Schema.Types.Mixed },
  },
  { timestamps: { createdAt: true, updatedAt: false }, collection: 'adminauditlogs' }
);

adminAuditLogSchema.index({ createdAt: -1 });

/**
 * Collection: notifications
 * Internal in-app / outbound notification queue records.
 */
export interface INotification {
  recipientUserId?: Types.ObjectId;
  dedupeKey?: string;
  channel: 'in_app' | 'email' | 'whatsapp';
  eventType: string;
  title: string;
  message: string;
  status: 'pending' | 'sent' | 'failed' | 'read';
  readAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const notificationSchema = new Schema<INotification>(
  {
    recipientUserId: { type: Schema.Types.ObjectId, ref: 'User', index: true },
    // Prevents repeated duplicate reminder notifications for the same event
    dedupeKey: { type: String, trim: true, sparse: true, unique: true },
    channel: {
      type: String,
      enum: ['in_app', 'email', 'whatsapp'],
      default: 'in_app',
      index: true,
    },
    eventType: { type: String, required: true, trim: true, index: true },
    title: { type: String, required: true, trim: true },
    message: { type: String, required: true, trim: true },
    status: {
      type: String,
      enum: ['pending', 'sent', 'failed', 'read'],
      default: 'pending',
      index: true,
    },
    readAt: { type: Date },
  },
  { timestamps: true, collection: 'notifications' }
);

export const AdminAuditLogModel: Model<IAdminAuditLog> =
  (mongoose.models.AdminAuditLog as Model<IAdminAuditLog>) ||
  mongoose.model<IAdminAuditLog>('AdminAuditLog', adminAuditLogSchema);

export const NotificationModel: Model<INotification> =
  (mongoose.models.Notification as Model<INotification>) ||
  mongoose.model<INotification>('Notification', notificationSchema);
