import { StudySession } from '../types/duo';

/** Returns local YYYY-MM-DD string for a Date object (defaults to now). */
export function getLocalDateString(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/** Shifts a YYYY-MM-DD date string by deltaDays in local calendar time. */
export function shiftDateString(dateStr: string, deltaDays: number): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + deltaDays);
  return getLocalDateString(dt);
}

/** Formats YYYY-MM-DD into e.g. "7 December 2026". */
export function formatDisplayDate(dateStr: string): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  if (!y || !m || !d) return dateStr;
  const dt = new Date(y, m - 1, d);
  return dt.toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

/** Formats YYYY-MM-DD into short form e.g. "7 Dec". */
export function formatShortDate(dateStr: string): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  if (!y || !m || !d) return dateStr;
  const dt = new Date(y, m - 1, d);
  return dt.toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
  });
}

/** Converts HH:mm (or HH:mm:ss) to minutes from midnight. */
export function timeToMinutes(timeStr: string): number {
  const parts = timeStr.split(':').map(Number);
  const hours = parts[0] ?? 0;
  const mins = parts[1] ?? 0;
  return hours * 60 + mins;
}

/** Normalizes HH:mm:ss -> HH:mm. */
export function normalizeTime(timeStr: string): string {
  const [h = '00', m = '00'] = timeStr.split(':');
  return `${h.padStart(2, '0')}:${m.padStart(2, '0')}`;
}

/** Calculates duration in minutes between startTime and endTime. Returns <= 0 if invalid. */
export function calculateDurationMinutes(startTime: string, endTime: string): number {
  const start = timeToMinutes(startTime);
  const end = timeToMinutes(endTime);
  return end - start;
}

/** Formats HH:mm -> "2:00 PM". */
export function formatTime12h(timeStr: string): string {
  const [hStr, mStr] = normalizeTime(timeStr).split(':');
  let h = Number(hStr);
  const m = mStr.padStart(2, '0');
  const period = h >= 12 ? 'PM' : 'AM';
  h = h % 12;
  if (h === 0) h = 12;
  return `${h}:${m} ${period}`;
}

/** Formats minutes into human-readable hours/minutes, e.g. "2 hours", "1 hr 30 min", "0 hours". */
export function formatDuration(totalMinutes: number): string {
  if (totalMinutes <= 0) return '0 hours';
  const hours = Math.floor(totalMinutes / 60);
  const mins = totalMinutes % 60;
  if (hours === 0) return `${mins} min`;
  if (mins === 0) return `${hours} ${hours === 1 ? 'hour' : 'hours'}`;
  return `${hours} ${hours === 1 ? 'hr' : 'hrs'} ${mins} min`;
}

/** Formats minutes as compact decimal hours, e.g. "2.5h". */
export function formatHoursCompact(totalMinutes: number): string {
  const hours = totalMinutes / 60;
  return Number.isInteger(hours) ? `${hours}h` : `${hours.toFixed(1)}h`;
}

/** Detects whether a candidate time slot overlaps with existing sessions on the same date. */
export function findOverlappingSessions(
  existingSessions: StudySession[],
  sessionDate: string,
  startTime: string,
  endTime: string,
  excludeSessionId?: string
): StudySession[] {
  const start = timeToMinutes(startTime);
  const end = timeToMinutes(endTime);
  if (end <= start) return [];

  return existingSessions.filter((s) => {
    if (s.id === excludeSessionId) return false;
    if (s.sessionDate !== sessionDate) return false;
    const sStart = timeToMinutes(s.startTime);
    const sEnd = timeToMinutes(s.endTime);
    return start < sEnd && end > sStart;
  });
}

/** Compares daily totals and returns a friendly comparison message. */
export function formatDailyComparisonMessage(
  aparnaMinutes: number,
  shreyaMinutes: number
): string {
  const diff = Math.abs(aparnaMinutes - shreyaMinutes);
  if (aparnaMinutes === 0 && shreyaMinutes === 0) {
    return 'No study sessions recorded yet for this date.';
  }
  if (diff === 0) {
    return 'Both studied equally.';
  }
  const leader = aparnaMinutes > shreyaMinutes ? 'Aparna' : 'Shreya';
  return `${leader} studied ${formatDuration(diff)} more.`;
}
