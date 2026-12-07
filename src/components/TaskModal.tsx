import React, { useEffect, useState } from 'react';
import { AlertTriangle, Clock, X } from 'lucide-react';
import { StudySessionInput, useDuo } from '../context/DuoContext';
import { ParticipantKey, StudyCategory, StudySession } from '../types/duo';
import {
  calculateDurationMinutes,
  findOverlappingSessions,
  formatDuration,
  getLocalDateString,
} from '../utils/time';

interface TaskModalProps {
  isOpen: boolean;
  participantKey: ParticipantKey;
  initialDate: string;
  editingSession?: StudySession | null;
  onClose: () => void;
}

const CATEGORIES: StudyCategory[] = [
  'Theory',
  'Problem Solving',
  'Revision',
  'Coding/Practical',
  'Mock Test',
  'Project Work',
  'Other',
];

export const TaskModal: React.FC<TaskModalProps> = ({
  isOpen,
  participantKey,
  initialDate,
  editingSession,
  onClose,
}) => {
  const { sessions, myGoals, activeParticipant, addStudySession, updateStudySession } =
    useDuo();

  const [sessionDate, setSessionDate] = useState(initialDate || getLocalDateString());
  const [subject, setSubject] = useState('');
  const [topic, setTopic] = useState('');
  const [taskDescription, setTaskDescription] = useState('');
  const [startTime, setStartTime] = useState('14:00');
  const [endTime, setEndTime] = useState('16:00');
  const [additionalInfo, setAdditionalInfo] = useState('');
  const [questionsAttempted, setQuestionsAttempted] = useState('');
  const [questionsSolved, setQuestionsSolved] = useState('');
  const [problemsSolved, setProblemsSolved] = useState('');
  const [category, setCategory] = useState<StudyCategory>('Theory');
  const [linkedGoalId, setLinkedGoalId] = useState<string>('');
  const [goalProgressIncrement, setGoalProgressIncrement] = useState<string>('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setFormError(null);
    if (editingSession) {
      setSessionDate(editingSession.sessionDate);
      setSubject(editingSession.subject);
      setTopic(editingSession.topic);
      setTaskDescription(editingSession.taskDescription);
      setStartTime(editingSession.startTime);
      setEndTime(editingSession.endTime);
      setAdditionalInfo(editingSession.additionalInfo);
      setQuestionsAttempted(
        editingSession.questionsAttempted !== null
          ? String(editingSession.questionsAttempted)
          : ''
      );
      setQuestionsSolved(
        editingSession.questionsSolved !== null
          ? String(editingSession.questionsSolved)
          : ''
      );
      setProblemsSolved(
        editingSession.problemsSolved !== null
          ? String(editingSession.problemsSolved)
          : ''
      );
      setCategory(editingSession.category);
      setLinkedGoalId(editingSession.linkedGoalId ?? '');
      setGoalProgressIncrement('');
    } else {
      setSessionDate(initialDate || getLocalDateString());
      setSubject('');
      setTopic('');
      setTaskDescription('');
      setStartTime('14:00');
      setEndTime('16:00');
      setAdditionalInfo('');
      setQuestionsAttempted('');
      setQuestionsSolved('');
      setProblemsSolved('');
      setCategory('Theory');
      setLinkedGoalId('');
      setGoalProgressIncrement('');
    }
  }, [isOpen, editingSession, initialDate]);

  if (!isOpen) return null;

  const isAparna = participantKey === 'aparna';
  const durationMinutes = calculateDurationMinutes(startTime, endTime);

  const userSessions = sessions.filter((s) => s.participantKey === participantKey);
  const overlaps = findOverlappingSessions(
    userSessions,
    sessionDate,
    startTime,
    endTime,
    editingSession?.id
  );

  // Only show goals belonging to this participant if they are the active signed-in participant
  const availableGoals =
    activeParticipant === participantKey
      ? myGoals.filter((g) => g.status !== 'completed')
      : [];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!subject.trim()) {
      setFormError('Please enter a subject.');
      return;
    }
    if (!topic.trim()) {
      setFormError('Please enter a topic.');
      return;
    }
    if (durationMinutes <= 0) {
      setFormError('End time must be later than start time.');
      return;
    }

    const parseOptionalInt = (val: string): number | null => {
      if (!val.trim()) return null;
      const n = Number(val);
      return Number.isFinite(n) && n >= 0 ? Math.floor(n) : null;
    };

    const payload: StudySessionInput = {
      participantKey,
      sessionDate,
      subject: subject.trim(),
      topic: topic.trim(),
      taskDescription: taskDescription.trim(),
      startTime,
      endTime,
      additionalInfo: additionalInfo.trim(),
      questionsAttempted: parseOptionalInt(questionsAttempted),
      questionsSolved: parseOptionalInt(questionsSolved),
      problemsSolved: parseOptionalInt(problemsSolved),
      category,
      linkedGoalId: linkedGoalId || null,
      goalProgressIncrement: goalProgressIncrement
        ? Math.max(0, Number(goalProgressIncrement))
        : undefined,
    };

    setSubmitting(true);
    try {
      if (editingSession) {
        await updateStudySession(editingSession.id, payload);
      } else {
        await addStudySession(payload);
      }
      onClose();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to save session.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="task-modal-title"
    >
      <div
        className={`max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-xl border bg-[#0a0f18] p-5 shadow-2xl sm:p-6 ${
          isAparna ? 'border-cyan-500/35' : 'border-purple-500/35'
        }`}
      >
        <div className="mb-4 flex items-start justify-between border-b border-slate-800 pb-3">
          <div>
            <span
              className={`font-mono text-[11px] uppercase tracking-widest ${
                isAparna ? 'text-cyan-400' : 'text-purple-400'
              }`}
            >
              {isAparna ? 'APARNA / APPEY — Cybersecurity' : 'SHREYA — Data Science'}
            </span>
            <h2 id="task-modal-title" className="mt-0.5 text-lg font-semibold text-white">
              {editingSession ? 'Edit Study Session' : 'Add Study Task'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
            aria-label="Close task form"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {formError && (
            <div className="rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">
              {formError}
            </div>
          )}

          {overlaps.length > 0 && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-lg border border-amber-500/40 bg-amber-500/10 px-3 py-2.5 text-xs text-amber-200"
            >
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
              <div>
                <p className="font-semibold">Time overlap detected</p>
                <p className="mt-0.5 text-amber-300/90">
                  This slot overlaps with{' '}
                  {overlaps
                    .map((o) => `${o.subject} (${o.startTime}–${o.endTime})`)
                    .join(', ')}
                  . Adjust the start or end time to avoid inflating daily study totals.
                </p>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">
                Date
              </label>
              <input
                type="date"
                required
                value={sessionDate}
                max={getLocalDateString()}
                onChange={(e) => setSessionDate(e.target.value)}
                className="w-full rounded-lg border border-slate-800 bg-[#060910] px-3 py-2 text-sm text-slate-100 focus:border-slate-600 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">
                Study Category
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as StudyCategory)}
                className="w-full rounded-lg border border-slate-800 bg-[#060910] px-3 py-2 text-sm text-slate-100 focus:border-slate-600 focus:outline-none"
              >
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">
                Subject *
              </label>
              <input
                type="text"
                required
                placeholder={isAparna ? 'e.g. Computer Networks' : 'e.g. SQL'}
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                className="w-full rounded-lg border border-slate-800 bg-[#060910] px-3 py-2 text-sm text-slate-100 placeholder:text-slate-600 focus:border-slate-600 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">
                Topic *
              </label>
              <input
                type="text"
                required
                placeholder={isAparna ? 'e.g. Subnetting & ACLs' : 'e.g. SQL Joins'}
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                className="w-full rounded-lg border border-slate-800 bg-[#060910] px-3 py-2 text-sm text-slate-100 placeholder:text-slate-600 focus:border-slate-600 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-300">
              Task Description
            </label>
            <input
              type="text"
              placeholder="What did you study or build in this session?"
              value={taskDescription}
              onChange={(e) => setTaskDescription(e.target.value)}
              className="w-full rounded-lg border border-slate-800 bg-[#060910] px-3 py-2 text-sm text-slate-100 placeholder:text-slate-600 focus:border-slate-600 focus:outline-none"
            />
          </div>

          {/* Start/End time + Auto duration */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">
                Start Time *
              </label>
              <input
                type="time"
                required
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                className="w-full rounded-lg border border-slate-800 bg-[#060910] px-3 py-2 font-mono text-sm text-slate-100 focus:border-slate-600 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">
                End Time *
              </label>
              <input
                type="time"
                required
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                className="w-full rounded-lg border border-slate-800 bg-[#060910] px-3 py-2 font-mono text-sm text-slate-100 focus:border-slate-600 focus:outline-none"
              />
            </div>
            <div className="flex flex-col justify-end">
              <div className="flex h-[38px] items-center gap-2 rounded-lg border border-slate-800 bg-slate-900/70 px-3 text-xs">
                <Clock className="h-3.5 w-3.5 text-slate-400" />
                <span className="text-slate-400">Duration:</span>
                <span
                  className={`font-semibold ${
                    durationMinutes > 0 ? 'text-slate-100' : 'text-rose-400'
                  }`}
                >
                  {durationMinutes > 0 ? formatDuration(durationMinutes) : 'Invalid'}
                </span>
              </div>
            </div>
          </div>

          {/* Optional Additional Info & Numeric Counts */}
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-300">
              Additional Information (optional)
            </label>
            <input
              type="text"
              placeholder="e.g. Revised Unit 3, Watched two lectures, Completed a practical"
              value={additionalInfo}
              onChange={(e) => setAdditionalInfo(e.target.value)}
              className="w-full rounded-lg border border-slate-800 bg-[#060910] px-3 py-2 text-sm text-slate-100 placeholder:text-slate-600 focus:border-slate-600 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-3 gap-2.5">
            <div>
              <label className="mb-1 block text-[11px] text-slate-400">
                Questions Attempted
              </label>
              <input
                type="number"
                min={0}
                placeholder="Optional"
                value={questionsAttempted}
                onChange={(e) => setQuestionsAttempted(e.target.value)}
                className="w-full rounded-lg border border-slate-800 bg-[#060910] px-2.5 py-1.5 text-sm text-slate-100 placeholder:text-slate-600 focus:border-slate-600 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] text-slate-400">
                Questions Solved
              </label>
              <input
                type="number"
                min={0}
                placeholder="Optional"
                value={questionsSolved}
                onChange={(e) => setQuestionsSolved(e.target.value)}
                className="w-full rounded-lg border border-slate-800 bg-[#060910] px-2.5 py-1.5 text-sm text-slate-100 placeholder:text-slate-600 focus:border-slate-600 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] text-slate-400">
                Problems Solved
              </label>
              <input
                type="number"
                min={0}
                placeholder="Optional"
                value={problemsSolved}
                onChange={(e) => setProblemsSolved(e.target.value)}
                className="w-full rounded-lg border border-slate-800 bg-[#060910] px-2.5 py-1.5 text-sm text-slate-100 placeholder:text-slate-600 focus:border-slate-600 focus:outline-none"
              />
            </div>
          </div>

          {/* Optional Goal Linking (only on new session if user has active personal goals) */}
          {!editingSession && availableGoals.length > 0 && (
            <div className="grid grid-cols-1 gap-3 rounded-lg border border-slate-800/80 bg-slate-900/40 p-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-[11px] font-medium text-slate-300">
                  Link to Personal Goal (optional)
                </label>
                <select
                  value={linkedGoalId}
                  onChange={(e) => setLinkedGoalId(e.target.value)}
                  className="w-full rounded-lg border border-slate-800 bg-[#060910] px-2.5 py-1.5 text-xs text-slate-100 focus:outline-none"
                >
                  <option value="">None</option>
                  {availableGoals.map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.title} ({g.currentProgress}/{g.targetValue} {g.unit})
                    </option>
                  ))}
                </select>
              </div>
              {linkedGoalId && (
                <div>
                  <label className="mb-1 block text-[11px] font-medium text-slate-300">
                    Progress to Add
                  </label>
                  <input
                    type="number"
                    min={0}
                    step="any"
                    placeholder="e.g. 10"
                    value={goalProgressIncrement}
                    onChange={(e) => setGoalProgressIncrement(e.target.value)}
                    className="w-full rounded-lg border border-slate-800 bg-[#060910] px-2.5 py-1.5 text-xs text-slate-100 focus:outline-none"
                  />
                </div>
              )}
            </div>
          )}

          <div className="flex items-center justify-end gap-2.5 border-t border-slate-800 pt-3">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-800 px-4 py-2 text-xs font-medium text-slate-300 hover:bg-slate-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className={`rounded-lg px-4 py-2 text-xs font-semibold text-slate-950 transition-opacity disabled:opacity-50 ${
                isAparna
                  ? 'bg-gradient-to-r from-cyan-400 to-blue-400 hover:opacity-90'
                  : 'bg-gradient-to-r from-purple-400 to-violet-400 hover:opacity-90'
              }`}
            >
              {submitting
                ? 'Saving...'
                : editingSession
                  ? 'Save Changes'
                  : 'Save Study Task'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
