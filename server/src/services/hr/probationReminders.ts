import {
  NotificationModel,
  ProbationRecordModel,
  UserModel,
} from '../../models/index.ts';
import { USER_ROLES } from '../../models/roles.ts';
import {
  buildProbationReminderDedupeKey,
  evaluateProbationReminder,
  formatUtcDateIso,
} from '../../utils/probation.ts';

/**
 * Generates idempotent in-app HR reminders for approaching, due-today, and overdue
 * unconfirmed probation records.
 *
 * CRITICAL:
 * - Only notifies HR Admin & Super Admin users.
 * - NEVER changes probation status or confirms completion automatically.
 * - Unique `dedupeKey` index ensures repeated runs never create duplicate notifications.
 */
export async function generateProbationReminders(today: Date = new Date()): Promise<{
  scanned: number;
  created: number;
  skippedDuplicates: number;
}> {
  const records = await ProbationRecordModel.find({
    probationStatus: { $in: ['Probation Active', 'Probation Extended'] },
  })
    .populate('candidateIdentityId', 'fullName')
    .populate('employmentRecordId', 'employerName jobTitle')
    .lean();

  const hrUsers = await UserModel.find({
    roles: { $in: [USER_ROLES.HR_ADMIN, USER_ROLES.SUPER_ADMIN] },
    accountStatus: 'active',
  })
    .select('_id')
    .lean();

  let created = 0;
  let skippedDuplicates = 0;

  for (const rec of records) {
    const kind = evaluateProbationReminder(rec.expectedCompletionDate, rec.probationStatus, today);
    if (!kind) continue;

    const candidateName =
      (rec.candidateIdentityId as { fullName?: string } | null)?.fullName || 'Candidate';
    const emp = rec.employmentRecordId as { employerName?: string; jobTitle?: string } | null;
    const expectedIso = formatUtcDateIso(rec.expectedCompletionDate);

    const titleMap = {
      '7_days_before': `Probation ending in 7 days: ${candidateName}`,
      due_today: `Probation review due today: ${candidateName}`,
      overdue_pending_confirmation: `Probation awaiting manual HR confirmation: ${candidateName}`,
    } as const;

    const message = `${candidateName} (${emp?.jobTitle || 'Role'} at ${emp?.employerName || 'Employer'}) has expected completion date ${expectedIso}. Manual HR confirmation is required — status will NOT change automatically.`;

    const baseKey = buildProbationReminderDedupeKey(
      rec._id.toString(),
      kind,
      rec.expectedCompletionDate
    );

    const recipients = hrUsers.length > 0 ? hrUsers : [null];
    for (const recipient of recipients) {
      const dedupeKey = recipient ? `${baseKey}:${recipient._id.toString()}` : `${baseKey}:hr`;
      try {
        await NotificationModel.create({
          recipientUserId: recipient ? recipient._id : undefined,
          dedupeKey,
          channel: 'in_app',
          eventType: `PROBATION_REMINDER_${kind.toUpperCase()}`,
          title: titleMap[kind],
          message,
          status: 'pending',
        });
        created += 1;
      } catch (err: unknown) {
        if ((err as { code?: number })?.code === 11000) {
          skippedDuplicates += 1;
        } else {
          throw err;
        }
      }
    }
  }

  return { scanned: records.length, created, skippedDuplicates };
}
