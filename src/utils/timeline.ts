import {
  DailyStatusRecord,
  DayTimelineEntry,
  ParticipantKey,
  StudySession,
} from '../types/duo';
import { getLocalDateString, shiftDateString } from './time';

/**
 * Generates a continuous, deduplicated array of calendar dates from startDate through endDate (inclusive).
 */
export function generateDateRange(startDate: string, endDate: string): string[] {
  if (!startDate || !endDate || startDate > endDate) return [endDate || getLocalDateString()];
  const dates: string[] = [];
  let cursor = startDate;
  // Safety guard against accidental multi-decade ranges
  let safety = 0;
  while (cursor <= endDate && safety < 3660) {
    dates.push(cursor);
    cursor = shiftDateString(cursor, 1);
    safety += 1;
  }
  return dates;
}

/**
 * Computes the effective tracking start date: earliest of configured startDate or earliest session/status date.
 */
export function resolveTrackingStartDate(
  configuredStart: string,
  sessions: StudySession[],
  statuses: DailyStatusRecord[],
  today: string = getLocalDateString()
): string {
  let earliest = configuredStart && configuredStart <= today ? configuredStart : today;
  for (const s of sessions) {
    if (s.sessionDate < earliest) earliest = s.sessionDate;
  }
  for (const st of statuses) {
    if (st.statusDate < earliest) earliest = st.statusDate;
  }
  return earliest;
}

/**
 * Builds an automatic date-wise timeline for one participant.
 * - Activity Recorded: >= 1 session exists
 * - No Study: explicit daily_status 'no_study' exists (and no sessions)
 * - No Entry: neither exists (blank, NOT counted as active study or rest day)
 */
export function buildParticipantTimeline(
  participantKey: ParticipantKey,
  sessions: StudySession[],
  statuses: DailyStatusRecord[],
  startDate: string,
  endDate: string = getLocalDateString(),
  sortOrder: 'desc' | 'asc' = 'desc'
): DayTimelineEntry[] {
  const userSessions = sessions.filter((s) => s.participantKey === participantKey);
  const userStatuses = statuses.filter((st) => st.participantKey === participantKey);

  const sessionsByDate = new Map<string, StudySession[]>();
  for (const session of userSessions) {
    const list = sessionsByDate.get(session.sessionDate) ?? [];
    list.push(session);
    sessionsByDate.set(session.sessionDate, list);
  }

  const statusByDate = new Map<string, DailyStatusRecord>();
  for (const st of userStatuses) {
    statusByDate.set(st.statusDate, st);
  }

  const allDates = generateDateRange(startDate, endDate);
  if (sortOrder === 'desc') {
    allDates.reverse();
  }

  return allDates.map((date) => {
    const daySessions = (sessionsByDate.get(date) ?? []).slice().sort((a, b) =>
      a.startTime.localeCompare(b.startTime)
    );
    const totalMinutes = daySessions.reduce((acc, s) => acc + s.durationMinutes, 0);
    const questionsSolvedTotal = daySessions.reduce(
      (acc, s) => acc + (s.questionsSolved ?? 0),
      0
    );
    const problemsSolvedTotal = daySessions.reduce(
      (acc, s) => acc + (s.problemsSolved ?? 0),
      0
    );

    if (daySessions.length > 0) {
      return {
        date,
        state: 'activity_recorded',
        sessions: daySessions,
        totalMinutes,
        questionsSolvedTotal,
        problemsSolvedTotal,
        noStudyNote: null,
      };
    }

    const explicitNoStudy = statusByDate.get(date);
    if (explicitNoStudy) {
      return {
        date,
        state: 'no_study',
        sessions: [],
        totalMinutes: 0,
        questionsSolvedTotal: 0,
        problemsSolvedTotal: 0,
        noStudyNote: explicitNoStudy.note || 'Marked as No Study',
      };
    }

    return {
      date,
      state: 'no_entry',
      sessions: [],
      totalMinutes: 0,
      questionsSolvedTotal: 0,
      problemsSolvedTotal: 0,
      noStudyNote: null,
    };
  });
}

/**
 * Computes current streak and longest streak strictly from 'activity_recorded' days.
 * 'no_entry' and 'no_study' both break consecutive study streaks; missing days never count as active.
 */
export function computeStreaks(timelineAsc: DayTimelineEntry[], today: string = getLocalDateString()): {
  currentStreak: number;
  longestStreak: number;
  activeDays: number;
  noStudyDays: number;
  noEntryDays: number;
} {
  let activeDays = 0;
  let noStudyDays = 0;
  let noEntryDays = 0;
  let longestStreak = 0;
  let running = 0;

  const activeSet = new Set<string>();
  for (const day of timelineAsc) {
    if (day.state === 'activity_recorded') {
      activeDays += 1;
      activeSet.add(day.date);
      running += 1;
      if (running > longestStreak) longestStreak = running;
    } else {
      running = 0;
      if (day.state === 'no_study') noStudyDays += 1;
      else noEntryDays += 1;
    }
  }

  // Current streak: count backwards from today (or yesterday if today has no entry yet)
  let currentStreak = 0;
  let cursor = activeSet.has(today) ? today : shiftDateString(today, -1);
  while (activeSet.has(cursor)) {
    currentStreak += 1;
    cursor = shiftDateString(cursor, -1);
  }

  return {
    currentStreak,
    longestStreak,
    activeDays,
    noStudyDays,
    noEntryDays,
  };
}
