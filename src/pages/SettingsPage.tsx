import React, { useState } from 'react';
import {
  CheckCircle2,
  Copy,
  Database,
  Download,
  FlaskConical,
  Link2,
  RefreshCw,
  Trash2,
  XCircle,
} from 'lucide-react';
import { useDuo } from '../context/DuoContext';
import { computeParticipantAnalytics, getPresetDateBounds } from '../utils/analytics';
import { buildCsv, downloadCsv } from '../utils/csv';

export const SettingsPage: React.FC = () => {
  const {
    mode,
    syncStatus,
    lastSyncAt,
    activeParticipant,
    profiles,
    sessions,
    dailyStatuses,
    myGoals,
    preferences,
    trackingStartDate,
    supabaseConfig,
    hasEnvConfig,
    connectSupabase,
    disconnectSupabase,
    refreshSync,
    testSupabaseSetup,
    updatePreferences,
    loadPreviewSampleData,
    clearLocalData,
  } = useDuo();

  const [startInput, setStartInput] = useState(preferences.trackingStartDate);
  const [targetMins, setTargetMins] = useState(String(preferences.dailyTargetMinutes));
  const [savedNotice, setSavedNotice] = useState(false);

  const [sbUrlInput, setSbUrlInput] = useState(supabaseConfig?.url ?? '');
  const [sbKeyInput, setSbKeyInput] = useState(supabaseConfig?.anonKey ?? '');
  const [connectError, setConnectError] = useState<string | null>(null);
  const [testResult, setTestResult] = useState<{ ok: boolean; details: string } | null>(null);
  const [testing, setTesting] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  const handleSavePrefs = async (e: React.FormEvent) => {
    e.preventDefault();
    await updatePreferences({
      trackingStartDate: startInput,
      dailyTargetMinutes: Math.max(15, Number(targetMins) || 180),
    });
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2500);
  };

  const handleConnectSupabase = (e: React.FormEvent) => {
    e.preventDefault();
    setConnectError(null);
    setTestResult(null);
    try {
      connectSupabase(sbUrlInput, sbKeyInput);
    } catch (err) {
      setConnectError(err instanceof Error ? err.message : 'Invalid Supabase configuration.');
    }
  };

  const handleTestConnection = async () => {
    setTesting(true);
    setTestResult(null);
    try {
      const res = await testSupabaseSetup();
      setTestResult(res);
    } finally {
      setTesting(false);
    }
  };

  const handleCopyInviteLink = async () => {
    if (!supabaseConfig) return;
    const url = new URL(window.location.href);
    url.searchParams.set('sbUrl', supabaseConfig.url);
    url.searchParams.set('sbKey', supabaseConfig.anonKey);
    await navigator.clipboard.writeText(url.toString());
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2500);
  };

  const aparnaConnected = !profiles.aparna.id.startsWith('local-');
  const shreyaConnected = !profiles.shreya.id.startsWith('local-');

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
    const headers = [
      'Title',
      'Category',
      'Status',
      'Start Date',
      'Target Date',
      'Progress',
      'Target',
      'Unit',
    ];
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
      ...aStats.subjectSeries.map((sub) => [
        'Aparna',
        sub.subject,
        sub.hours,
        sub.minutes,
        sub.sessions,
      ]),
      ...sStats.subjectSeries.map((sub) => [
        'Shreya',
        sub.subject,
        sub.hours,
        sub.minutes,
        sub.sessions,
      ]),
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
        <h1 className="text-2xl font-bold text-white">Settings, Exports &amp; Sync</h1>
        <p className="mt-1 text-xs text-slate-400">
          Manage tracking preferences, export CSV reports, and configure two-way live Supabase
          synchronization between Aparna &amp; Shreya.
        </p>
      </div>

      {/* Backend Connection Status & Live Two-Way Sync Setup */}
      <section className="space-y-4 rounded-xl border border-slate-800 bg-[#080d17] p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Database className="h-4 w-4 text-cyan-400" />
            <h2 className="text-base font-semibold text-white">
              Two-Way Live Sync Mode (Aparna ↔ Shreya)
            </h2>
          </div>

          <span
            className={`rounded-full border px-2.5 py-0.5 font-mono text-[11px] ${
              mode === 'supabase'
                ? 'border-emerald-500/35 bg-emerald-500/10 text-emerald-300'
                : 'border-amber-500/35 bg-amber-500/10 text-amber-300'
            }`}
          >
            {mode === 'supabase'
              ? `CLOUD SYNC (${syncStatus.toUpperCase()})`
              : 'LOCAL BROWSER ONLY'}
          </span>
        </div>

        {mode === 'supabase' ? (
          <div className="space-y-4 text-xs">
            <p className="text-emerald-300">
              Connected to Supabase PostgreSQL + Auth + Row Level Security + Realtime + auto-polling
              fallback.
              {lastSyncAt && (
                <span className="ml-2 text-slate-400">
                  Last synced: {new Date(lastSyncAt).toLocaleTimeString()}
                </span>
              )}
            </p>

            {/* Participant connection status */}
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <div className="flex items-center justify-between rounded-lg border border-slate-800 bg-[#060911] px-3 py-2.5">
                <span className="font-medium text-cyan-300">Aparna / Appey</span>
                <span
                  className={`font-mono text-[11px] ${
                    aparnaConnected ? 'text-emerald-300' : 'text-amber-300'
                  }`}
                >
                  {aparnaConnected ? 'Account Claimed ✓' : 'Waiting for sign-up'}
                </span>
              </div>
              <div className="flex items-center justify-between rounded-lg border border-slate-800 bg-[#060911] px-3 py-2.5">
                <span className="font-medium text-purple-300">Shreya</span>
                <span
                  className={`font-mono text-[11px] ${
                    shreyaConnected ? 'text-emerald-300' : 'text-amber-300'
                  }`}
                >
                  {shreyaConnected ? 'Account Claimed ✓' : 'Waiting for sign-up'}
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={refreshSync}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs font-medium text-slate-200 hover:border-slate-500 hover:text-white"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                <span>Sync Now</span>
              </button>

              <button
                type="button"
                onClick={handleTestConnection}
                disabled={testing}
                className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-500/40 bg-cyan-500/10 px-3 py-2 text-xs font-medium text-cyan-200 hover:bg-cyan-500/20 disabled:opacity-50"
              >
                <span>{testing ? 'Testing...' : 'Verify Schema & Realtime'}</span>
              </button>

              <button
                type="button"
                onClick={handleCopyInviteLink}
                className="inline-flex items-center gap-1.5 rounded-lg border border-purple-500/40 bg-purple-500/10 px-3 py-2 text-xs font-medium text-purple-200 hover:bg-purple-500/20"
              >
                {copiedLink ? <Copy className="h-3.5 w-3.5" /> : <Link2 className="h-3.5 w-3.5" />}
                <span>{copiedLink ? 'Invite Link Copied!' : 'Copy Friend Setup Link'}</span>
              </button>

              {!hasEnvConfig && (
                <button
                  type="button"
                  onClick={disconnectSupabase}
                  className="rounded-lg border border-rose-500/35 bg-rose-500/10 px-3 py-2 text-xs font-medium text-rose-300 hover:bg-rose-500/20"
                >
                  Disconnect Cloud Config
                </button>
              )}
            </div>
          </div>
        ) : (
          <div className="space-y-4 text-xs text-slate-300">
            <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-amber-200">
              <p className="font-semibold">Why can&apos;t Shreya and Aparna see each other yet?</p>
              <p className="mt-1 leading-relaxed text-amber-200/90">
                Without a shared Supabase database connected, DUO saves tasks only in your
                device&apos;s <code className="font-mono">localStorage</code> (which only syncs
                across tabs in the same browser). Connect a free Supabase project below so both of
                you sync live across laptops and phones.
              </p>
            </div>

            <div className="rounded-lg border border-slate-800 bg-[#060911] p-3 font-mono text-[11px] text-slate-400">
              <p className="text-slate-200">Quick 2-minute setup for live two-way sync:</p>
              <p className="mt-1">
                1. Create a free project at supabase.com and run <code>supabase/schema.sql</code>{' '}
                in its SQL Editor.
              </p>
              <p>
                2. Paste your Project URL and Anon Public Key below (or set them in{' '}
                <code>.env</code>).
              </p>
              <p>
                3. Click <strong>Copy Friend Setup Link</strong> and send it to your partner — then
                one signs in as Aparna and the other as Shreya.
              </p>
            </div>

            <form onSubmit={handleConnectSupabase} className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs text-slate-400">Supabase Project URL</label>
                <input
                  type="url"
                  required
                  placeholder="https://xxxxx.supabase.co"
                  value={sbUrlInput}
                  onChange={(e) => setSbUrlInput(e.target.value)}
                  className="w-full rounded-lg border border-slate-800 bg-[#060910] px-3 py-2 font-mono text-xs text-white focus:border-cyan-500/50 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-slate-400">
                  Supabase Anon Public Key
                </label>
                <input
                  type="text"
                  required
                  placeholder="eyJhbGciOi..."
                  value={sbKeyInput}
                  onChange={(e) => setSbKeyInput(e.target.value)}
                  className="w-full rounded-lg border border-slate-800 bg-[#060910] px-3 py-2 font-mono text-xs text-white focus:border-cyan-500/50 focus:outline-none"
                />
              </div>

              {connectError && (
                <div className="sm:col-span-2 rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">
                  {connectError}
                </div>
              )}

              <div className="sm:col-span-2 flex flex-wrap items-center gap-2.5">
                <button
                  type="submit"
                  className="rounded-lg bg-cyan-400 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-cyan-300"
                >
                  Connect Shared Supabase Sync
                </button>
              </div>
            </form>
          </div>
        )}

        {testResult && (
          <div
            className={`flex items-start gap-2 rounded-lg border px-3 py-2.5 text-xs ${
              testResult.ok
                ? 'border-emerald-500/35 bg-emerald-500/10 text-emerald-200'
                : 'border-rose-500/35 bg-rose-500/10 text-rose-200'
            }`}
          >
            {testResult.ok ? (
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
            ) : (
              <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
            )}
            <span>{testResult.details}</span>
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
