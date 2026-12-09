import React, { useMemo, useState } from 'react';
import { Ban, Download, Plus, RotateCcw } from 'lucide-react';
import { TaskModal } from '../components/TaskModal';
import { useDuo } from '../context/DuoContext';
import { ParticipantKey, StudySession } from '../types/duo';
import { buildCsv, downloadCsv } from '../utils/csv';
import { formatDisplayDate, formatDuration, formatTime12h, getLocalDateString } from '../utils/time';
import { buildParticipantTimeline } from '../utils/timeline';

export const DailyHistoryPage: React.FC = () => {
  const {
    mode,
    activeParticipant,
    sessions,
    dailyStatuses,
    trackingStartDate,
    markNoStudyDay,
    clearNoStudyDay,
  } = useDuo();

  const [viewMode, setViewMode] = useState<'both' | ParticipantKey>('both');
  const [stateFilter, setStateFilter] = useState<'all' | 'activity_recorded' | 'no_study' | 'no_entry'>('all');

  const [modalOpen, setModalOpen] = useState(false);
  const [modalKey, setModalKey] = useState<ParticipantKey>(activeParticipant);
  const [modalDate, setModalDate] = useState<string>('');
  const [editingSession, setEditingSession] = useState<StudySession | null>(null);

  const aparnaTimeline = useMemo(
    () =>
      buildParticipantTimeline(
        'aparna',
        sessions,
        dailyStatuses,
        trackingStartDate,
        undefined,
        'desc'
      ),
    [sessions, dailyStatuses, trackingStartDate]
  );

  const shreyaTimeline = useMemo(
    () =>
      buildParticipantTimeline(
        'shreya',
        sessions,
        dailyStatuses,
        trackingStartDate,
        undefined,
        'desc'
      ),
    [sessions, dailyStatuses, trackingStartDate]
  );

  const combinedRows = useMemo(() => {
    return aparnaTimeline
      .map((aDay, idx) => ({
        date: aDay.date,
        aparna: aDay,
        shreya: shreyaTimeline[idx],
      }))
      .filter((row) => {
        if (stateFilter === 'all') return true;
        if (viewMode === 'aparna') return row.aparna.state === stateFilter;
        if (viewMode === 'shreya') return row.shreya.state === stateFilter;
        return row.aparna.state === stateFilter || row.shreya.state === stateFilter;
      });
  }, [aparnaTimeline, shreyaTimeline, stateFilter, viewMode]);

  const handleExportHistoryCsv = () => {
    const headers = [
      'Date',
      'Aparna Status',
      'Aparna Total Minutes',
      'Aparna Tasks',
      'Shreya Status',
      'Shreya Total Minutes',
      'Shreya Tasks',
    ];
    const rows = combinedRows.map((r) => [
      r.date,
      r.aparna.state,
      r.aparna.totalMinutes,
      r.aparna.sessions.map((s) => `${s.subject}: ${s.topic} (${s.startTime}-${s.endTime})`).join(' | '),
      r.shreya.state,
      r.shreya.totalMinutes,
      r.shreya.sessions.map((s) => `${s.subject}: ${s.topic} (${s.startTime}-${s.endTime})`).join(' | '),
    ]);
    downloadCsv(`duo-daily-history-${getLocalDateString()}.csv`, buildCsv(headers, rows));
  };

  const renderStatePill = (state: 'activity_recorded' | 'no_study' | 'no_entry') => {
    if (state === 'activity_recorded') {
      return (
        <span className="inline-flex rounded border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 font-mono text-[10px] text-emerald-300">
          Activity Recorded
        </span>
      );
    }
    if (state === 'no_study') {
      return (
        <span className="inline-flex rounded border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 font-mono text-[10px] text-amber-300">
          No Study
        </span>
      );
    }
    return (
      <span className="inline-flex rounded border border-slate-700/80 bg-slate-900 px-2 py-0.5 font-mono text-[10px] text-slate-400">
        No Entry
      </span>
    );
  };

  const renderCell = (key: ParticipantKey, entry: typeof aparnaTimeline[number]) => {
    const canEdit = mode === 'local' || activeParticipant === key;
    const isAparna = key === 'aparna';

    return (
      <div className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            {renderStatePill(entry.state)}
            {entry.totalMinutes > 0 && (
              <span
                className={`font-mono text-xs font-semibold ${
                  isAparna ? 'text-cyan-300' : 'text-purple-300'
                }`}
              >
                {formatDuration(entry.totalMinutes)}
              </span>
            )}
          </div>
          {canEdit && (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  setModalKey(key);
                  setModalDate(entry.date);
                  setEditingSession(null);
                  setModalOpen(true);
                }}
                className="inline-flex items-center gap-1 rounded border border-slate-800 bg-slate-900 px-2 py-0.5 text-[11px] text-slate-300 hover:border-slate-600 hover:text-white"
              >
                <Plus className="h-3 w-3" />
                <span>Add</span>
              </button>
              {entry.state === 'no_entry' && (
                <button
                  type="button"
                  onClick={() => markNoStudyDay(key, entry.date)}
                  className="inline-flex items-center gap-1 rounded border border-slate-800 bg-slate-900 px-2 py-0.5 text-[11px] text-slate-400 hover:border-slate-600 hover:text-amber-300"
                >
                  <Ban className="h-3 w-3" />
                  <span>No Study</span>
                </button>
              )}
              {entry.state === 'no_study' && (
                <button
                  type="button"
                  onClick={() => clearNoStudyDay(key, entry.date)}
                  className="inline-flex items-center gap-1 rounded border border-slate-800 bg-slate-900 px-2 py-0.5 text-[11px] text-slate-400 hover:text-white"
                >
                  <RotateCcw className="h-3 w-3" />
                  <span>Clear</span>
                </button>
              )}
            </div>
          )}
        </div>

        {entry.sessions.length > 0 && (
          <ul className="space-y-1.5">
            {entry.sessions.map((s) => (
              <li
                key={s.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded border border-slate-800/80 bg-[#080d17] px-2.5 py-1.5 text-xs"
              >
                <div>
                  <span className="font-medium text-slate-100">{s.subject}</span>
                  <span className="mx-1.5 text-slate-600">•</span>
                  <span className="text-slate-300">{s.topic}</span>
                  {s.additionalInfo && (
                    <span className="ml-2 text-[11px] text-slate-400">({s.additionalInfo})</span>
                  )}
                </div>
                <div className="flex items-center gap-2 font-mono text-[11px] text-slate-400">
                  <span>
                    {formatTime12h(s.startTime)}–{formatTime12h(s.endTime)}
                  </span>
                  {canEdit && (
                    <button
                      type="button"
                      onClick={() => {
                        setModalKey(key);
                        setModalDate(s.sessionDate);
                        setEditingSession(s);
                        setModalOpen(true);
                      }}
                      className="text-slate-400 underline hover:text-white"
                    >
                      Edit
                    </button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}

        {entry.state === 'no_study' && entry.noStudyNote && (
          <p className="text-xs text-slate-400">{entry.noStudyNote}</p>
        )}
      </div>
    );
  };

  return (
    <div className="mx-auto max-w-[1440px] space-y-6 px-4 py-6 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-4">
        <div>
          <h1 className="text-xl font-bold text-white">Automatic Date-Wise History</h1>
          <p className="mt-1 text-xs text-slate-400">
            Continuous calendar timeline from {formatDisplayDate(trackingStartDate)} through today.
            Missing dates remain blank as &ldquo;No Entry&rdquo; and never count as study or rest days.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={viewMode}
            onChange={(e) => setViewMode(e.target.value as 'both' | ParticipantKey)}
            className="rounded-lg border border-slate-800 bg-[#0a0f18] px-3 py-1.5 text-xs text-slate-200 focus:outline-none"
          >
            <option value="both">Both Participants</option>
            <option value="aparna">Aparna Only</option>
            <option value="shreya">Shreya Only</option>
          </select>

          <select
            value={stateFilter}
            onChange={(e) =>
              setStateFilter(
                e.target.value as 'all' | 'activity_recorded' | 'no_study' | 'no_entry'
              )
            }
            className="rounded-lg border border-slate-800 bg-[#0a0f18] px-3 py-1.5 text-xs text-slate-200 focus:outline-none"
          >
            <option value="all">All Daily States</option>
            <option value="activity_recorded">Activity Recorded</option>
            <option value="no_study">No Study</option>
            <option value="no_entry">No Entry</option>
          </select>

          <button
            type="button"
            onClick={handleExportHistoryCsv}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-200 hover:border-slate-500 hover:text-white"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      <div className="overflow-x-auto rounded-xl border border-slate-800 bg-[#070b14]">
        <table className="w-full min-w-[760px] border-collapse text-left">
          <thead>
            <tr className="border-b border-slate-800 bg-[#0b101d] font-mono text-[11px] uppercase tracking-wider text-slate-400">
              <th className="w-44 border-r border-slate-800 px-4 py-3">Date</th>
              {(viewMode === 'both' || viewMode === 'aparna') && (
                <th className="border-r border-slate-800 px-4 py-3 text-cyan-300">
                  Aparna / Appey
                </th>
              )}
              {(viewMode === 'both' || viewMode === 'shreya') && (
                <th className="px-4 py-3 text-purple-300">Shreya</th>
              )}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/80">
            {combinedRows.map((row) => (
              <tr key={row.date} className="align-top hover:bg-slate-900/25">
                <td className="border-r border-slate-800/80 px-4 py-3.5 text-xs font-medium text-slate-200">
                  {formatDisplayDate(row.date)}
                </td>
                {(viewMode === 'both' || viewMode === 'aparna') && (
                  <td className="border-r border-slate-800/80 px-4 py-3.5">
                    {renderCell('aparna', row.aparna)}
                  </td>
                )}
                {(viewMode === 'both' || viewMode === 'shreya') && (
                  <td className="px-4 py-3.5">{renderCell('shreya', row.shreya)}</td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <TaskModal
        isOpen={modalOpen}
        participantKey={modalKey}
        initialDate={modalDate}
        editingSession={editingSession}
        onClose={() => setModalOpen(false)}
      />
    </div>
  );
};
