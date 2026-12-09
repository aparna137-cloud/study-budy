import { beforeEach, describe, expect, it } from 'vitest';
import {
  clearRuntimeSupabaseConfig,
  isValidSupabaseConfig,
  loadRuntimeSupabaseConfig,
  saveRuntimeSupabaseConfig,
} from '../lib/supabase';
import { computeLocalSharedGoalsForUser } from '../services/localStore';
import { createEmptyDatabase } from '../services/sampleData';
import { DailyStatusRecord, Goal, StudySession } from '../types/duo';
import { computeParticipantAnalytics, getPresetDateBounds } from '../utils/analytics';
import { buildCsv } from '../utils/csv';
import {
  calculateDurationMinutes,
  findOverlappingSessions,
  formatDailyComparisonMessage,
  formatDuration,
} from '../utils/time';
import { buildParticipantTimeline, computeStreaks, generateDateRange } from '../utils/timeline';

describe('Time & Overlap Calculations', () => {
  it('calculates task duration accurately from start and end time', () => {
    expect(calculateDurationMinutes('09:00', '11:00')).toBe(120);
    expect(calculateDurationMinutes('14:00', '15:30')).toBe(90);
    expect(calculateDurationMinutes('16:00', '14:00')).toBeLessThan(0);
    expect(formatDuration(120)).toBe('2 hours');
    expect(formatDuration(90)).toBe('1 hr 30 min');
  });

  it('detects overlapping time slots on the same date only', () => {
    const existing: StudySession[] = [
      {
        id: 's1',
        userId: 'u1',
        participantKey: 'aparna',
        sessionDate: '2026-12-07',
        subject: 'Networking',
        topic: 'Subnetting',
        taskDescription: '',
        startTime: '09:00',
        endTime: '11:00',
        durationMinutes: 120,
        additionalInfo: '',
        questionsAttempted: null,
        questionsSolved: null,
        problemsSolved: null,
        category: 'Theory',
        linkedGoalId: null,
        createdAt: '',
        updatedAt: '',
      },
    ];

    expect(findOverlappingSessions(existing, '2026-12-07', '10:30', '12:00')).toHaveLength(1);
    expect(findOverlappingSessions(existing, '2026-12-07', '11:00', '13:00')).toHaveLength(0);
    expect(findOverlappingSessions(existing, '2026-12-06', '10:00', '12:00')).toHaveLength(0);
    expect(findOverlappingSessions(existing, '2026-12-07', '10:00', '11:00', 's1')).toHaveLength(0);
  });

  it('produces friendly comparison messages', () => {
    expect(formatDailyComparisonMessage(120, 180)).toBe('Shreya studied 1 hour more.');
    expect(formatDailyComparisonMessage(150, 120)).toBe('Aparna studied 30 min more.');
    expect(formatDailyComparisonMessage(120, 120)).toBe('Both studied equally.');
  });
});

describe('Automatic Date-Wise Timeline & Streaks', () => {
  it('generates continuous non-duplicate dates and distinguishes No Entry vs No Study vs Activity Recorded', () => {
    const range = generateDateRange('2026-12-01', '2026-12-06');
    expect(range).toEqual([
      '2026-12-01',
      '2026-12-02',
      '2026-12-03',
      '2026-12-04',
      '2026-12-05',
      '2026-12-06',
    ]);

    const sessions: StudySession[] = [
      {
        id: '1',
        userId: 'u-s',
        participantKey: 'shreya',
        sessionDate: '2026-12-01',
        subject: 'SQL',
        topic: 'Joins',
        taskDescription: '',
        startTime: '10:00',
        endTime: '12:00',
        durationMinutes: 120,
        additionalInfo: '',
        questionsAttempted: null,
        questionsSolved: null,
        problemsSolved: null,
        category: 'Theory',
        linkedGoalId: null,
        createdAt: '',
        updatedAt: '',
      },
      {
        id: '2',
        userId: 'u-s',
        participantKey: 'shreya',
        sessionDate: '2026-12-06',
        subject: 'Python',
        topic: 'Functions',
        taskDescription: '',
        startTime: '14:00',
        endTime: '15:00',
        durationMinutes: 60,
        additionalInfo: '',
        questionsAttempted: null,
        questionsSolved: null,
        problemsSolved: null,
        category: 'Coding/Practical',
        linkedGoalId: null,
        createdAt: '',
        updatedAt: '',
      },
    ];

    const statuses: DailyStatusRecord[] = [
      {
        id: 'st-1',
        userId: 'u-s',
        participantKey: 'shreya',
        statusDate: '2026-12-03',
        status: 'no_study',
        note: 'Rest day',
        createdAt: '',
      },
    ];

    const timeline = buildParticipantTimeline(
      'shreya',
      sessions,
      statuses,
      '2026-12-01',
      '2026-12-06',
      'asc'
    );

    expect(timeline).toHaveLength(6);
    expect(timeline[0].state).toBe('activity_recorded');
    expect(timeline[1].state).toBe('no_entry');
    expect(timeline[2].state).toBe('no_study');
    expect(timeline[3].state).toBe('no_entry');
    expect(timeline[4].state).toBe('no_entry');
    expect(timeline[5].state).toBe('activity_recorded');

    const streaks = computeStreaks(timeline, '2026-12-06');
    expect(streaks.activeDays).toBe(2);
    expect(streaks.noStudyDays).toBe(1);
    expect(streaks.noEntryDays).toBe(3);
    expect(streaks.currentStreak).toBe(1);
    expect(streaks.longestStreak).toBe(1);
  });
});

describe('Privacy & Selective Goal Sharing Projection', () => {
  it('hides private goals and strips personal notes unless explicitly shared', () => {
    const db = createEmptyDatabase();
    const privateGoal: Goal = {
      id: 'g-priv',
      userId: 'local-shreya',
      participantKey: 'shreya',
      title: 'Private Excel',
      description: 'Keep secret',
      category: 'Excel',
      startDate: '2026-12-01',
      targetDate: '2026-12-30',
      targetValue: 50,
      unit: 'sheets',
      currentProgress: 10,
      status: 'in_progress',
      personalNotes: 'Top secret personal notes',
      createdAt: '',
      updatedAt: '',
    };
    const sharedGoal: Goal = {
      id: 'g-shared',
      userId: 'local-shreya',
      participantKey: 'shreya',
      title: 'SQL 150 Questions',
      description: 'Practice SQL',
      category: 'SQL',
      startDate: '2026-12-01',
      targetDate: '2026-12-30',
      targetValue: 150,
      unit: 'questions',
      currentProgress: 60,
      status: 'in_progress',
      personalNotes: 'Should stay hidden',
      createdAt: '',
      updatedAt: '',
    };

    db.goals = [privateGoal, sharedGoal];
    db.goalShares = [
      {
        id: 'sh-1',
        goalId: 'g-shared',
        ownerId: 'local-shreya',
        ownerParticipantKey: 'shreya',
        sharedWithUserId: 'local-aparna',
        sharedWithParticipantKey: 'aparna',
        shareTitle: true,
        shareTarget: true,
        shareProgress: true,
        sharePercentage: true,
        shareUpdates: true,
        shareNotes: false,
        createdAt: '',
        updatedAt: '',
      },
    ];

    const visibleToAparna = computeLocalSharedGoalsForUser(db, 'aparna');
    expect(visibleToAparna).toHaveLength(1);
    expect(visibleToAparna[0].goalId).toBe('g-shared');
    expect(visibleToAparna[0].currentProgress).toBe(60);
    expect(visibleToAparna[0].completionPercentage).toBe(40);
    expect(visibleToAparna[0].personalNotes).toBeNull();
  });
});

describe('Analytics & CSV Export', () => {
  it('computes accurate totals and empty states without fabricating data', () => {
    const bounds = getPresetDateBounds('today', '2026-12-01', undefined, undefined, '2026-12-07');
    const empty = computeParticipantAnalytics('aparna', [], [], [], bounds, '2026-12-07');
    expect(empty.totalMinutes).toBe(0);
    expect(empty.bestDay).toBeNull();
    expect(empty.mostProductiveSubject).toBeNull();
    expect(empty.averageGoalCompletionPct).toBeNull();

    const csv = buildCsv(['Col A', 'Col B'], [['SQL, Joins', '12']]);
    expect(csv).toBe('Col A,Col B\n"SQL, Joins",12');
  });
});

describe('Runtime Supabase Config Validation', () => {
  beforeEach(() => {
    clearRuntimeSupabaseConfig();
  });

  it('rejects placeholder or malformed credentials and accepts valid URL + anon key', () => {
    expect(
      isValidSupabaseConfig('https://your-project-id.supabase.co', 'your-anon-public-key')
    ).toBe(false);
    expect(isValidSupabaseConfig('not-a-url', 'eyJabc123')).toBe(false);
    expect(isValidSupabaseConfig('https://abcxyz.supabase.co', 'eyJabc123')).toBe(true);
  });

  it('persists and clears runtime Supabase credentials in localStorage', () => {
    expect(loadRuntimeSupabaseConfig()).toBeNull();
    saveRuntimeSupabaseConfig('https://abcxyz.supabase.co/', 'eyJabc123');
    expect(loadRuntimeSupabaseConfig()).toEqual({
      url: 'https://abcxyz.supabase.co',
      anonKey: 'eyJabc123',
    });
    clearRuntimeSupabaseConfig();
    expect(loadRuntimeSupabaseConfig()).toBeNull();
  });
});
