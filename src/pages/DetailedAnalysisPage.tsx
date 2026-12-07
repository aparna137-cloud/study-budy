import React, { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ArrowLeft, Lock } from 'lucide-react';
import { useDuo } from '../context/DuoContext';
import { ParticipantKey } from '../types/duo';
import {
  computeParticipantAnalytics,
  DateRangePreset,
  getPresetDateBounds,
} from '../utils/analytics';
import { formatDisplayDate, formatDuration, getLocalDateString } from '../utils/time';

interface DetailedAnalysisPageProps {
  requestedParticipant: ParticipantKey;
  onBackHome: () => void;
}

const GOAL_PIE_COLORS = ['#10b981', '#00d4ff', '#64748b', '#f59e0b'];

export const DetailedAnalysisPage: React.FC<DetailedAnalysisPageProps> = ({
  requestedParticipant,
  onBackHome,
}) => {
  const {
    mode,
    activeParticipant,
    profiles,
    sessions,
    dailyStatuses,
    myGoals,
    trackingStartDate,
    switchLocalParticipant,
  } = useDuo();

  const [preset, setPreset] = useState<DateRangePreset>('this_month');
  const [customStart, setCustomStart] = useState(trackingStartDate);
  const [customEnd, setCustomEnd] = useState(getLocalDateString());

  // Strict privacy enforcement: each participant's detailed analytics are private to them
  const isAuthorized = activeParticipant === requestedParticipant;
  const isAparna = requestedParticipant === 'aparna';
  const accentColor = isAparna ? '#00d4ff' : '#a855f7';
  const secondaryColor = isAparna ? '#3b82f6' : '#8b5cf6';

  const bounds = useMemo(
    () => getPresetDateBounds(preset, trackingStartDate, customStart, customEnd),
    [preset, trackingStartDate, customStart, customEnd]
  );

  const analytics = useMemo(
    () =>
      computeParticipantAnalytics(
        requestedParticipant,
        sessions,
        dailyStatuses,
        isAuthorized ? myGoals : [],
        bounds
      ),
    [requestedParticipant, sessions, dailyStatuses, isAuthorized, myGoals, bounds]
  );

  if (!isAuthorized) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center">
        <div className="rounded-2xl border border-slate-800 bg-[#080d17] p-8">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-slate-700 bg-slate-900 text-slate-300">
            <Lock className="h-5 w-5" />
          </div>
          <h1 className="mt-4 text-xl font-bold text-white">
            Private Analytics — {profiles[requestedParticipant].displayName}
          </h1>
          <p className="mt-2 text-xs leading-relaxed text-slate-400">
            Each participant&apos;s Detailed Analysis (study trends, private goal metrics, and
            productivity insights) is private to them.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={onBackHome}
              className="rounded-lg border border-slate-700 px-4 py-2 text-xs font-medium text-slate-200 hover:bg-slate-800"
            >
              Back to Homepage
            </button>
            {mode === 'local' && (
              <button
                type="button"
                onClick={() => switchLocalParticipant(requestedParticipant)}
                className="rounded-lg bg-slate-100 px-4 py-2 text-xs font-semibold text-slate-950"
              >
                Switch Active Profile to {isAparna ? 'Aparna' : 'Shreya'}
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  const hasSessions = analytics.sessionCount > 0;
  const hasQuestions = analytics.totalQuestionsSolved > 0;
  const hasGoals = analytics.userGoals.length > 0;

  return (
    <div className="mx-auto max-w-[1440px] space-y-6 px-4 py-6 sm:px-6">
      {/* Header & Date Filters */}
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-800 pb-4">
        <div>
          <button
            type="button"
            onClick={onBackHome}
            className="mb-2 inline-flex items-center gap-1 text-xs text-slate-400 hover:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to Homepage</span>
          </button>
          <div className="flex items-center gap-2">
            <span
              className={`font-mono text-xs uppercase tracking-widest ${
                isAparna ? 'text-cyan-400' : 'text-purple-400'
              }`}
            >
              {profiles[requestedParticipant].displayName} — Private Analytics
            </span>
          </div>
          <h1 className="mt-1 text-2xl font-bold text-white">Detailed Study Analysis</h1>
          <p className="mt-0.5 text-xs text-slate-400">
            Range: {formatDisplayDate(bounds.startDate)} – {formatDisplayDate(bounds.endDate)}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {(
            [
              ['today', 'Today'],
              ['this_week', 'This Week'],
              ['this_month', 'This Month'],
              ['last_month', 'Last Month'],
              ['all_time', 'All Time'],
              ['custom', 'Custom'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setPreset(id)}
              className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                preset === id
                  ? 'border-slate-600 bg-slate-800 text-white'
                  : 'border-slate-800 bg-[#080c15] text-slate-400 hover:text-slate-200'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {preset === 'custom' && (
        <div className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-800 bg-[#080d17] p-3 text-xs">
          <label className="flex items-center gap-2 text-slate-300">
            <span>From:</span>
            <input
              type="date"
              value={customStart}
              onChange={(e) => setCustomStart(e.target.value)}
              className="rounded border border-slate-700 bg-[#060910] px-2 py-1 text-slate-100"
            />
          </label>
          <label className="flex items-center gap-2 text-slate-300">
            <span>To:</span>
            <input
              type="date"
              value={customEnd}
              onChange={(e) => setCustomEnd(e.target.value)}
              className="rounded border border-slate-700 bg-[#060910] px-2 py-1 text-slate-100"
            />
          </label>
        </div>
      )}

      {/* D & E: Productivity & Performance Summary Metrics */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <div className="rounded-xl border border-slate-800 bg-[#080d17] p-4">
          <p className="text-[11px] text-slate-400">Total Study Time</p>
          <p className="mt-1 text-lg font-bold text-white">
            {formatDuration(analytics.totalMinutes)}
          </p>
        </div>
        <div className="rounded-xl border border-slate-800 bg-[#080d17] p-4">
          <p className="text-[11px] text-slate-400">Avg / Active Day</p>
          <p className="mt-1 text-lg font-bold text-white">
            {analytics.streaks.activeDays > 0
              ? formatDuration(analytics.averageMinutesPerActiveDay)
              : '—'}
          </p>
        </div>
        <div className="rounded-xl border border-slate-800 bg-[#080d17] p-4">
          <p className="text-[11px] text-slate-400">Active Study Days</p>
          <p className="mt-1 text-lg font-bold text-white">
            {analytics.streaks.activeDays}
          </p>
        </div>
        <div className="rounded-xl border border-slate-800 bg-[#080d17] p-4">
          <p className="text-[11px] text-slate-400">Current / Best Streak</p>
          <p className="mt-1 text-lg font-bold text-white">
            {analytics.streaks.currentStreak}d / {analytics.streaks.longestStreak}d
          </p>
        </div>
        <div className="rounded-xl border border-slate-800 bg-[#080d17] p-4">
          <p className="text-[11px] text-slate-400">Most Productive Day</p>
          <p className="mt-1 text-sm font-semibold text-white">
            {analytics.bestDay
              ? `${analytics.bestDay.date} (${formatDuration(analytics.bestDay.minutes)})`
              : 'No data'}
          </p>
        </div>
        <div className="rounded-xl border border-slate-800 bg-[#080d17] p-4">
          <p className="text-[11px] text-slate-400">Top Subject</p>
          <p className="mt-1 truncate text-sm font-semibold text-white">
            {analytics.mostProductiveSubject
              ? `${analytics.mostProductiveSubject.subject} (${formatDuration(
                  analytics.mostProductiveSubject.minutes
                )})`
              : 'No data'}
          </p>
        </div>
      </div>

      {/* Performance Comparison Strip */}
      <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
        <div className="rounded-xl border border-slate-800 bg-[#080d17] p-4">
          <p className="text-xs text-slate-400">Questions / Problems Solved</p>
          <p className="mt-1 text-xl font-bold text-white">
            {analytics.totalQuestionsSolved}
          </p>
          <p className="mt-0.5 text-[11px] text-slate-500">
            Attempted: {analytics.totalQuestionsAttempted}
          </p>
        </div>
        <div className="rounded-xl border border-slate-800 bg-[#080d17] p-4">
          <p className="text-xs text-slate-400">Average Goal Completion</p>
          <p className="mt-1 text-xl font-bold text-white">
            {analytics.averageGoalCompletionPct !== null
              ? `${analytics.averageGoalCompletionPct}%`
              : 'No goals yet'}
          </p>
          <p className="mt-0.5 text-[11px] text-slate-500">
            Target vs actual across {analytics.userGoals.length} personal goals
          </p>
        </div>
        <div className="rounded-xl border border-slate-800 bg-[#080d17] p-4">
          <p className="text-xs text-slate-400">Period Improvement</p>
          <p className="mt-1 text-sm font-semibold text-white">
            Weekly:{' '}
            {analytics.weeklyImprovementPct !== null
              ? `${analytics.weeklyImprovementPct >= 0 ? '+' : ''}${analytics.weeklyImprovementPct}%`
              : 'Insufficient history'}
            {' • '}
            Monthly:{' '}
            {analytics.monthlyImprovementPct !== null
              ? `${analytics.monthlyImprovementPct >= 0 ? '+' : ''}${analytics.monthlyImprovementPct}%`
              : 'Insufficient history'}
          </p>
        </div>
      </div>

      {/* A. STUDY TIME ANALYSIS */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-slate-800 bg-[#080d17] p-5">
          <h2 className="text-sm font-semibold text-white">
            Daily Study Time Trend (Hours)
          </h2>
          {!hasSessions ? (
            <EmptyChartState message="No study sessions recorded in this date range." />
          ) : (
            <div className="mt-4 h-64">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={analytics.dailySeries}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                  <XAxis dataKey="label" stroke="#64748b" fontSize={11} />
                  <YAxis stroke="#64748b" fontSize={11} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#090e1a',
                      borderColor: '#334155',
                      fontSize: '12px',
                    }}
                  />
                  <Line
                    type="monotone"
                    dataKey="hours"
                    name="Hours"
                    stroke={accentColor}
                    strokeWidth={2}
                    dot={{ r: 3, fill: accentColor }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="rounded-xl border border-slate-800 bg-[#080d17] p-5">
          <h2 className="text-sm font-semibold text-white">
            Subject-Wise Study Duration (Hours)
          </h2>
          {!hasSessions ? (
            <EmptyChartState message="Add study sessions to inspect subject distribution." />
          ) : (
            <div className="mt-4 h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={analytics.subjectSeries}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                  <XAxis dataKey="subject" stroke="#64748b" fontSize={11} />
                  <YAxis stroke="#64748b" fontSize={11} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#090e1a',
                      borderColor: '#334155',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="hours" name="Hours" fill={accentColor} radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      {/* Weekly & Monthly Study Hours */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-slate-800 bg-[#080d17] p-5">
          <h2 className="text-sm font-semibold text-white">Weekly Study Hours</h2>
          {analytics.weeklySeries.length === 0 ? (
            <EmptyChartState message="No weekly study totals for this filter." />
          ) : (
            <div className="mt-4 h-56">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={analytics.weeklySeries}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                  <XAxis dataKey="week" stroke="#64748b" fontSize={11} />
                  <YAxis stroke="#64748b" fontSize={11} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#090e1a',
                      borderColor: '#334155',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="hours" name="Hours" fill={secondaryColor} radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="rounded-xl border border-slate-800 bg-[#080d17] p-5">
          <h2 className="text-sm font-semibold text-white">Monthly Study Hours</h2>
          {analytics.monthlySeries.length === 0 ? (
            <EmptyChartState message="No monthly study totals for this filter." />
          ) : (
            <div className="mt-4 h-56">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={analytics.monthlySeries}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                  <XAxis dataKey="month" stroke="#64748b" fontSize={11} />
                  <YAxis stroke="#64748b" fontSize={11} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#090e1a',
                      borderColor: '#334155',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="hours" name="Hours" fill={accentColor} radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      {/* B. QUESTION-SOLVING & C. GOAL ANALYSIS */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-slate-800 bg-[#080d17] p-5">
          <h2 className="text-sm font-semibold text-white">
            Questions & Problems Solved (Daily)
          </h2>
          {!hasQuestions ? (
            <EmptyChartState message="No solved question counts logged in this range." />
          ) : (
            <div className="mt-4 h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={analytics.dailySeries}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                  <XAxis dataKey="label" stroke="#64748b" fontSize={11} />
                  <YAxis stroke="#64748b" fontSize={11} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#090e1a',
                      borderColor: '#334155',
                      fontSize: '12px',
                    }}
                  />
                  <Bar
                    dataKey="questions"
                    name="Solved"
                    fill={secondaryColor}
                    radius={[4, 4, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="rounded-xl border border-slate-800 bg-[#080d17] p-5">
          <h2 className="text-sm font-semibold text-white">Personal Goal Status Breakdown</h2>
          {!hasGoals ? (
            <EmptyChartState message="No personal goals created yet." />
          ) : (
            <div className="mt-4 flex flex-col items-center gap-4 sm:flex-row">
              <div className="h-56 w-full sm:w-1/2">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={analytics.goalBreakdown.filter((g) => g.value > 0)}
                      dataKey="value"
                      nameKey="name"
                      innerRadius={48}
                      outerRadius={78}
                      paddingAngle={3}
                    >
                      {analytics.goalBreakdown
                        .filter((g) => g.value > 0)
                        .map((entry, index) => (
                          <Cell
                            key={entry.key}
                            fill={GOAL_PIE_COLORS[index % GOAL_PIE_COLORS.length]}
                          />
                        ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#090e1a',
                        borderColor: '#334155',
                        fontSize: '12px',
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <ul className="w-full space-y-2 sm:w-1/2">
                {analytics.goalBreakdown.map((item, idx) => (
                  <li
                    key={item.key}
                    className="flex items-center justify-between rounded-lg border border-slate-800 bg-[#060911] px-3 py-2 text-xs"
                  >
                    <span className="flex items-center gap-2 text-slate-300">
                      <span
                        className="h-2.5 w-2.5 rounded-full"
                        style={{
                          backgroundColor: GOAL_PIE_COLORS[idx % GOAL_PIE_COLORS.length],
                        }}
                      />
                      {item.name}
                    </span>
                    <span className="font-mono font-semibold text-white">{item.value}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

const EmptyChartState: React.FC<{ message: string }> = ({ message }) => (
  <div className="mt-4 flex h-56 items-center justify-center rounded-lg border border-dashed border-slate-800 bg-[#060911] px-4 text-center text-xs text-slate-500">
    {message}
  </div>
);
