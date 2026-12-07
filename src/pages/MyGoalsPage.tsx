import React, { useState } from 'react';
import {
  CheckCircle2,
  Download,
  Edit2,
  Lock,
  Pause,
  Play,
  Plus,
  Share2,
  ShieldOff,
  Trash2,
  TrendingUp,
} from 'lucide-react';
import { GoalInput, GoalSharePermissions, useDuo } from '../context/DuoContext';
import { Goal, GoalStatus } from '../types/duo';
import { estimateExpectedCompletionDate } from '../utils/analytics';
import { buildCsv, downloadCsv } from '../utils/csv';
import { formatDisplayDate, getLocalDateString, shiftDateString } from '../utils/time';

export const MyGoalsPage: React.FC = () => {
  const {
    activeParticipant,
    profiles,
    myGoals,
    myGoalHistory,
    myGoalShares,
    createGoal,
    updateGoal,
    deleteGoal,
    recordGoalProgress,
    shareGoal,
    revokeGoalShare,
  } = useDuo();

  const isAparna = activeParticipant === 'aparna';
  const partnerName = isAparna ? 'Shreya' : 'Aparna';
  const today = getLocalDateString();

  // Goal create/edit modal state
  const [formOpen, setFormOpen] = useState(false);
  const [editingGoal, setEditingGoal] = useState<Goal | null>(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState(isAparna ? 'Cybersecurity' : 'Data Science');
  const [startDate, setStartDate] = useState(today);
  const [targetDate, setTargetDate] = useState(shiftDateString(today, 30));
  const [targetValue, setTargetValue] = useState('100');
  const [unit, setUnit] = useState('questions');
  const [currentProgress, setCurrentProgress] = useState('0');
  const [status, setStatus] = useState<GoalStatus>('in_progress');
  const [personalNotes, setPersonalNotes] = useState('');

  // Progress update modal state
  const [progressGoal, setProgressGoal] = useState<Goal | null>(null);
  const [deltaAmount, setDeltaAmount] = useState('1');
  const [progressNote, setProgressNote] = useState('');

  // Share permissions modal state
  const [sharingGoal, setSharingGoal] = useState<Goal | null>(null);
  const [sharePerms, setSharePerms] = useState<GoalSharePermissions>({
    shareTarget: true,
    shareProgress: true,
    sharePercentage: true,
    shareUpdates: true,
    shareNotes: false,
  });

  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const openCreateModal = () => {
    setEditingGoal(null);
    setTitle('');
    setDescription('');
    setCategory(isAparna ? 'Cybersecurity' : 'Data Science');
    setStartDate(today);
    setTargetDate(shiftDateString(today, 30));
    setTargetValue('100');
    setUnit('questions');
    setCurrentProgress('0');
    setStatus('in_progress');
    setPersonalNotes('');
    setFormOpen(true);
  };

  const openEditModal = (goal: Goal) => {
    setEditingGoal(goal);
    setTitle(goal.title);
    setDescription(goal.description);
    setCategory(goal.category);
    setStartDate(goal.startDate);
    setTargetDate(goal.targetDate);
    setTargetValue(String(goal.targetValue));
    setUnit(goal.unit);
    setCurrentProgress(String(goal.currentProgress));
    setStatus(goal.status);
    setPersonalNotes(goal.personalNotes);
    setFormOpen(true);
  };

  const openShareModal = (goal: Goal) => {
    const existing = myGoalShares.find((s) => s.goalId === goal.id);
    setSharingGoal(goal);
    setSharePerms({
      shareTarget: existing?.shareTarget ?? true,
      shareProgress: existing?.shareProgress ?? true,
      sharePercentage: existing?.sharePercentage ?? true,
      shareUpdates: existing?.shareUpdates ?? true,
      shareNotes: existing?.shareNotes ?? false,
    });
  };

  const handleSaveGoal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const payload: GoalInput = {
      title: title.trim(),
      description: description.trim(),
      category: category.trim() || 'General',
      startDate,
      targetDate,
      targetValue: Math.max(1, Number(targetValue) || 1),
      unit: unit.trim() || 'units',
      currentProgress: Math.max(0, Number(currentProgress) || 0),
      status,
      personalNotes,
    };
    if (editingGoal) {
      await updateGoal(editingGoal.id, payload);
    } else {
      await createGoal(payload);
    }
    setFormOpen(false);
  };

  const handleSaveProgress = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!progressGoal) return;
    const delta = Number(deltaAmount);
    if (!Number.isFinite(delta) || delta === 0) return;
    await recordGoalProgress(progressGoal.id, delta, progressNote);
    setProgressGoal(null);
    setProgressNote('');
  };

  const handleSaveShare = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sharingGoal) return;
    await shareGoal(sharingGoal.id, sharePerms);
    setSharingGoal(null);
  };

  const handleExportGoals = () => {
    const headers = [
      'Title',
      'Category',
      'Status',
      'Start Date',
      'Target Date',
      'Current Progress',
      'Target',
      'Unit',
      'Completion %',
      'Sharing Status',
    ];
    const rows = myGoals.map((g) => {
      const pct = Math.min(100, Math.round((g.currentProgress / g.targetValue) * 1000) / 10);
      const isShared = myGoalShares.some((s) => s.goalId === g.id);
      return [
        g.title,
        g.category,
        g.status,
        g.startDate,
        g.targetDate,
        g.currentProgress,
        g.targetValue,
        g.unit,
        `${pct}%`,
        isShared ? `Shared with ${partnerName}` : 'Private',
      ];
    });
    downloadCsv(`duo-${activeParticipant}-goals.csv`, buildCsv(headers, rows));
  };

  return (
    <div className="mx-auto max-w-[1360px] space-y-6 px-4 py-6 sm:px-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-4">
        <div>
          <div className="flex items-center gap-2">
            <span
              className={`font-mono text-xs uppercase tracking-widest ${
                isAparna ? 'text-cyan-400' : 'text-purple-400'
              }`}
            >
              {profiles[activeParticipant].displayName} — Private Workspace
            </span>
            <span className="inline-flex items-center gap-1 rounded-full border border-slate-700 bg-slate-900 px-2 py-0.5 text-[10px] text-slate-300">
              <Lock className="h-2.5 w-2.5" />
              Private by default
            </span>
          </div>
          <h1 className="mt-1 text-2xl font-bold text-white">My Personal Goals</h1>
          <p className="mt-0.5 text-xs text-slate-400">
            All goals and personal notes stay strictly private to you unless you explicitly share a specific goal with {partnerName}.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleExportGoals}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs font-medium text-slate-200 hover:border-slate-500"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Export Goals CSV</span>
          </button>
          <button
            type="button"
            data-testid="create-goal-btn"
            onClick={openCreateModal}
            className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold text-slate-950 ${
              isAparna
                ? 'bg-gradient-to-r from-cyan-400 to-blue-400'
                : 'bg-gradient-to-r from-purple-400 to-violet-400'
            }`}
          >
            <Plus className="h-4 w-4" />
            <span>New Personal Goal</span>
          </button>
        </div>
      </div>

      {/* Empty state */}
      {myGoals.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-800 bg-[#080c15] p-10 text-center">
          <p className="text-sm font-medium text-slate-200">
            No personal goals created yet for {isAparna ? 'Aparna' : 'Shreya'}.
          </p>
          <p className="mt-1 text-xs text-slate-400">
            Create your own milestones (e.g.{' '}
            {isAparna
              ? 'Master networking concepts, Complete penetration testing'
              : 'Complete 150 SQL questions, Master Python'}
            ) and choose individually whether to keep them private or share them.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {myGoals.map((goal) => {
            const pct = Math.min(
              100,
              Math.round((goal.currentProgress / goal.targetValue) * 1000) / 10
            );
            const remaining = Math.max(0, goal.targetValue - goal.currentProgress);
            const shareRecord = myGoalShares.find((s) => s.goalId === goal.id);
            const goalUpdates = myGoalHistory.filter((h) => h.goalId === goal.id);
            const expectedDate =
              goalUpdates.length >= 1 || goal.currentProgress > 0
                ? estimateExpectedCompletionDate(goal)
                : null;

            return (
              <div
                key={goal.id}
                data-testid={`goal-card-${goal.id}`}
                className="flex flex-col justify-between rounded-xl border border-slate-800/90 bg-[#080d17] p-5"
              >
                <div>
                  {/* Top Badges */}
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded border border-slate-700 bg-slate-900 px-2 py-0.5 font-mono text-[10px] text-slate-300">
                        {goal.category}
                      </span>
                      <span
                        className={`rounded px-2 py-0.5 font-mono text-[10px] uppercase ${
                          goal.status === 'completed'
                            ? 'bg-emerald-500/15 text-emerald-300'
                            : goal.status === 'on_hold'
                              ? 'bg-amber-500/15 text-amber-300'
                              : goal.status === 'in_progress'
                                ? isAparna
                                  ? 'bg-cyan-500/15 text-cyan-300'
                                  : 'bg-purple-500/15 text-purple-300'
                                : 'bg-slate-800 text-slate-400'
                        }`}
                      >
                        {goal.status.replace('_', ' ')}
                      </span>
                    </div>

                    {shareRecord ? (
                      <span
                        data-testid={`goal-status-shared-${goal.id}`}
                        className="inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-medium text-emerald-300"
                      >
                        <Share2 className="h-3 w-3" />
                        Shared with {partnerName}
                      </span>
                    ) : (
                      <span
                        data-testid={`goal-status-private-${goal.id}`}
                        className="inline-flex items-center gap-1 rounded-full border border-slate-700 bg-slate-900 px-2.5 py-0.5 text-[11px] text-slate-400"
                      >
                        <Lock className="h-3 w-3" />
                        Private
                      </span>
                    )}
                  </div>

                  <h2 className="mt-3 text-base font-semibold text-white">{goal.title}</h2>
                  {goal.description && (
                    <p className="mt-1 text-xs leading-relaxed text-slate-400">
                      {goal.description}
                    </p>
                  )}

                  {/* Progress Stats */}
                  <div className="mt-4 space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-400">
                        Completed:{' '}
                        <strong className="text-slate-100">
                          {goal.currentProgress} / {goal.targetValue} {goal.unit}
                        </strong>
                      </span>
                      <span className="font-mono font-semibold text-slate-200">
                        {pct}%
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-slate-800">
                      <div
                        className={`h-full transition-all duration-300 ${
                          isAparna
                            ? 'bg-gradient-to-r from-cyan-400 to-blue-500'
                            : 'bg-gradient-to-r from-purple-400 to-violet-500'
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
                      <span>
                        Remaining: {remaining} {goal.unit}
                      </span>
                      <span>Deadline: {formatDisplayDate(goal.targetDate)}</span>
                    </div>
                    {expectedDate && (
                      <p className="font-mono text-[11px] text-slate-400">
                        Expected completion at current pace: {formatDisplayDate(expectedDate)}
                      </p>
                    )}
                  </div>

                  {/* Private Personal Notes */}
                  {goal.personalNotes && (
                    <div className="mt-3 rounded-lg border border-slate-800/80 bg-[#060911] p-2.5 text-xs text-slate-300">
                      <span className="font-mono text-[10px] uppercase tracking-wider text-slate-500">
                        Personal Notes (Private):
                      </span>
                      <p className="mt-0.5">{goal.personalNotes}</p>
                    </div>
                  )}

                  {/* Recent Progress History */}
                  {goalUpdates.length > 0 && (
                    <div className="mt-3 border-t border-slate-800/80 pt-2.5">
                      <p className="font-mono text-[10px] uppercase tracking-wider text-slate-500">
                        Recent Progress Updates
                      </p>
                      <ul className="mt-1 space-y-1">
                        {goalUpdates.slice(0, 3).map((u) => (
                          <li
                            key={u.id}
                            className="flex items-center justify-between text-[11px] text-slate-400"
                          >
                            <span className="truncate">
                              +{u.deltaAmount} {goal.unit} {u.note ? `— ${u.note}` : ''}
                            </span>
                            <span className="shrink-0 font-mono text-slate-500">
                              Total: {u.newTotal}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>

                {/* Actions */}
                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-800 pt-3">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setProgressGoal(goal);
                        setDeltaAmount('1');
                        setProgressNote('');
                      }}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-[11px] font-medium text-slate-200 hover:border-slate-500"
                    >
                      <TrendingUp className="h-3 w-3" />
                      <span>Update Progress</span>
                    </button>

                    {goal.status === 'on_hold' ? (
                      <button
                        type="button"
                        onClick={() => updateGoal(goal.id, { status: 'in_progress' })}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-800 px-2.5 py-1.5 text-[11px] text-slate-300 hover:bg-slate-800"
                      >
                        <Play className="h-3 w-3" />
                        <span>Resume</span>
                      </button>
                    ) : goal.status !== 'completed' ? (
                      <button
                        type="button"
                        onClick={() => updateGoal(goal.id, { status: 'on_hold' })}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-800 px-2.5 py-1.5 text-[11px] text-slate-300 hover:bg-slate-800"
                      >
                        <Pause className="h-3 w-3" />
                        <span>Pause</span>
                      </button>
                    ) : null}

                    {goal.status !== 'completed' && (
                      <button
                        type="button"
                        onClick={() =>
                          updateGoal(goal.id, {
                            status: 'completed',
                            currentProgress: Math.max(goal.currentProgress, goal.targetValue),
                          })
                        }
                        className="inline-flex items-center gap-1 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1.5 text-[11px] text-emerald-300 hover:bg-emerald-500/20"
                      >
                        <CheckCircle2 className="h-3 w-3" />
                        <span>Complete</span>
                      </button>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5">
                    {shareRecord ? (
                      <>
                        <button
                          type="button"
                          onClick={() => openShareModal(goal)}
                          className="rounded-lg border border-slate-700 px-2.5 py-1.5 text-[11px] text-slate-300 hover:bg-slate-800"
                        >
                          Permissions
                        </button>
                        <button
                          type="button"
                          onClick={() => revokeGoalShare(goal.id)}
                          className="inline-flex items-center gap-1 rounded-lg border border-amber-500/30 bg-amber-500/10 px-2.5 py-1.5 text-[11px] text-amber-300 hover:bg-amber-500/20"
                        >
                          <ShieldOff className="h-3 w-3" />
                          <span>Revoke</span>
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        onClick={() => openShareModal(goal)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-[11px] text-slate-200 hover:border-slate-500"
                      >
                        <Share2 className="h-3 w-3" />
                        <span>Share Goal</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => openEditModal(goal)}
                      aria-label={`Edit ${goal.title}`}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
                    >
                      <Edit2 className="h-3.5 w-3.5" />
                    </button>

                    {confirmDeleteId === goal.id ? (
                      <button
                        type="button"
                        onClick={() => {
                          deleteGoal(goal.id);
                          setConfirmDeleteId(null);
                        }}
                        className="rounded-lg border border-rose-500/40 bg-rose-500/15 px-2 py-1 text-[11px] font-semibold text-rose-300"
                      >
                        Confirm Delete
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(goal.id)}
                        aria-label={`Delete ${goal.title}`}
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-500/10 hover:text-rose-300"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Create/Edit Goal Modal */}
      {formOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-xl border border-slate-700 bg-[#0a0f18] p-6">
            <h2 className="text-lg font-semibold text-white">
              {editingGoal ? 'Edit Personal Goal' : 'Create Personal Goal'}
            </h2>
            <form onSubmit={handleSaveGoal} className="mt-4 space-y-3.5">
              <div>
                <label className="mb-1 block text-xs text-slate-300">Goal Title *</label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder={
                    isAparna
                      ? 'e.g. Complete Cybersecurity Fundamentals'
                      : 'e.g. Complete 150 SQL Questions'
                  }
                  className="w-full rounded-lg border border-slate-800 bg-[#060910] px-3 py-2 text-sm text-white focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-slate-300">Description</label>
                <textarea
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full rounded-lg border border-slate-800 bg-[#060910] px-3 py-2 text-sm text-white focus:outline-none"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs text-slate-300">Category</label>
                  <input
                    type="text"
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full rounded-lg border border-slate-800 bg-[#060910] px-3 py-2 text-sm text-white focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-slate-300">Status</label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value as GoalStatus)}
                    className="w-full rounded-lg border border-slate-800 bg-[#060910] px-3 py-2 text-sm text-white focus:outline-none"
                  >
                    <option value="not_started">Not Started</option>
                    <option value="in_progress">In Progress</option>
                    <option value="on_hold">On Hold</option>
                    <option value="completed">Completed</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs text-slate-300">Start Date</label>
                  <input
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="w-full rounded-lg border border-slate-800 bg-[#060910] px-3 py-2 text-sm text-white focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-slate-300">Target Date</label>
                  <input
                    type="date"
                    value={targetDate}
                    onChange={(e) => setTargetDate(e.target.value)}
                    className="w-full rounded-lg border border-slate-800 bg-[#060910] px-3 py-2 text-sm text-white focus:outline-none"
                  />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-2.5">
                <div>
                  <label className="mb-1 block text-xs text-slate-300">Target Quantity</label>
                  <input
                    type="number"
                    min={1}
                    value={targetValue}
                    onChange={(e) => setTargetValue(e.target.value)}
                    className="w-full rounded-lg border border-slate-800 bg-[#060910] px-3 py-2 text-sm text-white focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-slate-300">Unit</label>
                  <input
                    type="text"
                    value={unit}
                    onChange={(e) => setUnit(e.target.value)}
                    placeholder="questions"
                    className="w-full rounded-lg border border-slate-800 bg-[#060910] px-3 py-2 text-sm text-white focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-slate-300">Current Progress</label>
                  <input
                    type="number"
                    min={0}
                    value={currentProgress}
                    onChange={(e) => setCurrentProgress(e.target.value)}
                    className="w-full rounded-lg border border-slate-800 bg-[#060910] px-3 py-2 text-sm text-white focus:outline-none"
                  />
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs text-slate-300">
                  Personal Notes (stays private unless explicitly shared)
                </label>
                <textarea
                  rows={2}
                  value={personalNotes}
                  onChange={(e) => setPersonalNotes(e.target.value)}
                  className="w-full rounded-lg border border-slate-800 bg-[#060910] px-3 py-2 text-sm text-white focus:outline-none"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setFormOpen(false)}
                  className="rounded-lg border border-slate-800 px-4 py-2 text-xs text-slate-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-slate-100 px-4 py-2 text-xs font-semibold text-slate-950"
                >
                  {editingGoal ? 'Update Goal' : 'Create Goal'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Manual Progress Modal */}
      {progressGoal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-xl border border-slate-700 bg-[#0a0f18] p-5">
            <h2 className="text-base font-semibold text-white">
              Update Progress: {progressGoal.title}
            </h2>
            <form onSubmit={handleSaveProgress} className="mt-4 space-y-3">
              <div>
                <label className="mb-1 block text-xs text-slate-300">
                  Add Amount ({progressGoal.unit})
                </label>
                <input
                  type="number"
                  step="any"
                  required
                  value={deltaAmount}
                  onChange={(e) => setDeltaAmount(e.target.value)}
                  className="w-full rounded-lg border border-slate-800 bg-[#060910] px-3 py-2 text-sm text-white focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-slate-300">Note</label>
                <input
                  type="text"
                  placeholder="e.g. Completed 10 SQL window function drills"
                  value={progressNote}
                  onChange={(e) => setProgressNote(e.target.value)}
                  className="w-full rounded-lg border border-slate-800 bg-[#060910] px-3 py-2 text-sm text-white focus:outline-none"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setProgressGoal(null)}
                  className="rounded-lg border border-slate-800 px-4 py-2 text-xs text-slate-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-slate-100 px-4 py-2 text-xs font-semibold text-slate-950"
                >
                  Save Update
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Selective Goal Sharing Permissions Modal */}
      {sharingGoal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-xl border border-slate-700 bg-[#0a0f18] p-5">
            <h2 className="text-base font-semibold text-white">
              Share Goal with {partnerName}
            </h2>
            <p className="mt-1 text-xs text-slate-400">
              Choose exactly which fields of &ldquo;{sharingGoal.title}&rdquo; {partnerName} can view.
              {partnerName} will never be able to edit or delete your goal.
            </p>
            <form onSubmit={handleSaveShare} className="mt-4 space-y-2.5">
              {(
                [
                  ['shareTarget', 'Share target quantity & unit'],
                  ['shareProgress', 'Share current progress count'],
                  ['sharePercentage', 'Share completion percentage'],
                  ['shareUpdates', 'Share progress update history'],
                  ['shareNotes', 'Share personal notes (off by default)'],
                ] as const
              ).map(([field, label]) => (
                <label
                  key={field}
                  className="flex cursor-pointer items-center justify-between rounded-lg border border-slate-800 bg-[#060910] px-3 py-2 text-xs text-slate-200"
                >
                  <span>{label}</span>
                  <input
                    type="checkbox"
                    checked={sharePerms[field]}
                    onChange={(e) =>
                      setSharePerms((p) => ({ ...p, [field]: e.target.checked }))
                    }
                    className="h-4 w-4 accent-cyan-400"
                  />
                </label>
              ))}

              <div className="flex justify-end gap-2 pt-3">
                <button
                  type="button"
                  onClick={() => setSharingGoal(null)}
                  className="rounded-lg border border-slate-800 px-4 py-2 text-xs text-slate-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-emerald-400 px-4 py-2 text-xs font-semibold text-slate-950"
                >
                  Confirm Share
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
