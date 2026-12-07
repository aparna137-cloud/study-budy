import React, { useState } from 'react';
import {
  ArrowRight,
  Ban,
  Edit2,
  Plus,
  RotateCcw,
  Shield,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useDuo } from '../context/DuoContext';
import { DayTimelineEntry, ParticipantKey, StudySession } from '../types/duo';
import {
  formatDisplayDate,
  formatDuration,
  formatTime12h,
} from '../utils/time';
import { buildParticipantTimeline } from '../utils/timeline';

interface ParticipantColumnProps {
  participantKey: ParticipantKey;
  selectedDate: string;
  onAddTask: (participantKey: ParticipantKey, date: string) => void;
  onEditTask: (session: StudySession) => void;
  onOpenDetailedAnalysis: (participantKey: ParticipantKey) => void;
}

export const ParticipantColumn: React.FC<ParticipantColumnProps> = ({
  participantKey,
  selectedDate,
  onAddTask,
  onEditTask,
  onOpenDetailedAnalysis,
}) => {
  const {
    mode,
    profiles,
    sessions,
    dailyStatuses,
    trackingStartDate,
    activeParticipant,
    deleteStudySession,
    markNoStudyDay,
    clearNoStudyDay,
  } = useDuo();

  const [showTimelineRows, setShowTimelineRows] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const profile = profiles[participantKey];
  const isAparna = participantKey === 'aparna';

  // In Supabase mode, only the signed-in owner can mutate their own side; in Local mode, user can click either + Add Task or switch freely
  const canEditSide = mode === 'local' || activeParticipant === participantKey;

  const timelineDesc = buildParticipantTimeline(
    participantKey,
    sessions,
    dailyStatuses,
    trackingStartDate,
    selectedDate > new Date().toISOString().slice(0, 10)
      ? selectedDate
      : undefined,
    'desc'
  );

  const selectedDayEntry: DayTimelineEntry =
    timelineDesc.find((d) => d.date === selectedDate) ?? {
      date: selectedDate,
      state: 'no_entry',
      sessions: [],
      totalMinutes: 0,
      questionsSolvedTotal: 0,
      problemsSolvedTotal: 0,
      noStudyNote: null,
    };

  const recentOtherDays = timelineDesc.filter((d) => d.date !== selectedDate).slice(0, 14);
  const displayedDays = showTimelineRows
    ? [selectedDayEntry, ...recentOtherDays]
    : [selectedDayEntry];

  const renderAdditionalDetails = (session: StudySession) => {
    const metrics: string[] = [];
    if (session.problemsSolved !== null) metrics.push(`${session.problemsSolved} problems solved`);
    if (session.questionsSolved !== null) metrics.push(`${session.questionsSolved} questions solved`);
    if (session.questionsAttempted !== null)
      metrics.push(`${session.questionsAttempted} attempted`);

    return (
      <div className="space-y-1">
        {session.additionalInfo && (
          <p className="text-xs leading-relaxed text-slate-200">{session.additionalInfo}</p>
        )}
        {metrics.length > 0 && (
          <div className="flex flex-wrap gap-1">
            {metrics.map((m) => (
              <span
                key={m}
                className={`inline-block rounded px-1.5 py-0.5 font-mono text-[10px] ${
                  isAparna
                    ? 'bg-cyan-500/10 text-cyan-300'
                    : 'bg-purple-500/10 text-purple-300'
                }`}
              >
                {m}
              </span>
            ))}
          </div>
        )}
        {!session.additionalInfo && metrics.length === 0 && (
          <span className="text-[11px] text-slate-600">—</span>
        )}
      </div>
    );
  };

  return (
    <section
      data-testid={`participant-area-${participantKey}`}
      className={`relative flex min-h-[calc(100vh-58px)] flex-col px-4 py-6 sm:px-6 lg:px-8 ${
        isAparna ? 'motif-cyber' : 'motif-datascience'
      }`}
    >
      {/* Top Participant Header — padded away from center on lg+ so central circle never overlaps text */}
      <div
        className={`mb-6 flex flex-col gap-4 ${
          isAparna ? 'lg:items-start lg:pr-40' : 'lg:items-end lg:pl-40 lg:text-right'
        }`}
      >
        <div
          className={`flex flex-wrap items-center gap-2.5 ${
            isAparna ? '' : 'lg:flex-row-reverse'
          }`}
        >
          <span
            className={`inline-flex h-8 w-8 items-center justify-center rounded-lg border ${
              isAparna
                ? 'border-cyan-500/30 bg-cyan-500/10 text-cyan-400'
                : 'border-purple-500/30 bg-purple-500/10 text-purple-400'
            }`}
          >
            {isAparna ? <Shield className="h-4 w-4" /> : <Sparkles className="h-4 w-4" />}
          </span>
          <div>
            <h1 className="text-xl font-bold tracking-wide text-white sm:text-2xl">
              {profile.displayName}
            </h1>
            <p
              className={`font-mono text-xs uppercase tracking-widest ${
                isAparna ? 'text-cyan-400/90' : 'text-purple-400/90'
              }`}
            >
              {profile.discipline}
            </p>
          </div>
        </div>

        {/* Total time studied today (selected date) */}
        <div
          className={`flex flex-wrap items-baseline gap-2 border-l-2 pl-3 ${
            isAparna
              ? 'border-cyan-400/70'
              : 'border-purple-400/70 lg:border-l-0 lg:border-r-2 lg:pl-0 lg:pr-3'
          }`}
        >
          <span className="text-xs uppercase tracking-wider text-slate-400">
            Total time studied today:
          </span>
          <span
            data-testid={`total-time-${participantKey}`}
            className={`text-lg font-bold ${isAparna ? 'text-cyan-300' : 'text-purple-300'}`}
          >
            {formatDuration(selectedDayEntry.totalMinutes)}
          </span>
        </div>

        {/* Independent + Add Task Button & More Detailed Analysis Link */}
        <div
          className={`flex flex-wrap items-center gap-2.5 ${
            isAparna ? '' : 'lg:justify-end'
          }`}
        >
          {canEditSide && (
            <button
              type="button"
              data-testid={`add-task-btn-${participantKey}`}
              onClick={() => onAddTask(participantKey, selectedDate)}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3.5 py-2 text-xs font-semibold transition-all ${
                isAparna
                  ? 'border-cyan-500/40 bg-cyan-500/15 text-cyan-200 hover:bg-cyan-500/25'
                  : 'border-purple-500/40 bg-purple-500/15 text-purple-200 hover:bg-purple-500/25'
              }`}
            >
              <Plus className="h-4 w-4" />
              <span>Add Task</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => onOpenDetailedAnalysis(participantKey)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700/80 bg-slate-900/70 px-3 py-2 text-xs font-medium text-slate-200 transition-colors hover:border-slate-500 hover:text-white"
          >
            <span>MORE DETAILED ANALYSIS</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Log Controls */}
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
        <span className="font-mono uppercase tracking-wider">
          Structured Activity Record
        </span>
        <div className="flex items-center gap-2">
          {canEditSide && selectedDayEntry.state === 'no_entry' && (
            <button
              type="button"
              onClick={() => markNoStudyDay(participantKey, selectedDate)}
              className="inline-flex items-center gap-1 rounded border border-slate-800 bg-slate-900/60 px-2 py-0.5 text-[11px] text-slate-300 hover:border-slate-700 hover:text-white"
            >
              <Ban className="h-3 w-3 text-slate-400" />
              <span>Mark No Study</span>
            </button>
          )}
          {canEditSide && selectedDayEntry.state === 'no_study' && (
            <button
              type="button"
              onClick={() => clearNoStudyDay(participantKey, selectedDate)}
              className="inline-flex items-center gap-1 rounded border border-slate-800 bg-slate-900/60 px-2 py-0.5 text-[11px] text-slate-300 hover:border-slate-700 hover:text-white"
            >
              <RotateCcw className="h-3 w-3 text-slate-400" />
              <span>Clear No Study</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setShowTimelineRows((v) => !v)}
            className="rounded border border-slate-800 bg-slate-900/60 px-2 py-0.5 text-[11px] text-slate-300 hover:border-slate-700 hover:text-white"
          >
            {showTimelineRows ? 'Selected Date Only' : 'Show Recent Dates'}
          </button>
        </div>
      </div>

      {/* Continuous 4-Field Structured Activity Log (matches the 4-column sketch, NOT floating cards) */}
      <div className="flex-1 overflow-x-auto rounded-lg border border-slate-800/90 bg-[#070b14]/85">
        <div className="min-w-[640px]">
          {/* Column Headers */}
          <div className="grid grid-cols-12 border-b border-slate-800 bg-[#0b101d]/90 font-mono text-[10px] font-semibold uppercase tracking-widest text-slate-400">
            <div className="col-span-2 border-r border-slate-800/90 px-3 py-2.5">
              DATE
            </div>
            <div className="col-span-5 border-r border-slate-800/90 px-3 py-2.5">
              TASK / STUDY DONE ON
            </div>
            <div className="col-span-2 border-r border-slate-800/90 px-3 py-2.5">
              TIME SLOT OF TASK
            </div>
            <div className="col-span-3 px-3 py-2.5">ADDITIONAL INFORMATION</div>
          </div>

          {/* Structured Activity Rows */}
          <div className="divide-y divide-slate-800/70">
            {displayedDays.map((day) => {
              if (day.state === 'activity_recorded') {
                return day.sessions.map((session, idx) => (
                  <div
                    key={session.id}
                    className="group grid grid-cols-12 transition-colors hover:bg-slate-900/40"
                  >
                    {/* Field 1: DATE */}
                    <div className="col-span-2 border-r border-slate-800/80 px-3 py-3 text-xs">
                      {idx === 0 ? (
                        <div>
                          <p className="font-medium text-slate-200">
                            {formatDisplayDate(day.date)}
                          </p>
                          <span
                            className={`mt-1 inline-block rounded px-1.5 py-0.5 font-mono text-[9px] uppercase ${
                              isAparna
                                ? 'bg-cyan-500/10 text-cyan-300'
                                : 'bg-purple-500/10 text-purple-300'
                            }`}
                          >
                            {day.sessions.length}{' '}
                            {day.sessions.length === 1 ? 'task' : 'tasks'}
                          </span>
                        </div>
                      ) : (
                        <span className="font-mono text-[10px] text-slate-600">↳</span>
                      )}
                    </div>

                    {/* Field 2: TASK / STUDY DONE ON */}
                    <div className="col-span-5 border-r border-slate-800/80 px-3 py-3">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-xs font-semibold text-white">
                          {session.subject}
                        </span>
                        <span className="text-slate-600">•</span>
                        <span className="text-xs font-medium text-slate-200">
                          {session.topic}
                        </span>
                        <span className="rounded border border-slate-700/80 bg-slate-900 px-1.5 py-0.5 text-[10px] text-slate-400">
                          {session.category}
                        </span>
                      </div>
                      {session.taskDescription && (
                        <p className="mt-1 text-xs leading-relaxed text-slate-400">
                          {session.taskDescription}
                        </p>
                      )}
                    </div>

                    {/* Field 3: TIME SLOT OF TASK */}
                    <div className="col-span-2 border-r border-slate-800/80 px-3 py-3">
                      <p className="font-mono text-[11px] text-slate-200">
                        {formatTime12h(session.startTime)} – {formatTime12h(session.endTime)}
                      </p>
                      <p
                        className={`mt-1 font-mono text-[11px] font-medium ${
                          isAparna ? 'text-cyan-300' : 'text-purple-300'
                        }`}
                      >
                        {formatDuration(session.durationMinutes)}
                      </p>
                    </div>

                    {/* Field 4: ADDITIONAL INFORMATION */}
                    <div className="col-span-3 flex items-start justify-between gap-2 px-3 py-3">
                      <div className="min-w-0 flex-1">{renderAdditionalDetails(session)}</div>

                      {canEditSide && (
                        <div className="flex shrink-0 items-center gap-1 opacity-70 transition-opacity group-hover:opacity-100">
                          <button
                            type="button"
                            onClick={() => onEditTask(session)}
                            aria-label={`Edit ${session.subject}`}
                            className="rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
                          >
                            <Edit2 className="h-3.5 w-3.5" />
                          </button>

                          {confirmDeleteId === session.id ? (
                            <div className="flex items-center gap-1 rounded border border-rose-500/40 bg-rose-500/10 px-1.5 py-0.5">
                              <button
                                type="button"
                                onClick={() => {
                                  deleteStudySession(session.id);
                                  setConfirmDeleteId(null);
                                }}
                                className="text-[10px] font-semibold text-rose-300 hover:text-rose-200"
                              >
                                Confirm
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(null)}
                                className="text-[10px] text-slate-400 hover:text-white"
                              >
                                Cancel
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(session.id)}
                              aria-label={`Delete ${session.subject}`}
                              className="rounded p-1 text-slate-400 hover:bg-rose-500/10 hover:text-rose-300"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                ));
              }

              // State B: NO STUDY (explicitly marked)
              if (day.state === 'no_study') {
                return (
                  <div
                    key={day.date}
                    className="grid grid-cols-12 bg-slate-900/20 text-slate-400"
                  >
                    <div className="col-span-2 border-r border-slate-800/80 px-3 py-3 text-xs">
                      <p className="font-medium text-slate-300">{formatDisplayDate(day.date)}</p>
                    </div>
                    <div className="col-span-5 border-r border-slate-800/80 px-3 py-3">
                      <span className="inline-flex items-center gap-1.5 rounded border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 font-mono text-[11px] text-amber-300">
                        No Study
                      </span>
                    </div>
                    <div className="col-span-2 border-r border-slate-800/80 px-3 py-3 text-xs text-slate-600">
                      —
                    </div>
                    <div className="col-span-3 flex items-center justify-between px-3 py-3 text-xs text-slate-400">
                      <span>{day.noStudyNote}</span>
                      {canEditSide && (
                        <button
                          type="button"
                          onClick={() => onAddTask(participantKey, day.date)}
                          className="text-[11px] text-slate-400 underline hover:text-white"
                        >
                          Add Task
                        </button>
                      )}
                    </div>
                  </div>
                );
              }

              // State C: NO ENTRY (keep fields blank with subtle "No Entry" indicator)
              return (
                <div key={day.date} className="grid grid-cols-12 text-slate-500">
                  <div className="col-span-2 border-r border-slate-800/80 px-3 py-4 text-xs">
                    <p className="font-medium text-slate-300">{formatDisplayDate(day.date)}</p>
                    <span className="mt-1 inline-block font-mono text-[10px] text-slate-500">
                      No Entry
                    </span>
                  </div>
                  <div className="col-span-5 flex items-center justify-between border-r border-slate-800/80 px-3 py-4">
                    <span className="text-xs italic text-slate-600">
                      No Entry recorded for this date
                    </span>
                    {canEditSide && (
                      <button
                        type="button"
                        onClick={() => onAddTask(participantKey, day.date)}
                        className="rounded border border-slate-800 px-2 py-1 text-[11px] text-slate-400 hover:border-slate-700 hover:text-slate-200"
                      >
                        + Log Session
                      </button>
                    )}
                  </div>
                  <div className="col-span-2 border-r border-slate-800/80 px-3 py-4" />
                  <div className="col-span-3 px-3 py-4" />
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
};
