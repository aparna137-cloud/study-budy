import React, { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Award, CheckCircle2, Clock, Flame, HelpCircle } from 'lucide-react';
import { useDuo } from '../context/DuoContext';
import { computeParticipantAnalytics, getPresetDateBounds } from '../utils/analytics';
import { formatDuration } from '../utils/time';

type MetricCategory = 'duration' | 'questions' | 'active_days' | 'consistency';

export const LeaderboardPage: React.FC = () => {
  const { sessions, dailyStatuses, trackingStartDate } = useDuo();
  const [category, setCategory] = useState<MetricCategory>('duration');
  const [windowPreset, setWindowPreset] = useState<'this_week' | 'this_month' | 'all_time'>(
    'this_week'
  );

  const bounds = useMemo(
    () => getPresetDateBounds(windowPreset, trackingStartDate),
    [windowPreset, trackingStartDate]
  );

  const aparnaStats = useMemo(
    () => computeParticipantAnalytics('aparna', sessions, dailyStatuses, [], bounds),
    [sessions, dailyStatuses, bounds]
  );

  const shreyaStats = useMemo(
    () => computeParticipantAnalytics('shreya', sessions, dailyStatuses, [], bounds),
    [sessions, dailyStatuses, bounds]
  );

  const totalRangeDays = Math.max(1, aparnaStats.dailySeries.length);
  const aparnaConsistencyPct = Math.round(
    (aparnaStats.streaks.activeDays / totalRangeDays) * 100
  );
  const shreyaConsistencyPct = Math.round(
    (shreyaStats.streaks.activeDays / totalRangeDays) * 100
  );

  const getLeaderBanner = () => {
    if (category === 'duration') {
      if (aparnaStats.totalMinutes === 0 && shreyaStats.totalMinutes === 0) {
        return 'Start recording sessions to unlock live study duration comparison.';
      }
      if (aparnaStats.totalMinutes === shreyaStats.totalMinutes) {
        return 'Both Aparna and Shreya have logged equal study time!';
      }
      return aparnaStats.totalMinutes > shreyaStats.totalMinutes
        ? 'Aparna is leading in study hours.'
        : 'Shreya is leading in study hours.';
    }
    if (category === 'questions') {
      if (aparnaStats.totalQuestionsSolved === 0 && shreyaStats.totalQuestionsSolved === 0) {
        return 'No solved questions logged in this period yet.';
      }
      if (aparnaStats.totalQuestionsSolved === shreyaStats.totalQuestionsSolved) {
        return 'Both solved the exact same number of problems!';
      }
      return aparnaStats.totalQuestionsSolved > shreyaStats.totalQuestionsSolved
        ? 'Aparna solved more problems in this period.'
        : 'Shreya solved more problems in this period.';
    }
    if (category === 'active_days') {
      if (aparnaStats.streaks.activeDays === shreyaStats.streaks.activeDays) {
        return 'Both have equal active study days.';
      }
      return aparnaStats.streaks.activeDays > shreyaStats.streaks.activeDays
        ? 'Aparna leads in active study days.'
        : 'Shreya leads in active study days.';
    }
    if (aparnaConsistencyPct === shreyaConsistencyPct) {
      return 'Both maintain matching consistency and streak momentum!';
    }
    return aparnaConsistencyPct > shreyaConsistencyPct
      ? 'Aparna holds the higher consistency rate.'
      : 'Shreya holds the higher consistency rate.';
  };

  const chartData = [
    {
      metric: 'Study Hours',
      Aparna: Number((aparnaStats.totalMinutes / 60).toFixed(2)),
      Shreya: Number((shreyaStats.totalMinutes / 60).toFixed(2)),
    },
    {
      metric: 'Questions Solved',
      Aparna: aparnaStats.totalQuestionsSolved,
      Shreya: shreyaStats.totalQuestionsSolved,
    },
    {
      metric: 'Active Days',
      Aparna: aparnaStats.streaks.activeDays,
      Shreya: shreyaStats.streaks.activeDays,
    },
    {
      metric: 'Consistency %',
      Aparna: aparnaConsistencyPct,
      Shreya: shreyaConsistencyPct,
    },
  ];

  return (
    <div className="mx-auto max-w-[1360px] space-y-6 px-4 py-6 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-4">
        <div>
          <h1 className="text-2xl font-bold text-white">Shared Comparison & Leaderboard</h1>
          <p className="mt-1 text-xs text-slate-400">
            Motivating side-by-side comparison across multiple disciplines and study dimensions.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {(
            [
              ['this_week', 'Weekly'],
              ['this_month', 'Monthly'],
              ['all_time', 'All Time'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setWindowPreset(id)}
              className={`rounded-lg border px-3 py-1.5 text-xs font-medium ${
                windowPreset === id
                  ? 'border-slate-600 bg-slate-800 text-white'
                  : 'border-slate-800 bg-[#080c15] text-slate-400 hover:text-slate-200'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Category Selector */}
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        {(
          [
            ['duration', 'Study Duration', Clock],
            ['questions', 'Questions Solved', HelpCircle],
            ['active_days', 'Active Days', CheckCircle2],
            ['consistency', 'Consistency', Flame],
          ] as const
        ).map(([id, label, Icon]) => (
          <button
            key={id}
            type="button"
            onClick={() => setCategory(id)}
            className={`flex items-center justify-center gap-2 rounded-xl border px-4 py-3 text-xs font-semibold transition-all ${
              category === id
                ? 'border-slate-600 bg-slate-800/80 text-white'
                : 'border-slate-800 bg-[#080d17] text-slate-400 hover:text-slate-200'
            }`}
          >
            <Icon className="h-4 w-4" />
            <span>{label}</span>
          </button>
        ))}
      </div>

      {/* Friendly Leader Banner */}
      <div className="flex items-center gap-3 rounded-xl border border-slate-700/80 bg-gradient-to-r from-cyan-500/10 via-[#0a0f18] to-purple-500/10 px-5 py-4">
        <Award className="h-5 w-5 shrink-0 text-amber-300" />
        <p className="text-sm font-semibold text-white">{getLeaderBanner()}</p>
      </div>

      {/* Head-to-Head Cards */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="rounded-xl border border-cyan-500/30 bg-[#080d17] p-5">
          <p className="font-mono text-xs uppercase tracking-widest text-cyan-400">
            APARNA / APPEY — Cybersecurity
          </p>
          <div className="mt-4 grid grid-cols-2 gap-4 text-xs">
            <div>
              <span className="text-slate-400">Study Hours</span>
              <p className="mt-0.5 text-lg font-bold text-white">
                {formatDuration(aparnaStats.totalMinutes)}
              </p>
            </div>
            <div>
              <span className="text-slate-400">Questions Solved</span>
              <p className="mt-0.5 text-lg font-bold text-white">
                {aparnaStats.totalQuestionsSolved}
              </p>
            </div>
            <div>
              <span className="text-slate-400">Active Study Days</span>
              <p className="mt-0.5 text-lg font-bold text-white">
                {aparnaStats.streaks.activeDays}
              </p>
            </div>
            <div>
              <span className="text-slate-400">Consistency / Streak</span>
              <p className="mt-0.5 text-lg font-bold text-white">
                {aparnaConsistencyPct}% ({aparnaStats.streaks.currentStreak}d)
              </p>
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-purple-500/30 bg-[#080d17] p-5">
          <p className="font-mono text-xs uppercase tracking-widest text-purple-400">
            SHREYA — Data Science
          </p>
          <div className="mt-4 grid grid-cols-2 gap-4 text-xs">
            <div>
              <span className="text-slate-400">Study Hours</span>
              <p className="mt-0.5 text-lg font-bold text-white">
                {formatDuration(shreyaStats.totalMinutes)}
              </p>
            </div>
            <div>
              <span className="text-slate-400">Questions Solved</span>
              <p className="mt-0.5 text-lg font-bold text-white">
                {shreyaStats.totalQuestionsSolved}
              </p>
            </div>
            <div>
              <span className="text-slate-400">Active Study Days</span>
              <p className="mt-0.5 text-lg font-bold text-white">
                {shreyaStats.streaks.activeDays}
              </p>
            </div>
            <div>
              <span className="text-slate-400">Consistency / Streak</span>
              <p className="mt-0.5 text-lg font-bold text-white">
                {shreyaConsistencyPct}% ({shreyaStats.streaks.currentStreak}d)
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Multi-Metric Comparison Chart */}
      <div className="rounded-xl border border-slate-800 bg-[#080d17] p-5">
        <h2 className="text-sm font-semibold text-white">Multi-Dimension Comparison</h2>
        <div className="mt-4 h-72">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
              <XAxis dataKey="metric" stroke="#64748b" fontSize={11} />
              <YAxis stroke="#64748b" fontSize={11} />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#090e1a',
                  borderColor: '#334155',
                  fontSize: '12px',
                }}
              />
              <Legend />
              <Bar dataKey="Aparna" fill="#00d4ff" radius={[4, 4, 0, 0]} />
              <Bar dataKey="Shreya" fill="#a855f7" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
};
