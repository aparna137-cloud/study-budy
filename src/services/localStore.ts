import {
  Goal,
  GoalProgressEntry,
  ParticipantKey,
  SharedGoalView,
} from '../types/duo';
import { createEmptyDatabase, LocalDuoDatabase } from './sampleData';

const STORAGE_KEY = 'duo_study_tracker_db_v1';
const ACTIVE_USER_KEY = 'duo_active_participant_v1';
const CHANNEL_NAME = 'duo_realtime_sync_v1';

export function loadLocalDatabase(): LocalDuoDatabase {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const fresh = createEmptyDatabase();
      saveLocalDatabase(fresh, false);
      return fresh;
    }
    const parsed = JSON.parse(raw) as LocalDuoDatabase;
    return {
      ...createEmptyDatabase(),
      ...parsed,
    };
  } catch {
    return createEmptyDatabase();
  }
}

export function saveLocalDatabase(db: LocalDuoDatabase, broadcast = true): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
  if (broadcast && typeof BroadcastChannel !== 'undefined') {
    const ch = new BroadcastChannel(CHANNEL_NAME);
    ch.postMessage({ type: 'db_updated', timestamp: Date.now() });
    ch.close();
  }
}

export function loadLocalActiveParticipant(): ParticipantKey {
  const val = localStorage.getItem(ACTIVE_USER_KEY);
  return val === 'shreya' ? 'shreya' : 'aparna';
}

export function saveLocalActiveParticipant(key: ParticipantKey): void {
  localStorage.setItem(ACTIVE_USER_KEY, key);
}

export function subscribeLocalSync(onSync: () => void): () => void {
  const handleStorage = (e: StorageEvent) => {
    if (e.key === STORAGE_KEY) {
      onSync();
    }
  };
  window.addEventListener('storage', handleStorage);

  let channel: BroadcastChannel | null = null;
  if (typeof BroadcastChannel !== 'undefined') {
    channel = new BroadcastChannel(CHANNEL_NAME);
    channel.onmessage = () => {
      onSync();
    };
  }

  return () => {
    window.removeEventListener('storage', handleStorage);
    channel?.close();
  };
}

/**
 * Mirrors server-side get_shared_goals_for_me() filtering in local mode so
 * private goals and unshared personal notes are never exposed to the recipient.
 */
export function computeLocalSharedGoalsForUser(
  db: LocalDuoDatabase,
  recipientKey: ParticipantKey
): SharedGoalView[] {
  return db.goalShares
    .filter((share) => share.sharedWithParticipantKey === recipientKey)
    .map((share): SharedGoalView | null => {
      const goal: Goal | undefined = db.goals.find((g) => g.id === share.goalId);
      if (!goal) return null;
      const ownerProfile = db.profiles[share.ownerParticipantKey];
      const updates: GoalProgressEntry[] = share.shareUpdates
        ? db.goalProgressHistory
            .filter((h) => h.goalId === goal.id)
            .sort((a, b) => b.recordedAt.localeCompare(a.recordedAt))
        : [];

      const pct = Math.round(Math.min(1, goal.currentProgress / goal.targetValue) * 1000) / 10;

      return {
        shareId: share.id,
        goalId: goal.id,
        ownerId: goal.userId,
        ownerParticipantKey: goal.participantKey,
        ownerDisplayName: ownerProfile.displayName,
        title: goal.title,
        description: goal.description,
        category: goal.category,
        startDate: goal.startDate,
        targetDate: goal.targetDate,
        targetValue: share.shareTarget ? goal.targetValue : null,
        unit: share.shareTarget ? goal.unit : null,
        currentProgress: share.shareProgress ? goal.currentProgress : null,
        completionPercentage: share.sharePercentage ? pct : null,
        status: goal.status,
        personalNotes: share.shareNotes ? goal.personalNotes : null,
        shareTarget: share.shareTarget,
        shareProgress: share.shareProgress,
        sharePercentage: share.sharePercentage,
        shareUpdates: share.shareUpdates,
        shareNotes: share.shareNotes,
        progressUpdates: updates.map((u) => ({
          id: u.id,
          deltaAmount: u.deltaAmount,
          newTotal: u.newTotal,
          note: u.note,
          recordedAt: u.recordedAt,
        })),
      };
    })
    .filter((v): v is SharedGoalView => v !== null);
}
