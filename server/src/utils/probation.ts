/**
 * Calendar-day UTC date helpers to prevent timezone-related date shifts.
 *
 * Policy: Expected completion date = startDate (UTC midnight) + durationDays calendar days.
 * Examples (joining 2027-01-01):
 *   +60 days  -> 2027-03-02
 *   +90 days  -> 2027-04-01
 *   +120 days -> 2027-05-01
 */

export function parseUtcDateOnly(dateInput: string | Date): Date {
  if (dateInput instanceof Date) {
    return new Date(Date.UTC(dateInput.getUTCFullYear(), dateInput.getUTCMonth(), dateInput.getUTCDate()));
  }
  const match = String(dateInput).trim().match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (match) {
    const [, y, m, d] = match;
    return new Date(Date.UTC(Number(y), Number(m) - 1, Number(d)));
  }
  const parsed = new Date(dateInput);
  if (Number.isNaN(parsed.getTime())) {
    throw new Error('Invalid date provided.');
  }
  return new Date(Date.UTC(parsed.getUTCFullYear(), parsed.getUTCMonth(), parsed.getUTCDate()));
}

export function addCalendarDaysUtc(startDate: Date | string, durationDays: number): Date {
  if (!Number.isInteger(durationDays) || durationDays < 1 || durationDays > 730) {
    throw new Error('Probation duration must be an integer between 1 and 730 calendar days.');
  }
  const startUtc = parseUtcDateOnly(startDate);
  const result = new Date(startUtc.getTime());
  result.setUTCDate(result.getUTCDate() + durationDays);
  return result;
}

export function formatUtcDateIso(date: Date): string {
  return parseUtcDateOnly(date).toISOString().slice(0, 10);
}

export type ProbationReminderKind = '7_days_before' | 'due_today' | 'overdue_pending_confirmation';

/**
 * Classifies whether an unconfirmed active/extended probation record qualifies for an HR reminder.
 * NOTE: Reminders are strictly informational and NEVER change probation status.
 */
export function evaluateProbationReminder(
  expectedCompletionDate: Date,
  probationStatus: string,
  todayInput: Date = new Date()
): ProbationReminderKind | null {
  if (probationStatus !== 'Probation Active' && probationStatus !== 'Probation Extended') {
    return null;
  }
  const today = parseUtcDateOnly(todayInput).getTime();
  const expected = parseUtcDateOnly(expectedCompletionDate).getTime();
  const diffDays = Math.round((expected - today) / (1000 * 60 * 60 * 24));

  if (diffDays === 7) return '7_days_before';
  if (diffDays === 0) return 'due_today';
  if (diffDays < 0) return 'overdue_pending_confirmation';
  return null;
}

export function buildProbationReminderDedupeKey(
  probationId: string,
  kind: ProbationReminderKind,
  expectedCompletionDate: Date
): string {
  return `probation-reminder:${probationId}:${kind}:${formatUtcDateIso(expectedCompletionDate)}`;
}
