import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { User } from '@supabase/supabase-js';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import {
  computeLocalSharedGoalsForUser,
  loadLocalActiveParticipant,
  loadLocalDatabase,
  saveLocalActiveParticipant,
  saveLocalDatabase,
  subscribeLocalSync,
} from '../services/localStore';
import {
  createEmptyDatabase,
  createPreviewSampleDatabase,
  DEFAULT_PROFILES,
  LocalDuoDatabase,
} from '../services/sampleData';
import {
  DailyStatusRecord,
  Goal,
  GoalProgressEntry,
  GoalShare,
  GoalStatus,
  ParticipantKey,
  ParticipantProfile,
  SharedGoalView,
  SharedPreferences,
  StudyCategory,
  StudySession,
} from '../types/duo';
import { calculateDurationMinutes, getLocalDateString, normalizeTime } from '../utils/time';
import { resolveTrackingStartDate } from '../utils/timeline';

export interface StudySessionInput {
  participantKey: ParticipantKey;
  sessionDate: string;
  subject: string;
  topic: string;
  taskDescription: string;
  startTime: string;
  endTime: string;
  additionalInfo: string;
  questionsAttempted: number | null;
  questionsSolved: number | null;
  problemsSolved: number | null;
  category: StudyCategory;
  linkedGoalId: string | null;
  goalProgressIncrement?: number;
}

export interface GoalInput {
  title: string;
  description: string;
  category: string;
  startDate: string;
  targetDate: string;
  targetValue: number;
  unit: string;
  currentProgress: number;
  status: GoalStatus;
  personalNotes: string;
}

export interface GoalSharePermissions {
  shareTarget: boolean;
  shareProgress: boolean;
  sharePercentage: boolean;
  shareUpdates: boolean;
  shareNotes: boolean;
}

interface DuoContextValue {
  mode: 'supabase' | 'local';
  loading: boolean;
  syncStatus: 'live' | 'syncing' | 'offline';
  lastSyncAt: string | null;
  authUser: User | null;
  activeParticipant: ParticipantKey;
  needsProfileClaim: boolean;
  profiles: Record<ParticipantKey, ParticipantProfile>;
  sessions: StudySession[];
  dailyStatuses: DailyStatusRecord[];
  myGoals: Goal[];
  myGoalHistory: GoalProgressEntry[];
  myGoalShares: GoalShare[];
  sharedWithMeGoals: SharedGoalView[];
  preferences: SharedPreferences;
  trackingStartDate: string;
  errorMessage: string | null;
  clearError: () => void;

  // Auth / Identity
  switchLocalParticipant: (key: ParticipantKey) => void;
  signInWithSupabase: (email: string, password: string) => Promise<void>;
  signUpWithSupabase: (email: string, password: string) => Promise<void>;
  signOutSupabase: () => Promise<void>;
  claimSupabaseProfile: (key: ParticipantKey) => Promise<void>;

  // Study Sessions
  addStudySession: (input: StudySessionInput) => Promise<void>;
  updateStudySession: (id: string, input: StudySessionInput) => Promise<void>;
  deleteStudySession: (id: string) => Promise<void>;

  // Daily Status ("No Study" vs "No Entry")
  markNoStudyDay: (participantKey: ParticipantKey, date: string, note?: string) => Promise<void>;
  clearNoStudyDay: (participantKey: ParticipantKey, date: string) => Promise<void>;

  // Goals (Private by default)
  createGoal: (input: GoalInput) => Promise<void>;
  updateGoal: (id: string, input: Partial<GoalInput>) => Promise<void>;
  deleteGoal: (id: string) => Promise<void>;
  recordGoalProgress: (
    goalId: string,
    deltaAmount: number,
    note: string,
    linkedSessionId?: string | null
  ) => Promise<void>;

  // Selective Goal Sharing
  shareGoal: (goalId: string, permissions: GoalSharePermissions) => Promise<void>;
  revokeGoalShare: (goalId: string) => Promise<void>;

  // Preferences & Sample Preview
  updatePreferences: (prefs: Partial<SharedPreferences>) => Promise<void>;
  loadPreviewSampleData: () => void;
  clearLocalData: () => void;
}

const DuoContext = createContext<DuoContextValue | undefined>(undefined);

function mapDbSession(row: Record<string, unknown>): StudySession {
  return {
    id: String(row.id),
    userId: String(row.user_id),
    participantKey: row.participant_key as ParticipantKey,
    sessionDate: String(row.session_date),
    subject: String(row.subject),
    topic: String(row.topic),
    taskDescription: String(row.task_description ?? ''),
    startTime: normalizeTime(String(row.start_time)),
    endTime: normalizeTime(String(row.end_time)),
    durationMinutes: Number(row.duration_minutes),
    additionalInfo: String(row.additional_info ?? ''),
    questionsAttempted:
      row.questions_attempted === null || row.questions_attempted === undefined
        ? null
        : Number(row.questions_attempted),
    questionsSolved:
      row.questions_solved === null || row.questions_solved === undefined
        ? null
        : Number(row.questions_solved),
    problemsSolved:
      row.problems_solved === null || row.problems_solved === undefined
        ? null
        : Number(row.problems_solved),
    category: row.category as StudyCategory,
    linkedGoalId: row.linked_goal_id ? String(row.linked_goal_id) : null,
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

function mapDbGoal(row: Record<string, unknown>, participantKey: ParticipantKey): Goal {
  return {
    id: String(row.id),
    userId: String(row.user_id),
    participantKey,
    title: String(row.title),
    description: String(row.description ?? ''),
    category: String(row.category ?? 'General'),
    startDate: String(row.start_date),
    targetDate: String(row.target_date),
    targetValue: Number(row.target_value),
    unit: String(row.unit ?? 'units'),
    currentProgress: Number(row.current_progress),
    status: row.status as GoalStatus,
    personalNotes: String(row.personal_notes ?? ''),
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

export const DuoProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const mode: 'supabase' | 'local' = isSupabaseConfigured && supabase ? 'supabase' : 'local';

  const [loading, setLoading] = useState<boolean>(true);
  const [syncStatus, setSyncStatus] = useState<'live' | 'syncing' | 'offline'>('live');
  const [lastSyncAt, setLastSyncAt] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Local state
  const [localDb, setLocalDb] = useState<LocalDuoDatabase>(() => loadLocalDatabase());
  const [localActiveParticipant, setLocalActiveParticipant] = useState<ParticipantKey>(() =>
    loadLocalActiveParticipant()
  );

  // Supabase state
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [sbProfiles, setSbProfiles] = useState<Record<ParticipantKey, ParticipantProfile>>(
    () => structuredClone(DEFAULT_PROFILES)
  );
  const [sbSessions, setSbSessions] = useState<StudySession[]>([]);
  const [sbStatuses, setSbStatuses] = useState<DailyStatusRecord[]>([]);
  const [sbMyGoals, setSbMyGoals] = useState<Goal[]>([]);
  const [sbMyGoalHistory, setSbMyGoalHistory] = useState<GoalProgressEntry[]>([]);
  const [sbMyGoalShares, setSbMyGoalShares] = useState<GoalShare[]>([]);
  const [sbSharedWithMe, setSbSharedWithMe] = useState<SharedGoalView[]>([]);
  const [sbPreferences, setSbPreferences] = useState<SharedPreferences>(() => ({
    trackingStartDate: DEFAULT_PROFILES.aparna.trackingStartDate,
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Kolkata',
    dailyTargetMinutes: 180,
  }));
  const [sbActiveKey, setSbActiveKey] = useState<ParticipantKey | null>(null);

  const clearError = useCallback(() => setErrorMessage(null), []);

  // Load Supabase data for authenticated user
  const fetchSupabaseData = useCallback(async (user: User | null) => {
    if (!supabase || !user) {
      setLoading(false);
      return;
    }

    setSyncStatus('syncing');
    try {
      const [
        profilesRes,
        sessionsRes,
        statusesRes,
        goalsRes,
        historyRes,
        sharesRes,
        sharedRpcRes,
        prefsRes,
      ] = await Promise.all([
        supabase.from('profiles').select('*'),
        supabase.from('study_sessions').select('*').order('session_date', { ascending: false }),
        supabase.from('daily_status').select('*').order('status_date', { ascending: false }),
        supabase.from('goals').select('*').eq('user_id', user.id).order('created_at', { ascending: false }),
        supabase.from('goal_progress_history').select('*').eq('user_id', user.id).order('recorded_at', { ascending: false }),
        supabase.from('goal_shares').select('*').eq('owner_id', user.id),
        supabase.rpc('get_shared_goals_for_me'),
        supabase.from('shared_preferences').select('*'),
      ]);

      const nextProfiles = structuredClone(DEFAULT_PROFILES);
      let myKey: ParticipantKey | null = null;
      const userIdToKey = new Map<string, ParticipantKey>();

      if (profilesRes.data) {
        for (const p of profilesRes.data as Array<Record<string, unknown>>) {
          const key = p.participant_key as ParticipantKey;
          userIdToKey.set(String(p.id), key);
          nextProfiles[key] = {
            id: String(p.id),
            participantKey: key,
            displayName: String(p.display_name),
            nickname: String(p.nickname),
            discipline: String(p.discipline),
            trackingStartDate: String(p.tracking_start_date),
            timezone: String(p.timezone),
          };
          if (String(p.id) === user.id) {
            myKey = key;
          }
        }
      }

      setSbProfiles(nextProfiles);
      setSbActiveKey(myKey);

      if (sessionsRes.data) {
        setSbSessions((sessionsRes.data as Array<Record<string, unknown>>).map(mapDbSession));
      }

      if (statusesRes.data) {
        setSbStatuses(
          (statusesRes.data as Array<Record<string, unknown>>).map((r) => ({
            id: String(r.id),
            userId: String(r.user_id),
            participantKey: r.participant_key as ParticipantKey,
            statusDate: String(r.status_date),
            status: 'no_study',
            note: String(r.note ?? ''),
            createdAt: String(r.created_at),
          }))
        );
      }

      if (goalsRes.data && myKey) {
        setSbMyGoals(
          (goalsRes.data as Array<Record<string, unknown>>).map((g) => mapDbGoal(g, myKey!))
        );
      } else {
        setSbMyGoals([]);
      }

      if (historyRes.data) {
        setSbMyGoalHistory(
          (historyRes.data as Array<Record<string, unknown>>).map((h) => ({
            id: String(h.id),
            goalId: String(h.goal_id),
            userId: String(h.user_id),
            linkedSessionId: h.linked_session_id ? String(h.linked_session_id) : null,
            deltaAmount: Number(h.delta_amount),
            newTotal: Number(h.new_total),
            note: String(h.note ?? ''),
            recordedAt: String(h.recorded_at),
          }))
        );
      }

      if (sharesRes.data && myKey) {
        setSbMyGoalShares(
          (sharesRes.data as Array<Record<string, unknown>>).map((s) => ({
            id: String(s.id),
            goalId: String(s.goal_id),
            ownerId: String(s.owner_id),
            ownerParticipantKey: myKey!,
            sharedWithUserId: String(s.shared_with_user_id),
            sharedWithParticipantKey:
              userIdToKey.get(String(s.shared_with_user_id)) ??
              (myKey === 'aparna' ? 'shreya' : 'aparna'),
            shareTitle: Boolean(s.share_title),
            shareTarget: Boolean(s.share_target),
            shareProgress: Boolean(s.share_progress),
            sharePercentage: Boolean(s.share_percentage),
            shareUpdates: Boolean(s.share_updates),
            shareNotes: Boolean(s.share_notes),
            createdAt: String(s.created_at),
            updatedAt: String(s.updated_at),
          }))
        );
      }

      if (sharedRpcRes.data) {
        setSbSharedWithMe(
          (sharedRpcRes.data as Array<Record<string, unknown>>).map((r) => ({
            shareId: String(r.share_id),
            goalId: String(r.goal_id),
            ownerId: String(r.owner_id),
            ownerParticipantKey: r.owner_participant_key as ParticipantKey,
            ownerDisplayName: String(r.owner_display_name),
            title: String(r.title),
            description: String(r.description ?? ''),
            category: String(r.category ?? 'General'),
            startDate: String(r.start_date),
            targetDate: String(r.target_date),
            targetValue: r.target_value === null ? null : Number(r.target_value),
            unit: r.unit === null ? null : String(r.unit),
            currentProgress: r.current_progress === null ? null : Number(r.current_progress),
            completionPercentage:
              r.completion_percentage === null ? null : Number(r.completion_percentage),
            status: r.status as GoalStatus,
            personalNotes: r.personal_notes === null ? null : String(r.personal_notes),
            shareTarget: Boolean(r.share_target),
            shareProgress: Boolean(r.share_progress),
            sharePercentage: Boolean(r.share_percentage),
            shareUpdates: Boolean(r.share_updates),
            shareNotes: Boolean(r.share_notes),
            progressUpdates: Array.isArray(r.progress_updates)
              ? (r.progress_updates as Array<Record<string, unknown>>).map((u) => ({
                  id: String(u.id),
                  deltaAmount: Number(u.delta_amount),
                  newTotal: Number(u.new_total),
                  note: String(u.note ?? ''),
                  recordedAt: String(u.recorded_at),
                }))
              : [],
          }))
        );
      }

      if (prefsRes.data && prefsRes.data.length > 0) {
        const myPref =
          (prefsRes.data as Array<Record<string, unknown>>).find(
            (pr) => String(pr.user_id) === user.id
          ) ?? (prefsRes.data[0] as Record<string, unknown>);
        setSbPreferences({
          trackingStartDate: String(myPref.tracking_start_date),
          timezone: String(myPref.timezone),
          dailyTargetMinutes: Number(myPref.daily_target_minutes),
        });
      }

      setSyncStatus('live');
      setLastSyncAt(new Date().toISOString());
    } catch (err) {
      setSyncStatus('offline');
      setErrorMessage(err instanceof Error ? err.message : 'Failed to sync with Supabase');
    } finally {
      setLoading(false);
    }
  }, []);

  // Initialize Local or Supabase listeners
  useEffect(() => {
    if (mode === 'local') {
      setLoading(false);
      setLastSyncAt(new Date().toISOString());
      const unsub = subscribeLocalSync(() => {
        setLocalDb(loadLocalDatabase());
        setLastSyncAt(new Date().toISOString());
      });
      return unsub;
    }

    if (!supabase) return;

    let mounted = true;
    supabase.auth.getSession().then(({ data }) => {
      if (!mounted) return;
      const user = data.session?.user ?? null;
      setAuthUser(user);
      fetchSupabaseData(user);
    });

    const { data: authListener } = supabase.auth.onAuthStateChange((_event, session) => {
      const user = session?.user ?? null;
      setAuthUser(user);
      fetchSupabaseData(user);
    });

    return () => {
      mounted = false;
      authListener.subscription.unsubscribe();
    };
  }, [mode, fetchSupabaseData]);

  // Realtime Supabase Postgres Changes subscription so Aparna <-> Shreya sync live
  useEffect(() => {
    if (mode !== 'supabase' || !supabase || !authUser) return;

    const channel = supabase
      .channel('duo-realtime-sync')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'study_sessions' },
        () => {
          fetchSupabaseData(authUser);
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'daily_status' },
        () => {
          fetchSupabaseData(authUser);
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'goal_shares' },
        () => {
          fetchSupabaseData(authUser);
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'profiles' },
        () => {
          fetchSupabaseData(authUser);
        }
      )
      .subscribe((status) => {
        if (status === 'SUBSCRIBED') setSyncStatus('live');
      });

    return () => {
      supabase?.removeChannel(channel);
    };
  }, [mode, authUser, fetchSupabaseData]);

  const activeParticipant: ParticipantKey =
    mode === 'supabase' ? sbActiveKey ?? 'aparna' : localActiveParticipant;

  const needsProfileClaim = mode === 'supabase' && Boolean(authUser) && sbActiveKey === null;

  const profiles = mode === 'supabase' ? sbProfiles : localDb.profiles;
  const sessions = mode === 'supabase' ? sbSessions : localDb.sessions;
  const dailyStatuses = mode === 'supabase' ? sbStatuses : localDb.dailyStatuses;
  const preferences = mode === 'supabase' ? sbPreferences : localDb.preferences;

  // Strictly filtered private goals for the active participant only
  const myGoals = useMemo(() => {
    if (mode === 'supabase') return sbMyGoals;
    return localDb.goals.filter((g) => g.participantKey === localActiveParticipant);
  }, [mode, sbMyGoals, localDb.goals, localActiveParticipant]);

  const myGoalHistory = useMemo(() => {
    if (mode === 'supabase') return sbMyGoalHistory;
    const myGoalIds = new Set(myGoals.map((g) => g.id));
    return localDb.goalProgressHistory.filter((h) => myGoalIds.has(h.goalId));
  }, [mode, sbMyGoalHistory, localDb.goalProgressHistory, myGoals]);

  const myGoalShares = useMemo(() => {
    if (mode === 'supabase') return sbMyGoalShares;
    return localDb.goalShares.filter((s) => s.ownerParticipantKey === localActiveParticipant);
  }, [mode, sbMyGoalShares, localDb.goalShares, localActiveParticipant]);

  const sharedWithMeGoals = useMemo(() => {
    if (mode === 'supabase') return sbSharedWithMe;
    return computeLocalSharedGoalsForUser(localDb, localActiveParticipant);
  }, [mode, sbSharedWithMe, localDb, localActiveParticipant]);

  const trackingStartDate = useMemo(
    () =>
      resolveTrackingStartDate(
        preferences.trackingStartDate,
        sessions,
        dailyStatuses,
        getLocalDateString()
      ),
    [preferences.trackingStartDate, sessions, dailyStatuses]
  );

  const mutateLocalDb = useCallback((updater: (prev: LocalDuoDatabase) => LocalDuoDatabase) => {
    setLocalDb((prev) => {
      const next = updater(prev);
      saveLocalDatabase(next, true);
      setLastSyncAt(new Date().toISOString());
      return next;
    });
  }, []);

  const switchLocalParticipant = useCallback((key: ParticipantKey) => {
    setLocalActiveParticipant(key);
    saveLocalActiveParticipant(key);
  }, []);

  const signInWithSupabase = useCallback(async (email: string, password: string) => {
    if (!supabase) return;
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) {
      setErrorMessage(error.message);
      throw error;
    }
  }, []);

  const signUpWithSupabase = useCallback(async (email: string, password: string) => {
    if (!supabase) return;
    const { error } = await supabase.auth.signUp({ email, password });
    if (error) {
      setErrorMessage(error.message);
      throw error;
    }
  }, []);

  const signOutSupabase = useCallback(async () => {
    if (!supabase) return;
    await supabase.auth.signOut();
    setSbActiveKey(null);
  }, []);

  const claimSupabaseProfile = useCallback(
    async (key: ParticipantKey) => {
      if (!supabase || !authUser) return;
      const defaults = DEFAULT_PROFILES[key];
      const { error } = await supabase.from('profiles').insert({
        id: authUser.id,
        participant_key: key,
        display_name: defaults.displayName,
        nickname: defaults.nickname,
        discipline: defaults.discipline,
        tracking_start_date: defaults.trackingStartDate,
        timezone: defaults.timezone,
      });
      if (error) {
        setErrorMessage(error.message);
        throw error;
      }
      await fetchSupabaseData(authUser);
    },
    [authUser, fetchSupabaseData]
  );

  // Study sessions CRUD
  const addStudySession = useCallback(
    async (input: StudySessionInput) => {
      const durationMinutes = calculateDurationMinutes(input.startTime, input.endTime);
      if (durationMinutes <= 0) {
        throw new Error('End time must be after start time.');
      }

      if (mode === 'local') {
        const nowIso = new Date().toISOString();
        const sessionId = crypto.randomUUID();
        const newSession: StudySession = {
          id: sessionId,
          userId: profiles[input.participantKey].id,
          participantKey: input.participantKey,
          sessionDate: input.sessionDate,
          subject: input.subject.trim(),
          topic: input.topic.trim(),
          taskDescription: input.taskDescription.trim(),
          startTime: normalizeTime(input.startTime),
          endTime: normalizeTime(input.endTime),
          durationMinutes,
          additionalInfo: input.additionalInfo.trim(),
          questionsAttempted: input.questionsAttempted,
          questionsSolved: input.questionsSolved,
          problemsSolved: input.problemsSolved,
          category: input.category,
          linkedGoalId: input.linkedGoalId,
          createdAt: nowIso,
          updatedAt: nowIso,
        };

        mutateLocalDb((prev) => {
          // Remove any "no_study" marker on the same date for this user
          const nextStatuses = prev.dailyStatuses.filter(
            (st) =>
              !(
                st.participantKey === input.participantKey &&
                st.statusDate === input.sessionDate
              )
          );

          let nextGoals = prev.goals;
          let nextHistory = prev.goalProgressHistory;

          if (
            input.linkedGoalId &&
            input.goalProgressIncrement &&
            input.goalProgressIncrement > 0
          ) {
            const alreadyLinked = prev.goalProgressHistory.some(
              (h) => h.goalId === input.linkedGoalId && h.linkedSessionId === sessionId
            );
            if (!alreadyLinked) {
              nextGoals = prev.goals.map((g) => {
                if (g.id !== input.linkedGoalId) return g;
                const updatedTotal = g.currentProgress + input.goalProgressIncrement!;
                const nextStatus: GoalStatus =
                  updatedTotal >= g.targetValue
                    ? 'completed'
                    : g.status === 'not_started'
                      ? 'in_progress'
                      : g.status;
                nextHistory = [
                  {
                    id: crypto.randomUUID(),
                    goalId: g.id,
                    userId: g.userId,
                    linkedSessionId: sessionId,
                    deltaAmount: input.goalProgressIncrement!,
                    newTotal: updatedTotal,
                    note: `${input.subject}: ${input.topic}`,
                    recordedAt: nowIso,
                  },
                  ...nextHistory,
                ];
                return {
                  ...g,
                  currentProgress: updatedTotal,
                  status: nextStatus,
                  updatedAt: nowIso,
                };
              });
            }
          }

          return {
            ...prev,
            sessions: [newSession, ...prev.sessions],
            dailyStatuses: nextStatuses,
            goals: nextGoals,
            goalProgressHistory: nextHistory,
          };
        });
        return;
      }

      if (!supabase || !authUser) return;
      const { data, error } = await supabase
        .from('study_sessions')
        .insert({
          user_id: authUser.id,
          participant_key: input.participantKey,
          session_date: input.sessionDate,
          subject: input.subject.trim(),
          topic: input.topic.trim(),
          task_description: input.taskDescription.trim(),
          start_time: normalizeTime(input.startTime),
          end_time: normalizeTime(input.endTime),
          duration_minutes: durationMinutes,
          additional_info: input.additionalInfo.trim(),
          questions_attempted: input.questionsAttempted,
          questions_solved: input.questionsSolved,
          problems_solved: input.problemsSolved,
          category: input.category,
          linked_goal_id: input.linkedGoalId,
        })
        .select()
        .single();

      if (error) {
        setErrorMessage(error.message);
        throw error;
      }

      // Clear any explicit "No Study" marker on that date
      await supabase
        .from('daily_status')
        .delete()
        .eq('user_id', authUser.id)
        .eq('status_date', input.sessionDate);

      if (
        data &&
        input.linkedGoalId &&
        input.goalProgressIncrement &&
        input.goalProgressIncrement > 0
      ) {
        const goal = sbMyGoals.find((g) => g.id === input.linkedGoalId);
        if (goal) {
          const newTotal = goal.currentProgress + input.goalProgressIncrement;
          await supabase.from('goal_progress_history').insert({
            goal_id: goal.id,
            user_id: authUser.id,
            linked_session_id: data.id,
            delta_amount: input.goalProgressIncrement,
            new_total: newTotal,
            note: `${input.subject}: ${input.topic}`,
          });
          await supabase
            .from('goals')
            .update({
              current_progress: newTotal,
              status:
                newTotal >= goal.targetValue
                  ? 'completed'
                  : goal.status === 'not_started'
                    ? 'in_progress'
                    : goal.status,
            })
            .eq('id', goal.id);
        }
      }

      await fetchSupabaseData(authUser);
    },
    [mode, profiles, mutateLocalDb, authUser, sbMyGoals, fetchSupabaseData]
  );

  const updateStudySession = useCallback(
    async (id: string, input: StudySessionInput) => {
      const durationMinutes = calculateDurationMinutes(input.startTime, input.endTime);
      if (durationMinutes <= 0) {
        throw new Error('End time must be after start time.');
      }

      if (mode === 'local') {
        const nowIso = new Date().toISOString();
        mutateLocalDb((prev) => ({
          ...prev,
          sessions: prev.sessions.map((s) =>
            s.id === id
              ? {
                  ...s,
                  sessionDate: input.sessionDate,
                  subject: input.subject.trim(),
                  topic: input.topic.trim(),
                  taskDescription: input.taskDescription.trim(),
                  startTime: normalizeTime(input.startTime),
                  endTime: normalizeTime(input.endTime),
                  durationMinutes,
                  additionalInfo: input.additionalInfo.trim(),
                  questionsAttempted: input.questionsAttempted,
                  questionsSolved: input.questionsSolved,
                  problemsSolved: input.problemsSolved,
                  category: input.category,
                  linkedGoalId: input.linkedGoalId,
                  updatedAt: nowIso,
                }
              : s
          ),
        }));
        return;
      }

      if (!supabase || !authUser) return;
      const { error } = await supabase
        .from('study_sessions')
        .update({
          session_date: input.sessionDate,
          subject: input.subject.trim(),
          topic: input.topic.trim(),
          task_description: input.taskDescription.trim(),
          start_time: normalizeTime(input.startTime),
          end_time: normalizeTime(input.endTime),
          duration_minutes: durationMinutes,
          additional_info: input.additionalInfo.trim(),
          questions_attempted: input.questionsAttempted,
          questions_solved: input.questionsSolved,
          problems_solved: input.problemsSolved,
          category: input.category,
          linked_goal_id: input.linkedGoalId,
        })
        .eq('id', id);

      if (error) {
        setErrorMessage(error.message);
        throw error;
      }
      await fetchSupabaseData(authUser);
    },
    [mode, mutateLocalDb, authUser, fetchSupabaseData]
  );

  const deleteStudySession = useCallback(
    async (id: string) => {
      if (mode === 'local') {
        mutateLocalDb((prev) => ({
          ...prev,
          sessions: prev.sessions.filter((s) => s.id !== id),
        }));
        return;
      }

      if (!supabase || !authUser) return;
      const { error } = await supabase.from('study_sessions').delete().eq('id', id);
      if (error) {
        setErrorMessage(error.message);
        throw error;
      }
      await fetchSupabaseData(authUser);
    },
    [mode, mutateLocalDb, authUser, fetchSupabaseData]
  );

  const markNoStudyDay = useCallback(
    async (participantKey: ParticipantKey, date: string, note = '') => {
      if (mode === 'local') {
        const nowIso = new Date().toISOString();
        mutateLocalDb((prev) => {
          const filtered = prev.dailyStatuses.filter(
            (st) => !(st.participantKey === participantKey && st.statusDate === date)
          );
          return {
            ...prev,
            dailyStatuses: [
              {
                id: crypto.randomUUID(),
                userId: profiles[participantKey].id,
                participantKey,
                statusDate: date,
                status: 'no_study',
                note: note.trim(),
                createdAt: nowIso,
              },
              ...filtered,
            ],
          };
        });
        return;
      }

      if (!supabase || !authUser) return;
      const { error } = await supabase.from('daily_status').upsert(
        {
          user_id: authUser.id,
          participant_key: participantKey,
          status_date: date,
          status: 'no_study',
          note: note.trim(),
        },
        { onConflict: 'user_id,status_date' }
      );
      if (error) {
        setErrorMessage(error.message);
        throw error;
      }
      await fetchSupabaseData(authUser);
    },
    [mode, profiles, mutateLocalDb, authUser, fetchSupabaseData]
  );

  const clearNoStudyDay = useCallback(
    async (participantKey: ParticipantKey, date: string) => {
      if (mode === 'local') {
        mutateLocalDb((prev) => ({
          ...prev,
          dailyStatuses: prev.dailyStatuses.filter(
            (st) => !(st.participantKey === participantKey && st.statusDate === date)
          ),
        }));
        return;
      }

      if (!supabase || !authUser) return;
      const { error } = await supabase
        .from('daily_status')
        .delete()
        .eq('user_id', authUser.id)
        .eq('status_date', date);
      if (error) {
        setErrorMessage(error.message);
        throw error;
      }
      await fetchSupabaseData(authUser);
    },
    [mode, mutateLocalDb, authUser, fetchSupabaseData]
  );

  // Goals CRUD (private by default)
  const createGoal = useCallback(
    async (input: GoalInput) => {
      if (mode === 'local') {
        const nowIso = new Date().toISOString();
        const ownerKey = localActiveParticipant;
        const newGoal: Goal = {
          id: crypto.randomUUID(),
          userId: profiles[ownerKey].id,
          participantKey: ownerKey,
          title: input.title.trim(),
          description: input.description.trim(),
          category: input.category.trim() || 'General',
          startDate: input.startDate,
          targetDate: input.targetDate,
          targetValue: Math.max(1, input.targetValue),
          unit: input.unit.trim() || 'units',
          currentProgress: Math.max(0, input.currentProgress),
          status: input.status,
          personalNotes: input.personalNotes,
          createdAt: nowIso,
          updatedAt: nowIso,
        };
        mutateLocalDb((prev) => ({
          ...prev,
          goals: [newGoal, ...prev.goals],
        }));
        return;
      }

      if (!supabase || !authUser) return;
      const { error } = await supabase.from('goals').insert({
        user_id: authUser.id,
        title: input.title.trim(),
        description: input.description.trim(),
        category: input.category.trim() || 'General',
        start_date: input.startDate,
        target_date: input.targetDate,
        target_value: Math.max(1, input.targetValue),
        unit: input.unit.trim() || 'units',
        current_progress: Math.max(0, input.currentProgress),
        status: input.status,
        personal_notes: input.personalNotes,
      });
      if (error) {
        setErrorMessage(error.message);
        throw error;
      }
      await fetchSupabaseData(authUser);
    },
    [mode, localActiveParticipant, profiles, mutateLocalDb, authUser, fetchSupabaseData]
  );

  const updateGoal = useCallback(
    async (id: string, input: Partial<GoalInput>) => {
      if (mode === 'local') {
        const nowIso = new Date().toISOString();
        mutateLocalDb((prev) => ({
          ...prev,
          goals: prev.goals.map((g) => {
            if (g.id !== id || g.participantKey !== localActiveParticipant) return g;
            return {
              ...g,
              ...input,
              updatedAt: nowIso,
            };
          }),
        }));
        return;
      }

      if (!supabase || !authUser) return;
      const patch: Record<string, unknown> = {};
      if (input.title !== undefined) patch.title = input.title.trim();
      if (input.description !== undefined) patch.description = input.description.trim();
      if (input.category !== undefined) patch.category = input.category.trim();
      if (input.startDate !== undefined) patch.start_date = input.startDate;
      if (input.targetDate !== undefined) patch.target_date = input.targetDate;
      if (input.targetValue !== undefined) patch.target_value = Math.max(1, input.targetValue);
      if (input.unit !== undefined) patch.unit = input.unit.trim();
      if (input.currentProgress !== undefined) patch.current_progress = Math.max(0, input.currentProgress);
      if (input.status !== undefined) patch.status = input.status;
      if (input.personalNotes !== undefined) patch.personal_notes = input.personalNotes;

      const { error } = await supabase.from('goals').update(patch).eq('id', id);
      if (error) {
        setErrorMessage(error.message);
        throw error;
      }
      await fetchSupabaseData(authUser);
    },
    [mode, localActiveParticipant, mutateLocalDb, authUser, fetchSupabaseData]
  );

  const deleteGoal = useCallback(
    async (id: string) => {
      if (mode === 'local') {
        mutateLocalDb((prev) => ({
          ...prev,
          goals: prev.goals.filter(
            (g) => !(g.id === id && g.participantKey === localActiveParticipant)
          ),
          goalShares: prev.goalShares.filter((s) => s.goalId !== id),
          goalProgressHistory: prev.goalProgressHistory.filter((h) => h.goalId !== id),
        }));
        return;
      }

      if (!supabase || !authUser) return;
      const { error } = await supabase.from('goals').delete().eq('id', id);
      if (error) {
        setErrorMessage(error.message);
        throw error;
      }
      await fetchSupabaseData(authUser);
    },
    [mode, localActiveParticipant, mutateLocalDb, authUser, fetchSupabaseData]
  );

  const recordGoalProgress = useCallback(
    async (
      goalId: string,
      deltaAmount: number,
      note: string,
      linkedSessionId: string | null = null
    ) => {
      if (deltaAmount === 0) return;
      if (mode === 'local') {
        const nowIso = new Date().toISOString();
        mutateLocalDb((prev) => {
          const targetGoal = prev.goals.find(
            (g) => g.id === goalId && g.participantKey === localActiveParticipant
          );
          if (!targetGoal) return prev;
          if (
            linkedSessionId &&
            prev.goalProgressHistory.some(
              (h) => h.goalId === goalId && h.linkedSessionId === linkedSessionId
            )
          ) {
            return prev; // Prevent double-counting linked session
          }
          const newTotal = Math.max(0, targetGoal.currentProgress + deltaAmount);
          const nextStatus: GoalStatus =
            newTotal >= targetGoal.targetValue
              ? 'completed'
              : targetGoal.status === 'not_started'
                ? 'in_progress'
                : targetGoal.status;

          const entry: GoalProgressEntry = {
            id: crypto.randomUUID(),
            goalId,
            userId: targetGoal.userId,
            linkedSessionId,
            deltaAmount,
            newTotal,
            note: note.trim(),
            recordedAt: nowIso,
          };

          return {
            ...prev,
            goals: prev.goals.map((g) =>
              g.id === goalId
                ? { ...g, currentProgress: newTotal, status: nextStatus, updatedAt: nowIso }
                : g
            ),
            goalProgressHistory: [entry, ...prev.goalProgressHistory],
          };
        });
        return;
      }

      if (!supabase || !authUser) return;
      const goal = sbMyGoals.find((g) => g.id === goalId);
      if (!goal) return;
      const newTotal = Math.max(0, goal.currentProgress + deltaAmount);

      const { error: histErr } = await supabase.from('goal_progress_history').insert({
        goal_id: goalId,
        user_id: authUser.id,
        linked_session_id: linkedSessionId,
        delta_amount: deltaAmount,
        new_total: newTotal,
        note: note.trim(),
      });
      if (histErr) {
        setErrorMessage(histErr.message);
        throw histErr;
      }

      const { error: goalErr } = await supabase
        .from('goals')
        .update({
          current_progress: newTotal,
          status:
            newTotal >= goal.targetValue
              ? 'completed'
              : goal.status === 'not_started'
                ? 'in_progress'
                : goal.status,
        })
        .eq('id', goalId);
      if (goalErr) {
        setErrorMessage(goalErr.message);
        throw goalErr;
      }
      await fetchSupabaseData(authUser);
    },
    [mode, localActiveParticipant, mutateLocalDb, authUser, sbMyGoals, fetchSupabaseData]
  );

  // Selective Goal Sharing
  const shareGoal = useCallback(
    async (goalId: string, permissions: GoalSharePermissions) => {
      const partnerKey: ParticipantKey =
        activeParticipant === 'aparna' ? 'shreya' : 'aparna';

      if (mode === 'local') {
        const nowIso = new Date().toISOString();
        mutateLocalDb((prev) => {
          const goal = prev.goals.find(
            (g) => g.id === goalId && g.participantKey === activeParticipant
          );
          if (!goal) return prev;
          const existing = prev.goalShares.find((s) => s.goalId === goalId);
          const nextShare: GoalShare = {
            id: existing?.id ?? crypto.randomUUID(),
            goalId,
            ownerId: profiles[activeParticipant].id,
            ownerParticipantKey: activeParticipant,
            sharedWithUserId: profiles[partnerKey].id,
            sharedWithParticipantKey: partnerKey,
            shareTitle: true,
            ...permissions,
            createdAt: existing?.createdAt ?? nowIso,
            updatedAt: nowIso,
          };
          return {
            ...prev,
            goalShares: [
              ...prev.goalShares.filter((s) => s.goalId !== goalId),
              nextShare,
            ],
          };
        });
        return;
      }

      if (!supabase || !authUser) return;
      const partnerProfile = sbProfiles[partnerKey];
      if (!partnerProfile || partnerProfile.id.startsWith('local-')) {
        throw new Error(
          `${partnerKey === 'aparna' ? 'Aparna' : 'Shreya'} has not registered in Supabase yet.`
        );
      }

      const { error } = await supabase.from('goal_shares').upsert(
        {
          goal_id: goalId,
          owner_id: authUser.id,
          shared_with_user_id: partnerProfile.id,
          share_title: true,
          share_target: permissions.shareTarget,
          share_progress: permissions.shareProgress,
          share_percentage: permissions.sharePercentage,
          share_updates: permissions.shareUpdates,
          share_notes: permissions.shareNotes,
        },
        { onConflict: 'goal_id' }
      );
      if (error) {
        setErrorMessage(error.message);
        throw error;
      }
      await fetchSupabaseData(authUser);
    },
    [activeParticipant, mode, profiles, mutateLocalDb, authUser, sbProfiles, fetchSupabaseData]
  );

  const revokeGoalShare = useCallback(
    async (goalId: string) => {
      if (mode === 'local') {
        mutateLocalDb((prev) => ({
          ...prev,
          goalShares: prev.goalShares.filter((s) => s.goalId !== goalId),
        }));
        return;
      }

      if (!supabase || !authUser) return;
      const { error } = await supabase.from('goal_shares').delete().eq('goal_id', goalId);
      if (error) {
        setErrorMessage(error.message);
        throw error;
      }
      await fetchSupabaseData(authUser);
    },
    [mode, mutateLocalDb, authUser, fetchSupabaseData]
  );

  const updatePreferences = useCallback(
    async (prefs: Partial<SharedPreferences>) => {
      if (mode === 'local') {
        mutateLocalDb((prev) => ({
          ...prev,
          preferences: { ...prev.preferences, ...prefs },
        }));
        return;
      }

      if (!supabase || !authUser) return;
      const next = { ...sbPreferences, ...prefs };
      const { error } = await supabase.from('shared_preferences').upsert({
        user_id: authUser.id,
        tracking_start_date: next.trackingStartDate,
        timezone: next.timezone,
        daily_target_minutes: next.dailyTargetMinutes,
      });
      if (error) {
        setErrorMessage(error.message);
        throw error;
      }
      await fetchSupabaseData(authUser);
    },
    [mode, mutateLocalDb, authUser, sbPreferences, fetchSupabaseData]
  );

  const loadPreviewSampleData = useCallback(() => {
    if (mode !== 'local') return;
    const sample = createPreviewSampleDatabase();
    saveLocalDatabase(sample, true);
    setLocalDb(sample);
    setLastSyncAt(new Date().toISOString());
  }, [mode]);

  const clearLocalData = useCallback(() => {
    if (mode !== 'local') return;
    const empty = createEmptyDatabase();
    saveLocalDatabase(empty, true);
    setLocalDb(empty);
    setLastSyncAt(new Date().toISOString());
  }, [mode]);

  const value: DuoContextValue = {
    mode,
    loading,
    syncStatus,
    lastSyncAt,
    authUser,
    activeParticipant,
    needsProfileClaim,
    profiles,
    sessions,
    dailyStatuses,
    myGoals,
    myGoalHistory,
    myGoalShares,
    sharedWithMeGoals,
    preferences,
    trackingStartDate,
    errorMessage,
    clearError,
    switchLocalParticipant,
    signInWithSupabase,
    signUpWithSupabase,
    signOutSupabase,
    claimSupabaseProfile,
    addStudySession,
    updateStudySession,
    deleteStudySession,
    markNoStudyDay,
    clearNoStudyDay,
    createGoal,
    updateGoal,
    deleteGoal,
    recordGoalProgress,
    shareGoal,
    revokeGoalShare,
    updatePreferences,
    loadPreviewSampleData,
    clearLocalData,
  };

  return <DuoContext.Provider value={value}>{children}</DuoContext.Provider>;
};

export function useDuo(): DuoContextValue {
  const ctx = useContext(DuoContext);
  if (!ctx) throw new Error('useDuo must be used within a DuoProvider');
  return ctx;
}
