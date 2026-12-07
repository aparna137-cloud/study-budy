import React, { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useDuo } from '../context/DuoContext';
import { ParticipantKey } from '../types/duo';
import { formatDuration, getLocalDateString } from '../utils/time';
import { buildParticipantTimeline, computeStreaks } from '../utils/timeline';

export const CalendarPage: React.FC = () => {
  const { sessions, dailyStatuses, trackingStartDate } = useDuo();
  const today = getLocalDateString();
  const [monthCursor, setMonthCursor] = useState(() => ({
    year: Number(today.slice(0, 4)),
    month: Number(today.slice(5, 7)) - 1, // 0-indexed
  }));

  const monthStart = `${monthCursor.year}-${String(monthCursor.month + 1).padStart(2, '0')}-01`;
  const daysInMonth = new Date(monthCursor.year, monthCursor.month + 1, 0).getDate();
  const monthEnd = `${monthCursor.year}-${String(monthCursor.month + 1).padStart(2, '0')}-${String(
    daysInMonth
  ).padStart(2, '0')}`;
  const firstDayOffset = (new Date(monthCursor.year, monthCursor.month, 1).getDay() + 6) % 7; // Mon=0..Sun=6

  const monthLabel = new Date(monthCursor.year, monthCursor.month, 1).toLocaleDateString(
    'en-US',
    { month: 'long', year: 'numeric' }
  );

  const shiftMonth = (delta: number) => {
    const d = new Date(monthCursor.year, monthCursor.month + delta, 1);
    setMonthCursor({ year: d.getFullYear(), month: d.getMonth() });
  };

  const renderCalendarFor = (participantKey: ParticipantKey) => {
    const isAparna = participantKey === 'aparna';
    const fullTimelineAsc = buildParticipantTimeline(
      participantKey,
      sessions,
      dailyStatuses,
      trackingStartDate,
      today,
      'asc'
    );
    const overallStreaks = computeStreaks(fullTimelineAsc, today);

    const monthTimeline = buildParticipantTimeline(
      participantKey,
      sessions,
      dailyStatuses,
      monthStart,
      monthEnd,
      'asc'
    );

    const dayMap = new Map(monthTimeline.map((d) => [d.date, d]));

    return (
      <div
        className={`rounded-xl border bg-[#080d17] p-5 ${
          isAparna ? 'border-cyan-500/30' : 'border-purple-500/30'
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
          <div>
            <p
              className={`font-mono text-xs uppercase tracking-widest ${
                isAparna ? 'text-cyan-400' : 'text-purple-400'
              }`}
            >
              {isAparna ? 'APARNA / APPEY' : 'SHREYA'}
            </p>
            <h2 className="text-base font-semibold text-white">Consistency Heatmap</h2>
          </div>
          <div className="flex gap-3 text-right font-mono text-[11px]">
            <div>
              <span className="block text-slate-500">Current Streak</span>
              <span className="font-bold text-white">{overallStreaks.currentStreak}d</span>
            </div>
            <div>
              <span className="block text-slate-500">Longest Streak</span>
              <span className="font-bold text-white">{overallStreaks.longestStreak}d</span>
            </div>
          </div>
        </div>

        {/* Summary Counters */}
        <div className="mt-3 grid grid-cols-3 gap-2 text-center text-xs">
          <div className="rounded-lg border border-slate-800 bg-[#060911] p-2">
            <span className="block text-[10px] text-slate-400">Active Days</span>
            <span className="font-mono font-bold text-emerald-300">
              {overallStreaks.activeDays}
            </span>
          </div>
          <div className="rounded-lg border border-slate-800 bg-[#060911] p-2">
            <span className="block text-[10px] text-slate-400">Explicit No Study</span>
            <span className="font-mono font-bold text-amber-300">
              {overallStreaks.noStudyDays}
            </span>
          </div>
          <div className="rounded-lg border border-slate-800 bg-[#060911] p-2">
            <span className="block text-[10px] text-slate-400">No Entry</span>
            <span className="font-mono font-bold text-slate-400">
              {overallStreaks.noEntryDays}
            </span>
          </div>
        </div>

        {/* Weekday Headers */}
        <div className="mt-4 grid grid-cols-7 gap-1.5 text-center font-mono text-[10px] text-slate-500">
          {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => (
            <div key={d}>{d}</div>
          ))}
        </div>

        {/* Month Grid */}
        <div className="mt-1.5 grid grid-cols-7 gap-1.5">
          {Array.from({ length: firstDayOffset }).map((_, i) => (
            <div key={`pad-${i}`} className="h-12 rounded-md bg-transparent" />
          ))}
          {Array.from({ length: daysInMonth }).map((_, idx) => {
            const dayNum = idx + 1;
            const dateStr = `${monthCursor.year}-${String(monthCursor.month + 1).padStart(
              2,
              '0'
            )}-${String(dayNum).padStart(2, '0')}`;
            const entry = dayMap.get(dateStr);
            const isFuture = dateStr > today;

            let tileStyle = 'border-slate-800/80 bg-[#060911] text-slate-500';
            let tooltip = `${dateStr}: No Entry`;

            if (isFuture) {
              tileStyle = 'border-slate-900 bg-[#05070c] text-slate-700';
              tooltip = `${dateStr}: Upcoming`;
            } else if (entry?.state === 'activity_recorded') {
              const intensity =
                entry.totalMinutes >= 240
                  ? isAparna
                    ? 'border-cyan-400/70 bg-cyan-500/35 text-white'
                    : 'border-purple-400/70 bg-purple-500/35 text-white'
                  : entry.totalMinutes >= 120
                    ? isAparna
                      ? 'border-cyan-500/50 bg-cyan-500/20 text-cyan-100'
                      : 'border-purple-500/50 bg-purple-500/20 text-purple-100'
                    : isAparna
                      ? 'border-cyan-500/30 bg-cyan-500/10 text-cyan-200'
                      : 'border-purple-500/30 bg-purple-500/10 text-purple-200';
              tileStyle = intensity;
              tooltip = `${dateStr}: Activity Recorded (${formatDuration(entry.totalMinutes)})`;
            } else if (entry?.state === 'no_study') {
              tileStyle = 'border-amber-500/35 bg-amber-500/10 text-amber-300';
              tooltip = `${dateStr}: No Study (${entry.noStudyNote ?? 'Explicit rest day'})`;
            }

            return (
              <div
                key={dateStr}
                title={tooltip}
                className={`flex h-12 flex-col items-center justify-center rounded-md border text-xs transition-colors ${tileStyle}`}
              >
                <span className="font-mono text-[11px] font-medium">{dayNum}</span>
                {entry?.state === 'activity_recorded' && (
                  <span className="font-mono text-[9px] opacity-85">
                    {Math.round((entry.totalMinutes / 60) * 10) / 10}h
                  </span>
                )}
                {entry?.state === 'no_study' && (
                  <span className="font-mono text-[8px] uppercase">Rest</span>
                )}
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  return (
    <div className="mx-auto max-w-[1360px] space-y-6 px-4 py-6 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-4">
        <div>
          <h1 className="text-2xl font-bold text-white">Activity Calendar & Consistency</h1>
          <p className="mt-1 text-xs text-slate-400">
            Distinguishes Activity Recorded, Explicit No Study, and unrecorded No Entry days.
          </p>
        </div>

        <div className="flex items-center gap-2 rounded-lg border border-slate-800 bg-[#080d17] px-2 py-1">
          <button
            type="button"
            onClick={() => shiftMonth(-1)}
            aria-label="Previous month"
            className="rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <span className="min-w-[130px] text-center text-xs font-semibold text-white">
            {monthLabel}
          </span>
          <button
            type="button"
            onClick={() => shiftMonth(1)}
            aria-label="Next month"
            className="rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Legend */}
      <div className="flex flex-wrap items-center gap-4 text-[11px] text-slate-400">
        <span className="flex items-center gap-1.5">
          <span className="h-3 w-3 rounded border border-cyan-500/50 bg-cyan-500/25" />
          Activity Recorded (Aparna)
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-3 w-3 rounded border border-purple-500/50 bg-purple-500/25" />
          Activity Recorded (Shreya)
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-3 w-3 rounded border border-amber-500/40 bg-amber-500/15" />
          Explicit No Study
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-3 w-3 rounded border border-slate-800 bg-[#060911]" />
          No Entry (Blank)
        </span>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {useMemo(() => renderCalendarFor('aparna'), [sessions, dailyStatuses, monthCursor, trackingStartDate])}
        {useMemo(() => renderCalendarFor('shreya'), [sessions, dailyStatuses, monthCursor, trackingStartDate])}
      </div>
    </div>
  );
};
