import {
  DailyStatusRecord,
  Goal,
  GoalProgressEntry,
  GoalShare,
  ParticipantKey,
  ParticipantProfile,
  SharedPreferences,
  StudySession,
} from '../types/duo';
import { getLocalDateString, shiftDateString } from '../utils/time';

export const DEFAULT_TRACKING_START =
  (import.meta.env.VITE_TRACKING_START_DATE as string | undefined) || '2026-12-01';

export const DEFAULT_PROFILES: Record<ParticipantKey, ParticipantProfile> = {
  aparna: {
    id: 'local-aparna',
    participantKey: 'aparna',
    displayName: 'APARNA / APPEY',
    nickname: 'APPEY',
    discipline: 'Cybersecurity Student',
    trackingStartDate: DEFAULT_TRACKING_START,
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Kolkata',
  },
  shreya: {
    id: 'local-shreya',
    participantKey: 'shreya',
    displayName: 'SHREYA',
    nickname: 'SHREYA',
    discipline: 'Data Science Student',
    trackingStartDate: DEFAULT_TRACKING_START,
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Kolkata',
  },
};

export interface LocalDuoDatabase {
  profiles: Record<ParticipantKey, ParticipantProfile>;
  sessions: StudySession[];
  dailyStatuses: DailyStatusRecord[];
  goals: Goal[];
  goalProgressHistory: GoalProgressEntry[];
  goalShares: GoalShare[];
  preferences: SharedPreferences;
}

export function createEmptyDatabase(): LocalDuoDatabase {
  const today = getLocalDateString();
  const defaultStart = DEFAULT_TRACKING_START <= today ? DEFAULT_TRACKING_START : today;
  return {
    profiles: structuredClone(DEFAULT_PROFILES),
    sessions: [],
    dailyStatuses: [],
    goals: [],
    goalProgressHistory: [],
    goalShares: [],
    preferences: {
      trackingStartDate: defaultStart,
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Kolkata',
      dailyTargetMinutes: 180,
    },
  };
}

/**
 * Generates isolated preview data ONLY when explicitly triggered by the user in Local Preview mode.
 * Kept strictly separate from production user records.
 */
export function createPreviewSampleDatabase(): LocalDuoDatabase {
  const today = getLocalDateString();
  const yesterday = shiftDateString(today, -1);
  const threeDaysAgo = shiftDateString(today, -3);
  const fiveDaysAgo = shiftDateString(today, -5);
  const sixDaysAgo = shiftDateString(today, -6);

  const nowIso = new Date().toISOString();

  const sessions: StudySession[] = [
    {
      id: 'preview-a-1',
      userId: 'local-aparna',
      participantKey: 'aparna',
      sessionDate: today,
      subject: 'Computer Networks',
      topic: 'TCP/IP & Subnetting',
      taskDescription: 'Subnetting practice and Wireshark packet inspection',
      startTime: '09:00',
      endTime: '11:00',
      durationMinutes: 120,
      additionalInfo: 'Revised Unit 3 & solved 12 subnetting problems',
      questionsAttempted: 15,
      questionsSolved: 12,
      problemsSolved: 12,
      category: 'Problem Solving',
      linkedGoalId: 'preview-goal-a2',
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'preview-a-2',
      userId: 'local-aparna',
      participantKey: 'aparna',
      sessionDate: today,
      subject: 'Network Security',
      topic: 'TLS 1.3 Handshake',
      taskDescription: 'Analyzed certificate chain validation and forward secrecy',
      startTime: '14:00',
      endTime: '15:30',
      durationMinutes: 90,
      additionalInfo: 'Completed one practical lab',
      questionsAttempted: null,
      questionsSolved: null,
      problemsSolved: null,
      category: 'Coding/Practical',
      linkedGoalId: 'preview-goal-a1',
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'preview-s-1',
      userId: 'local-shreya',
      participantKey: 'shreya',
      sessionDate: today,
      subject: 'SQL',
      topic: 'SQL Joins & Window Functions',
      taskDescription: 'Practiced complex multi-table joins and RANK() partitions',
      startTime: '10:00',
      endTime: '12:00',
      durationMinutes: 120,
      additionalInfo: '12 questions solved',
      questionsAttempted: 15,
      questionsSolved: 12,
      problemsSolved: 12,
      category: 'Problem Solving',
      linkedGoalId: 'preview-goal-s1',
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'preview-s-2',
      userId: 'local-shreya',
      participantKey: 'shreya',
      sessionDate: today,
      subject: 'Machine Learning',
      topic: 'Linear & Ridge Regression',
      taskDescription: 'Implemented gradient descent regularization in Python',
      startTime: '14:00',
      endTime: '15:30',
      durationMinutes: 90,
      additionalInfo: 'Watched two lectures & coded notebook',
      questionsAttempted: null,
      questionsSolved: null,
      problemsSolved: null,
      category: 'Theory',
      linkedGoalId: null,
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'preview-a-y1',
      userId: 'local-aparna',
      participantKey: 'aparna',
      sessionDate: yesterday,
      subject: 'Cryptography',
      topic: 'RSA & Modular Arithmetic',
      taskDescription: 'Key generation proofs and padding oracle review',
      startTime: '16:00',
      endTime: '18:00',
      durationMinutes: 120,
      additionalInfo: '10 problems solved',
      questionsAttempted: 10,
      questionsSolved: 10,
      problemsSolved: 10,
      category: 'Problem Solving',
      linkedGoalId: null,
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'preview-s-y1',
      userId: 'local-shreya',
      participantKey: 'shreya',
      sessionDate: yesterday,
      subject: 'Python',
      topic: 'Python Functions & Decorators',
      taskDescription: 'Refactored data pipeline helpers',
      startTime: '11:00',
      endTime: '13:30',
      durationMinutes: 150,
      additionalInfo: 'Completed a project milestone',
      questionsAttempted: 8,
      questionsSolved: 8,
      problemsSolved: 8,
      category: 'Project Work',
      linkedGoalId: null,
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'preview-s-d6',
      userId: 'local-shreya',
      participantKey: 'shreya',
      sessionDate: sixDaysAgo,
      subject: 'Statistics',
      topic: 'Hypothesis Testing',
      taskDescription: 'p-values, Type I/II errors, t-distribution',
      startTime: '09:30',
      endTime: '11:30',
      durationMinutes: 120,
      additionalInfo: '14 problems solved',
      questionsAttempted: 16,
      questionsSolved: 14,
      problemsSolved: 14,
      category: 'Theory',
      linkedGoalId: null,
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'preview-a-d5',
      userId: 'local-aparna',
      participantKey: 'aparna',
      sessionDate: fiveDaysAgo,
      subject: 'Linux Security',
      topic: 'File Permissions & AppArmor',
      taskDescription: 'Hardened lab VM services',
      startTime: '18:00',
      endTime: '20:00',
      durationMinutes: 120,
      additionalInfo: 'Completed 1 practical',
      questionsAttempted: null,
      questionsSolved: null,
      problemsSolved: null,
      category: 'Coding/Practical',
      linkedGoalId: 'preview-goal-a1',
      createdAt: nowIso,
      updatedAt: nowIso,
    },
  ];

  const dailyStatuses: DailyStatusRecord[] = [
    {
      id: 'preview-st-a-1',
      userId: 'local-aparna',
      participantKey: 'aparna',
      statusDate: threeDaysAgo,
      status: 'no_study',
      note: 'University seminar all day',
      createdAt: nowIso,
    },
  ];

  const goals: Goal[] = [
    {
      id: 'preview-goal-a1',
      userId: 'local-aparna',
      participantKey: 'aparna',
      title: 'Complete Cybersecurity Fundamentals',
      description: 'Finish core network defense, IAM, and threat modeling modules',
      category: 'Cybersecurity',
      startDate: sixDaysAgo,
      targetDate: shiftDateString(today, 30),
      targetValue: 20,
      unit: 'modules',
      currentProgress: 8,
      status: 'in_progress',
      personalNotes: 'Focus extra hours on Kerberos and firewall rule ordering.',
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'preview-goal-a2',
      userId: 'local-aparna',
      participantKey: 'aparna',
      title: 'Master Networking Concepts',
      description: 'Subnetting, BGP, DNSSEC, and packet analysis',
      category: 'Networking',
      startDate: sixDaysAgo,
      targetDate: shiftDateString(today, 21),
      targetValue: 50,
      unit: 'labs',
      currentProgress: 22,
      status: 'in_progress',
      personalNotes: 'Private note: review OSPF areas before mock.',
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'preview-goal-s1',
      userId: 'local-shreya',
      participantKey: 'shreya',
      title: 'Complete 150 SQL Questions',
      description: 'Medium and hard SQL analytics & window function drills',
      category: 'SQL',
      startDate: sixDaysAgo,
      targetDate: shiftDateString(today, 25),
      targetValue: 150,
      unit: 'questions',
      currentProgress: 64,
      status: 'in_progress',
      personalNotes: 'Keep practicing recursive CTEs privately.',
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'preview-goal-s2',
      userId: 'local-shreya',
      participantKey: 'shreya',
      title: 'Finish the Ishan Foods Project',
      description: 'EDA, demand forecasting model, and final presentation',
      category: 'Project Work',
      startDate: fiveDaysAgo,
      targetDate: shiftDateString(today, 14),
      targetValue: 10,
      unit: 'milestones',
      currentProgress: 4,
      status: 'in_progress',
      personalNotes: 'Private note: check seasonality outliers in Q3 data.',
      createdAt: nowIso,
      updatedAt: nowIso,
    },
  ];

  const goalProgressHistory: GoalProgressEntry[] = [
    {
      id: 'preview-gph-1',
      goalId: 'preview-goal-s1',
      userId: 'local-shreya',
      linkedSessionId: 'preview-s-1',
      deltaAmount: 12,
      newTotal: 64,
      note: 'SQL Joins & Window Functions session',
      recordedAt: nowIso,
    },
    {
      id: 'preview-gph-2',
      goalId: 'preview-goal-a1',
      userId: 'local-aparna',
      linkedSessionId: 'preview-a-2',
      deltaAmount: 1,
      newTotal: 8,
      note: 'TLS 1.3 Handshake lab',
      recordedAt: nowIso,
    },
  ];

  const goalShares: GoalShare[] = [
    {
      id: 'preview-share-1',
      goalId: 'preview-goal-s1',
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
      createdAt: nowIso,
      updatedAt: nowIso,
    },
  ];

  return {
    profiles: structuredClone(DEFAULT_PROFILES),
    sessions,
    dailyStatuses,
    goals,
    goalProgressHistory,
    goalShares,
    preferences: {
      trackingStartDate: sixDaysAgo,
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Kolkata',
      dailyTargetMinutes: 180,
    },
  };
}
