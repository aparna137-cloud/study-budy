export type ParticipantKey = 'aparna' | 'shreya';

export type StudyCategory =
  | 'Theory'
  | 'Problem Solving'
  | 'Revision'
  | 'Coding/Practical'
  | 'Mock Test'
  | 'Project Work'
  | 'Other';

export type GoalStatus = 'not_started' | 'in_progress' | 'on_hold' | 'completed';

export type DailyStateKind = 'activity_recorded' | 'no_study' | 'no_entry';

export interface ParticipantProfile {
  id: string;
  participantKey: ParticipantKey;
  displayName: string;
  nickname: string;
  discipline: string;
  trackingStartDate: string; // YYYY-MM-DD
  timezone: string;
}

export interface StudySession {
  id: string;
  userId: string;
  participantKey: ParticipantKey;
  sessionDate: string; // YYYY-MM-DD
  subject: string;
  topic: string;
  taskDescription: string;
  startTime: string; // HH:mm
  endTime: string; // HH:mm
  durationMinutes: number;
  additionalInfo: string;
  questionsAttempted: number | null;
  questionsSolved: number | null;
  problemsSolved: number | null;
  category: StudyCategory;
  linkedGoalId: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface DailyStatusRecord {
  id: string;
  userId: string;
  participantKey: ParticipantKey;
  statusDate: string; // YYYY-MM-DD
  status: 'no_study';
  note: string;
  createdAt: string;
}

export interface Goal {
  id: string;
  userId: string;
  participantKey: ParticipantKey;
  title: string;
  description: string;
  category: string;
  startDate: string; // YYYY-MM-DD
  targetDate: string; // YYYY-MM-DD
  targetValue: number;
  unit: string;
  currentProgress: number;
  status: GoalStatus;
  personalNotes: string;
  createdAt: string;
  updatedAt: string;
}

export interface GoalProgressEntry {
  id: string;
  goalId: string;
  userId: string;
  linkedSessionId: string | null;
  deltaAmount: number;
  newTotal: number;
  note: string;
  recordedAt: string;
}

export interface GoalShare {
  id: string;
  goalId: string;
  ownerId: string;
  ownerParticipantKey: ParticipantKey;
  sharedWithUserId: string;
  sharedWithParticipantKey: ParticipantKey;
  shareTitle: boolean;
  shareTarget: boolean;
  shareProgress: boolean;
  sharePercentage: boolean;
  shareUpdates: boolean;
  shareNotes: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface SharedGoalView {
  shareId: string;
  goalId: string;
  ownerId: string;
  ownerParticipantKey: ParticipantKey;
  ownerDisplayName: string;
  title: string;
  description: string;
  category: string;
  startDate: string;
  targetDate: string;
  targetValue: number | null;
  unit: string | null;
  currentProgress: number | null;
  completionPercentage: number | null;
  status: GoalStatus;
  personalNotes: string | null;
  shareTarget: boolean;
  shareProgress: boolean;
  sharePercentage: boolean;
  shareUpdates: boolean;
  shareNotes: boolean;
  progressUpdates: Array<{
    id: string;
    deltaAmount: number;
    newTotal: number;
    note: string;
    recordedAt: string;
  }>;
}

export interface DayTimelineEntry {
  date: string; // YYYY-MM-DD
  state: DailyStateKind;
  sessions: StudySession[];
  totalMinutes: number;
  questionsSolvedTotal: number;
  problemsSolvedTotal: number;
  noStudyNote: string | null;
}

export interface SharedPreferences {
  trackingStartDate: string;
  timezone: string;
  dailyTargetMinutes: number;
}

export type AppPage =
  | 'home'
  | 'history'
  | 'goals'
  | 'analysis'
  | 'shared-goals'
  | 'leaderboard'
  | 'calendar'
  | 'settings';
