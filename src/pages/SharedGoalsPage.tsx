import React from 'react';
import { Eye, Lock, Share2, ShieldOff } from 'lucide-react';
import { useDuo } from '../context/DuoContext';
import { formatDisplayDate } from '../utils/time';

export const SharedGoalsPage: React.FC = () => {
  const { activeParticipant, myGoals, myGoalShares, sharedWithMeGoals, revokeGoalShare } =
    useDuo();

  const partnerName = activeParticipant === 'aparna' ? 'Shreya' : 'Aparna';
  const mySharedGoals = myGoals.filter((g) => myGoalShares.some((s) => s.goalId === g.id));

  return (
    <div className="mx-auto max-w-[1360px] space-y-8 px-4 py-6 sm:px-6">
      <div className="border-b border-slate-800 pb-4">
        <h1 className="text-2xl font-bold text-white">Shared Goals</h1>
        <p className="mt-1 text-xs text-slate-400">
          View-only goals explicitly shared with you by {partnerName}. Private goals and unshared
          personal notes remain completely hidden and protected.
        </p>
      </div>

      {/* Section 1: Goals Shared With You */}
      <section className="space-y-4">
        <div className="flex items-center gap-2">
          <Eye className="h-4 w-4 text-emerald-400" />
          <h2 className="text-base font-semibold text-white">
            Shared With You by {partnerName}
          </h2>
        </div>

        {sharedWithMeGoals.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-800 bg-[#080c15] p-8 text-center">
            <p className="text-sm text-slate-300">
              {partnerName} has not shared any goals with you yet.
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Only goals explicitly marked as shared appear here.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {sharedWithMeGoals.map((sg) => {
              const isOwnerAparna = sg.ownerParticipantKey === 'aparna';
              return (
                <div
                  key={sg.shareId}
                  data-testid={`shared-goal-card-${sg.goalId}`}
                  className="rounded-xl border border-slate-800 bg-[#080d17] p-5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`font-mono text-[11px] uppercase tracking-wider ${
                        isOwnerAparna ? 'text-cyan-400' : 'text-purple-400'
                      }`}
                    >
                      {sg.ownerDisplayName} • {sg.category}
                    </span>
                    <span className="inline-flex items-center gap-1 rounded border border-slate-700 bg-slate-900 px-2 py-0.5 text-[10px] text-slate-300">
                      <Lock className="h-2.5 w-2.5" />
                      Read-Only
                    </span>
                  </div>

                  <h3 className="mt-2 text-base font-semibold text-white">{sg.title}</h3>
                  {sg.description && (
                    <p className="mt-1 text-xs text-slate-400">{sg.description}</p>
                  )}

                  {/* Permitted Fields Only */}
                  <div className="mt-4 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      {sg.shareProgress && sg.currentProgress !== null ? (
                        <span className="text-slate-300">
                          Progress:{' '}
                          <strong className="text-white">
                            {sg.currentProgress}
                            {sg.shareTarget && sg.targetValue !== null
                              ? ` / ${sg.targetValue} ${sg.unit ?? ''}`
                              : ''}
                          </strong>
                        </span>
                      ) : sg.shareTarget && sg.targetValue !== null ? (
                        <span className="text-slate-300">
                          Target:{' '}
                          <strong className="text-white">
                            {sg.targetValue} {sg.unit ?? ''}
                          </strong>
                        </span>
                      ) : (
                        <span className="text-slate-500">Progress details hidden by owner</span>
                      )}

                      {sg.sharePercentage && sg.completionPercentage !== null && (
                        <span className="font-mono font-semibold text-slate-200">
                          {sg.completionPercentage}%
                        </span>
                      )}
                    </div>

                    {sg.sharePercentage && sg.completionPercentage !== null && (
                      <div className="h-2 w-full overflow-hidden rounded-full bg-slate-800">
                        <div
                          className={`h-full ${
                            isOwnerAparna ? 'bg-cyan-400' : 'bg-purple-400'
                          }`}
                          style={{ width: `${sg.completionPercentage}%` }}
                        />
                      </div>
                    )}

                    <p className="text-[11px] text-slate-400">
                      Target Date: {formatDisplayDate(sg.targetDate)} • Status:{' '}
                      {sg.status.replace('_', ' ')}
                    </p>
                  </div>

                  {sg.shareNotes && sg.personalNotes && (
                    <div className="mt-3 rounded border border-slate-800 bg-[#060911] p-2.5 text-xs text-slate-300">
                      <span className="font-mono text-[10px] uppercase text-slate-500">
                        Shared Notes:
                      </span>
                      <p className="mt-0.5">{sg.personalNotes}</p>
                    </div>
                  )}

                  {sg.shareUpdates && sg.progressUpdates.length > 0 && (
                    <div className="mt-3 border-t border-slate-800 pt-2.5">
                      <p className="font-mono text-[10px] uppercase text-slate-500">
                        Progress Updates
                      </p>
                      <ul className="mt-1 space-y-1">
                        {sg.progressUpdates.slice(0, 4).map((u) => (
                          <li
                            key={u.id}
                            className="flex items-center justify-between text-[11px] text-slate-400"
                          >
                            <span>
                              +{u.deltaAmount} {u.note ? `— ${u.note}` : ''}
                            </span>
                            <span className="font-mono text-slate-500">Total: {u.newTotal}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Section 2: Goals You Have Shared */}
      <section className="space-y-4">
        <div className="flex items-center gap-2">
          <Share2 className="h-4 w-4 text-slate-300" />
          <h2 className="text-base font-semibold text-white">
            Goals You Currently Share With {partnerName}
          </h2>
        </div>

        {mySharedGoals.length === 0 ? (
          <p className="text-xs text-slate-500">
            All of your personal goals are currently private.
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {mySharedGoals.map((goal) => (
              <div
                key={goal.id}
                className="flex items-center justify-between rounded-xl border border-slate-800 bg-[#080d17] px-4 py-3"
              >
                <div>
                  <p className="text-sm font-medium text-white">{goal.title}</p>
                  <p className="text-[11px] text-slate-400">
                    {goal.currentProgress} / {goal.targetValue} {goal.unit}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => revokeGoalShare(goal.id)}
                  className="inline-flex items-center gap-1 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-1.5 text-xs text-amber-300 hover:bg-amber-500/20"
                >
                  <ShieldOff className="h-3.5 w-3.5" />
                  <span>Revoke Sharing</span>
                </button>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
