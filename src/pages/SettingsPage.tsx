import React, { useState } from 'react';
import { Database, Download, FlaskConical, Trash2 } from 'lucide-react';
import { useDuo } from '../context/DuoContext';
import { computeParticipantAnalytics, getPresetDateBounds } from '../utils/analytics';
import { buildCsv, downloadCsv } from '../utils/csv';

export const SettingsPage: React.FC = () => {
  const {
    mode,
    activeParticipant,
    sessions,
    dailyStatuses,
    myGoals,
    preferences,
    trackingStartDate,
    updatePreferences,
    loadPreviewSampleData,
    clearLocalData,
  } = useDuo();

  const [startInput, setStartInput] = useState(preferences.trackingStartDate);
  const [targetMins, setTargetMins] = useState(String(preferences.dailyTargetMinutes));
  const [savedNotice, setSavedNotice] = useState(false);

  const handleSavePrefs = async (e: React.FormEvent) => {
    e.preventDefault();
    await updatePreferences({
      trackingStartDate: startInput,
      dailyTargetMinutes: Math.max(15, Number(targetMins) || 180),
    });
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2500);
  };

  const exportDailyCsv = () => {
    const headers = [
      'Participant',
      'Date',
      'Subject',
      'Topic',
      'Category',
      'Start Time',
      'End Time',
      'Duration (min)',
      'Questions Attempted',
      'Questions Solved',
      'Problems Solved',
      'Additional Info',
    ];
    const rows = sessions.map((s) => [
      s.participantKey,
      s.sessionDate,
      s.subject,
      s.topic,
      s.category,
      s.startTime,
      s.endTime,
      s.durationMinutes,
      s.questionsAttempted ?? '',
      s.questionsSolved ?? '',
      s.problemsSolved ?? '',
      s.additionalInfo,
    ]);
    downloadCsv('duo-daily-study-sessions.csv', buildCsv(headers, rows));
  };

  const exportWeeklyReport = () => {
    const bounds = getPresetDateBounds('all_time', trackingStartDate);
    const aStats = computeParticipantAnalytics('aparna', sessions, dailyStatuses, [], bounds);
    const sStats = computeParticipantAnalytics('shreya', sessions, dailyStatuses, [], bounds);
    const headers = ['Participant', 'Week', 'Study Hours', 'Study Minutes', 'Questions Solved'];
    const rows = [
      ...aStats.weeklySeries.map((w) => ['Aparna', w.week, w.hours, w.minutes, w.questions]),
      ...sStats.weeklySeries.map((w) => ['Shreya', w.week, w.hours, w.minutes, w.questions]),
    ];
    downloadCsv('duo-weekly-report.csv', buildCsv(headers, rows));
  };

  const exportMonthlyReport = () => {
    const bounds = getPresetDateBounds('all_time', trackingStartDate);
    const aStats = computeParticipantAnalytics('aparna', sessions, dailyStatuses, [], bounds);
    const sStats = computeParticipantAnalytics('shreya', sessions, dailyStatuses, [], bounds);
    const headers = ['Participant', 'Month', 'Study Hours', 'Study Minutes', 'Questions Solved'];
    const rows = [
      ...aStats.monthlySeries.map((m) => ['Aparna', m.month, m.hours, m.minutes, m.questions]),
      ...sStats.monthlySeries.map((m) => ['Shreya', m.month, m.hours, m.minutes, m.questions]),
    ];
    downloadCsv('duo-monthly-report.csv', buildCsv(headers, rows));
  };

  const exportGoalsCsv = () => {
    const headers = ['Title', 'Category', 'Status', 'Start Date', 'Target Date', 'Progress', 'Target', 'Unit'];
    const rows = myGoals.map((g) => [
      g.title,
      g.category,
      g.status,
      g.startDate,
      g.targetDate,
      g.currentProgress,
      g.targetValue,
      g.unit,
    ]);
    downloadCsv(`duo-${activeParticipant}-personal-goals.csv`, buildCsv(headers, rows));
  };

  const exportStudyHourStats = () => {
    const bounds = getPresetDateBounds('all_time', trackingStartDate);
    const aStats = computeParticipantAnalytics('aparna', sessions, dailyStatuses, [], bounds);
    const sStats = computeParticipantAnalytics('shreya', sessions, dailyStatuses, [], bounds);
    const headers = ['Participant', 'Subject', 'Hours', 'Minutes', 'Sessions'];
    const rows = [
      ...aStats.subjectSeries.map((sub) => ['Aparna', sub.subject, sub.hours, sub.minutes, sub.sessions]),
      ...sStats.subjectSeries.map((sub) => ['Shreya', sub.subject, sub.hours, sub.minutes, sub.sessions]),
    ];
    downloadCsv('duo-study-hour-statistics.csv', buildCsv(headers, rows));
  };

  const exportQuestionStats = () => {
    const headers = [
      'Participant',
      'Date',
      'Subject',
      'Questions Attempted',
      'Questions Solved',
      'Problems Solved',
    ];
    const rows = sessions
      .filter(
        (s) =>
          s.questionsAttempted !== null ||
          s.questionsSolved !== null ||
          s.problemsSolved !== null
      )
      .map((s) => [
        s.participantKey,
        s.sessionDate,
        s.subject,
        s.questionsAttempted ?? 0,
        s.questionsSolved ?? 0,
        s.problemsSolved ?? 0,
      ]);
    downloadCsv('duo-question-solving-statistics.csv', buildCsv(headers, rows));
  };

  return (
    <div className="mx-auto max-w-[1100px] space-y-6 px-4 py-6 sm:px-6">
      <div className="border-b border-slate-800 pb-4">
        <h1 className="text-2xl font-bold text-white">Settings, Exports & Sync</h1>
        <p className="mt-1 text-xs text-slate-400">
          Manage tracking preferences, export CSV reports, and configure Supabase Realtime synchronization.
        </p>
      </div>

      {/* Backend Connection Status */}
      <section className="rounded-xl border border-slate-800 bg-[#080d17] p-5">
        <div className="flex items-center gap-2">
          <Database className="h-4 w-4 text-cyan-400" />
          <h2 className="text-base font-semibold text-white">Database & Realtime Sync Mode</h2>
        </div>

        {mode === 'supabase' ? (
          <p className="mt-2 text-xs text-emerald-300">
            Connected to Supabase PostgreSQL + Auth + Row Level Security + Realtime channels.
          </p>
        ) : (
          <div className="mt-2 space-y-2 text-xs text-slate-300">
            <p>
              Currently running in <strong className="text-cyan-300">Local Sync Mode</strong>{' '}
              (persisted in <code className="font-mono">localStorage</code> with live cross-tab{' '}
              <code className="font-mono">BroadcastChannel</code> sync). Open DUO in two browser tabs
              (one as Aparna, one as Shreya) to test real-time updates immediately.
            </p>
            <div className="rounded-lg border border-slate-800 bg-[#060911] p-3 font-mono text-[11px] text-slate-400">
              <p className="text-slate-200">To enable multi-device Supabase Realtime + RLS:</p>
              <p className="mt-1">1. Run <code>supabase/schema.sql</code> in your Supabase SQL Editor.</p>
              <p>2. Copy <code>.env.example</code> to <code>.env</code> and set <code>VITE_SUPABASE_URL</code> &amp; <code>VITE_SUPABASE_ANON_KEY</code>.</p>
              <p>3. Restart the dev server and register Aparna &amp; Shreya accounts.</p>
            </div>
          </div>
        )}
      </section>

      {/* Tracking Preferences */}
      <section className="rounded-xl border border-slate-800 bg-[#080d17] p-5">
        <h2 className="text-base font-semibold text-white">Tracking Timeline Preferences</h2>
        <form onSubmit={handleSavePrefs} className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <label className="mb-1 block text-xs text-slate-400">Tracking Start Date</label>
            <input
              type="date"
              value={startInput}
              onChange={(e) => setStartInput(e.target.value)}
              className="w-full rounded-lg border border-slate-800 bg-[#060910] px-3 py-2 text-sm text-white"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-slate-400">Daily Target (minutes)</label>
            <input
              type="number"
              min={15}
              value={targetMins}
              onChange={(e) => setTargetMins(e.target.value)}
              className="w-full rounded-lg border border-slate-800 bg-[#060910] px-3 py-2 text-sm text-white"
            />
          </div>
          <div className="flex items-end gap-2">
            <button
              type="submit"
              className="rounded-lg bg-slate-100 px-4 py-2 text-xs font-semibold text-slate-950"
            >
              Save Preferences
            </button>
            {savedNotice && <span className="text-xs text-emerald-400">Saved</span>}
          </div>
        </form>
      </section>

      {/* CSV Exports */}
      <section className="rounded-xl border border-slate-800 bg-[#080d17] p-5">
        <h2 className="text-base font-semibold text-white">Data Export (CSV)</h2>
        <p className="mt-1 text-xs text-slate-400">
          Download structured spreadsheets of your study history, reports, goals, and statistics.
        </p>
        <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
          {[
            ['Daily Study History', exportDailyCsv],
            ['Weekly Study Report', exportWeeklyReport],
            ['Monthly Study Report', exportMonthlyReport],
            ['Personal Goals', exportGoalsCsv],
            ['Study-Hour Statistics', exportStudyHourStats],
            ['Question-Solving Statistics', exportQuestionStats],
          ].map(([label, handler]) => (
            <button
              key={label as string}
              type="button"
              onClick={handler as () => void}
              className="flex items-center justify-between rounded-lg border border-slate-800 bg-[#060911] px-4 py-3 text-xs font-medium text-slate-200 hover:border-slate-600 hover:text-white"
            >
              <span>{label as string}</span>
              <Download className="h-4 w-4 text-slate-400" />
            </button>
          ))}
        </div>
      </section>

      {/* Isolated Design Preview Data (Local Mode only) */}
      {mode === 'local' && (
        <section className="rounded-xl border border-slate-800 bg-[#080d17] p-5">
          <div className="flex items-center gap-2">
            <FlaskConical className="h-4 w-4 text-purple-400" />
            <h2 className="text-base font-semibold text-white">Design Preview Sample Data</h2>
          </div>
          <p className="mt-1 text-xs text-slate-400">
            Optional isolated sample records for visual previewing only. Never loaded in production
            Supabase deployments.
          </p>
          <div className="mt-4 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={loadPreviewSampleData}
              className="rounded-lg border border-purple-500/40 bg-purple-500/15 px-4 py-2 text-xs font-medium text-purple-200 hover:bg-purple-500/25"
            >
              Load Preview Sample Data
            </button>
            <button
              type="button"
              onClick={clearLocalData}
              className="inline-flex items-center gap-1.5 rounded-lg border border-rose-500/40 bg-rose-500/10 px-4 py-2 text-xs font-medium text-rose-300 hover:bg-rose-500/20"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>Clear All Local Records</span>
            </button>
          </div>
        </section>
      )}
    </div>
  );
};
