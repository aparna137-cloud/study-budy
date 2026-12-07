import { DayTimelineEntry, Goal, ParticipantKey, StudySession } from '../types/duo';
import { getLocalDateString, shiftDateString } from './time';
import { buildParticipantTimeline, computeStreaks } from './timeline';
import { DailyStatusRecord } from '../types/duo';

export type DateRangePreset =
  | 'today'
  | 'this_week'
  | 'this_month'
  | 'last_month'
  | 'all_time'
  | 'custom';

export interface DateBounds {
  startDate: string;
  endDate: string;
}

export function getPresetDateBounds(
  preset: DateRangePreset,
  trackingStartDate: string,
  customStart?: string,
  customEnd?: string,
  today: string = getLocalDateString()
): DateBounds {
  const [y, m] = today.split('-').map(Number);

  switch (preset) {
    case 'today':
      return { startDate: today, endDate: today };
    case 'this_week': {
      // Monday-start week
      const dt = new Date(y, m - 1, Number(today.split('-')[2]));
      const dayOfWeek = dt.getDay(); // 0=Sun..6=Sat
      const diffToMonday = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
      const monday = shiftDateString(today, diffToMonday);
      return { startDate: monday, endDate: today };
    }
    case 'this_month': {
      const firstOfMonth = `${y}-${String(m).padStart(2, '0')}-01`;
      return { startDate: firstOfMonth, endDate: today };
    }
    case 'last_month': {
      const prevMonthDate = new Date(y, m - 2, 1);
      const py = prevMonthDate.getFullYear();
      const pm = prevMonthDate.getMonth() + 1;
      const lastDay = new Date(py, pm, 0).getDate();
      return {
        startDate: `${py}-${String(pm).padStart(2, '0')}-01`,
        endDate: `${py}-${String(pm).padStart(2, '0')}-${String(lastDay).padStart(2, '0')}`,
      };
    }
    case 'custom': {
      const start = customStart || trackingStartDate;
      const end = customEnd || today;
      return start <= end ? { startDate: start, endDate: end } : { startDate: end, endDate: start };
    }
    case 'all_time':
    default:
      return {
        startDate: trackingStartDate <= today ? trackingStartDate : today,
        endDate: today,
      };
  }
}

export function filterSessionsByBounds(
  sessions: StudySession[],
  participantKey: ParticipantKey,
  bounds: DateBounds
): StudySession[] {
  return sessions.filter(
    (s) =>
      s.participantKey === participantKey &&
      s.sessionDate >= bounds.startDate &&
      s.sessionDate <= bounds.endDate
  );
}

export function getIsoWeekKey(dateStr: string): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  const dayNum = dt.getUTCDay() || 7;
  dt.setUTCDate(dt.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(dt.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(((dt.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  return `${dt.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
}

export function computeParticipantAnalytics(
  participantKey: ParticipantKey,
  allSessions: StudySession[],
  allStatuses: DailyStatusRecord[],
  goals: Goal[],
  bounds: DateBounds,
  today: string = getLocalDateString()
) {
  const sessions = filterSessionsByBounds(allSessions, participantKey, bounds);
  const timelineAsc: DayTimelineEntry[] = buildParticipantTimeline(
    participantKey,
    allSessions,
    allStatuses,
    bounds.startDate,
    bounds.endDate,
    'asc'
  );
  const streaks = computeStreaks(timelineAsc, today);

  const totalMinutes = sessions.reduce((acc, s) => acc + s.durationMinutes, 0);
  const totalQuestionsSolved = sessions.reduce(
    (acc, s) => acc + (s.questionsSolved ?? 0) + (s.problemsSolved ?? 0),
    0
  );
  const totalQuestionsAttempted = sessions.reduce(
    (acc, s) => acc + (s.questionsAttempted ?? 0),
    0
  );

  // Daily series
  const dailySeries = timelineAsc.map((day) => ({
    date: day.date,
    label: day.date.slice(5),
    hours: Number((day.totalMinutes / 60).toFixed(2)),
    minutes: day.totalMinutes,
    questions: day.questionsSolvedTotal + day.problemsSolvedTotal,
    state: day.state,
  }));

  // Weekly series
  const weeklyMap = new Map<string, { minutes: number; questions: number }>();
  for (const s of sessions) {
    const wk = getIsoWeekKey(s.sessionDate);
    const entry = weeklyMap.get(wk) ?? { minutes: 0, questions: 0 };
    entry.minutes += s.durationMinutes;
    entry.questions += (s.questionsSolved ?? 0) + (s.problemsSolved ?? 0);
    weeklyMap.set(wk, entry);
  }
  const weeklySeries = Array.from(weeklyMap.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([week, val]) => ({
      week,
      hours: Number((val.minutes / 60).toFixed(2)),
      minutes: val.minutes,
      questions: val.questions,
    }));

  // Monthly series
  const monthlyMap = new Map<string, { minutes: number; questions: number }>();
  for (const s of sessions) {
    const mk = s.sessionDate.slice(0, 7);
    const entry = monthlyMap.get(mk) ?? { minutes: 0, questions: 0 };
    entry.minutes += s.durationMinutes;
    entry.questions += (s.questionsSolved ?? 0) + (s.problemsSolved ?? 0);
    monthlyMap.set(mk, entry);
  }
  const monthlySeries = Array.from(monthlyMap.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([month, val]) => ({
      month,
      hours: Number((val.minutes / 60).toFixed(2)),
      minutes: val.minutes,
      questions: val.questions,
    }));

  // Subject breakdown
  const subjectMap = new Map<string, { minutes: number; questions: number; count: number }>();
  for (const s of sessions) {
    const subj = s.subject.trim() || 'General';
    const entry = subjectMap.get(subj) ?? { minutes: 0, questions: 0, count: 0 };
    entry.minutes += s.durationMinutes;
    entry.questions += (s.questionsSolved ?? 0) + (s.problemsSolved ?? 0);
    entry.count += 1;
    subjectMap.set(subj, entry);
  }
  const subjectSeries = Array.from(subjectMap.entries())
    .map(([subject, val]) => ({
      subject,
      hours: Number((val.minutes / 60).toFixed(2)),
      minutes: val.minutes,
      questions: val.questions,
      sessions: val.count,
    }))
    .sort((a, b) => b.minutes - a.minutes);

  // Most productive day
  const bestDay = dailySeries
    .filter((d) => d.minutes > 0)
    .sort((a, b) => b.minutes - a.minutes)[0] ?? null;

  const mostProductiveSubject = subjectSeries[0] ?? null;

  const averageMinutesPerActiveDay =
    streaks.activeDays > 0 ? Math.round(totalMinutes / streaks.activeDays) : 0;

  // Goal breakdown
  const userGoals = goals.filter((g) => g.participantKey === participantKey);
  const goalBreakdown = [
    {
      name: 'Completed',
      key: 'completed',
      value: userGoals.filter((g) => g.status === 'completed').length,
    },
    {
      name: 'In Progress',
      key: 'in_progress',
      value: userGoals.filter((g) => g.status === 'in_progress').length,
    },
    {
      name: 'Not Started',
      key: 'not_started',
      value: userGoals.filter((g) => g.status === 'not_started').length,
    },
    {
      name: 'On Hold',
      key: 'on_hold',
      value: userGoals.filter((g) => g.status === 'on_hold').length,
    },
  ];

  // Weekly & monthly improvement (compare latest period vs previous period)
  const weeklyImprovementPct =
    weeklySeries.length >= 2 && weeklySeries[weeklySeries.length - 2].minutes > 0
      ? Math.round(
          ((weeklySeries[weeklySeries.length - 1].minutes -
            weeklySeries[weeklySeries.length - 2].minutes) /
            weeklySeries[weeklySeries.length - 2].minutes) *
            100
        )
      : null;

  const monthlyImprovementPct =
    monthlySeries.length >= 2 && monthlySeries[monthlySeries.length - 2].minutes > 0
      ? Math.round(
          ((monthlySeries[monthlySeries.length - 1].minutes -
            monthlySeries[monthlySeries.length - 2].minutes) /
            monthlySeries[monthlySeries.length - 2].minutes) *
            100
        )
      : null;

  const averageGoalCompletionPct =
    userGoals.length > 0
      ? Math.round(
          userGoals.reduce(
            (acc, g) => acc + Math.min(100, (g.currentProgress / g.targetValue) * 100),
            0
          ) / userGoals.length
        )
      : null;

  return {
    totalMinutes,
    totalQuestionsSolved,
    totalQuestionsAttempted,
    sessionCount: sessions.length,
    streaks,
    dailySeries,
    weeklySeries,
    monthlySeries,
    subjectSeries,
    bestDay,
    mostProductiveSubject,
    averageMinutesPerActiveDay,
    goalBreakdown,
    userGoals,
    weeklyImprovementPct,
    monthlyImprovementPct,
    averageGoalCompletionPct,
  };
}

/**
 * Estimates expected completion date for a goal when sufficient progress history exists (>= 2 updates or > 0 progress after start).
 */
export function estimateExpectedCompletionDate(
  goal: Goal,
  today: string = getLocalDateString()
): string | null {
  if (goal.status === 'completed' || goal.currentProgress >= goal.targetValue) {
    return today;
  }
  if (goal.currentProgress <= 0) return null;

  const [sy, sm, sd] = goal.startDate.split('-').map(Number);
  const [ty, tm, td] = today.split('-').map(Number);
  const startDt = new Date(sy, sm - 1, sd);
  const todayDt = new Date(ty, tm - 1, td);
  const elapsedDays = Math.max(1, Math.round((todayDt.getTime() - startDt.getTime()) / 86400000));

  const ratePerDay = goal.currentProgress / elapsedDays;
  if (ratePerDay <= 0) return null;

  const remaining = goal.targetValue - goal.currentProgress;
  const daysRemaining = Math.ceil(remaining / ratePerDay);
  if (daysRemaining > 3650) return null;

  return shiftDateString(today, daysRemaining);
}
