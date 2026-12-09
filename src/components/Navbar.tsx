import React, { useState } from 'react';
import {
  Activity,
  BarChart3,
  CalendarDays,
  History,
  Home,
  Laptop,
  Menu,
  RefreshCw,
  Settings,
  Share2,
  Shield,
  Sparkles,
  Target,
  Trophy,
  WifiOff,
  X,
} from 'lucide-react';
import { useDuo } from '../context/DuoContext';
import { AppPage } from '../types/duo';

interface NavbarProps {
  currentPage: AppPage;
  onNavigate: (page: AppPage) => void;
  onSelectAnalyticsParticipant?: (key: 'aparna' | 'shreya') => void;
}

const NAV_ITEMS: Array<{ id: AppPage; label: string; icon: React.FC<{ className?: string }> }> = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'history', label: 'Daily History', icon: History },
  { id: 'goals', label: 'My Goals', icon: Target },
  { id: 'analysis', label: 'Detailed Analysis', icon: BarChart3 },
  { id: 'shared-goals', label: 'Shared Goals', icon: Share2 },
  { id: 'leaderboard', label: 'Leaderboard', icon: Trophy },
  { id: 'calendar', label: 'Calendar', icon: CalendarDays },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export const Navbar: React.FC<NavbarProps> = ({
  currentPage,
  onNavigate,
  onSelectAnalyticsParticipant,
}) => {
  const {
    mode,
    syncStatus,
    activeParticipant,
    switchLocalParticipant,
    authUser,
    signOutSupabase,
    refreshSync,
  } = useDuo();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const isAparna = activeParticipant === 'aparna';

  const handleRefreshClick = async () => {
    setRefreshing(true);
    try {
      await refreshSync();
    } finally {
      setRefreshing(false);
    }
  };

  const renderSyncPill = () => {
    if (syncStatus === 'local') {
      return (
        <button
          type="button"
          onClick={() => onNavigate('settings')}
          title="Data is stored only in this browser. Click to configure shared Cloud Sync."
          className="inline-flex items-center gap-1 rounded-full border border-amber-500/35 bg-amber-500/10 px-2 py-0.5 font-mono text-[10px] text-amber-300 hover:bg-amber-500/20"
        >
          <Laptop className="h-2.5 w-2.5" />
          <span>LOCAL ONLY</span>
        </button>
      );
    }

    if (syncStatus === 'offline') {
      return (
        <span className="inline-flex items-center gap-1 rounded-full border border-rose-500/35 bg-rose-500/10 px-2 py-0.5 font-mono text-[10px] text-rose-300">
          <WifiOff className="h-2.5 w-2.5" />
          <span>OFFLINE</span>
        </span>
      );
    }

    if (syncStatus === 'polling') {
      return (
        <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/35 bg-amber-500/10 px-2 py-0.5 font-mono text-[10px] text-amber-300">
          <Activity className="h-2.5 w-2.5" />
          <span>AUTO SYNC</span>
        </span>
      );
    }

    if (syncStatus === 'syncing') {
      return (
        <span className="inline-flex items-center gap-1 rounded-full border border-sky-500/35 bg-sky-500/10 px-2 py-0.5 font-mono text-[10px] text-sky-300">
          <Activity className="h-2.5 w-2.5 animate-pulse" />
          <span>SYNCING...</span>
        </span>
      );
    }

    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 font-mono text-[10px] text-emerald-300">
        <Activity className="h-2.5 w-2.5" />
        <span>LIVE SYNC</span>
      </span>
    );
  };

  return (
    <header className="sticky top-0 z-40 border-b border-slate-800/80 bg-[#05070c]/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-[1600px] items-center justify-between gap-3 px-4 py-2.5 sm:px-6">
        {/* Brand */}
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => onNavigate('home')}
            className="group flex items-center gap-3 text-left focus:outline-none"
          >
            <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-700/80 bg-gradient-to-br from-cyan-500/20 via-slate-900 to-purple-500/20">
              <span className="font-mono text-sm font-bold tracking-wider text-slate-100">
                D<span className="text-cyan-400">U</span>O
              </span>
            </div>
            <div className="hidden sm:block">
              <span className="text-sm font-semibold tracking-[0.2em] text-slate-100">DUO</span>
              <p className="text-[11px] text-slate-400">
                Two minds. Two disciplines. One shared journey.
              </p>
            </div>
          </button>

          <div className="hidden items-center gap-1.5 sm:flex">
            {renderSyncPill()}
            {mode === 'supabase' && (
              <button
                type="button"
                onClick={handleRefreshClick}
                title="Sync now"
                aria-label="Sync now"
                className="rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
              >
                <RefreshCw className={`h-3 w-3 ${refreshing ? 'animate-spin' : ''}`} />
              </button>
            )}
          </div>
        </div>

        {/* Desktop Nav */}
        <nav className="hidden items-center gap-1 xl:flex" aria-label="Primary navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = currentPage === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  if (item.id === 'analysis' && onSelectAnalyticsParticipant) {
                    onSelectAnalyticsParticipant(activeParticipant);
                  }
                  onNavigate(item.id);
                }}
                className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors ${
                  active
                    ? 'border border-slate-700 bg-slate-800/80 text-white'
                    : 'border border-transparent text-slate-400 hover:bg-slate-900/70 hover:text-slate-200'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Active Participant & Controls */}
        <div className="flex items-center gap-2">
          {mode === 'local' ? (
            <div
              className="flex items-center rounded-lg border border-slate-800 bg-slate-900/80 p-0.5"
              role="group"
              aria-label="Active workspace profile"
            >
              <button
                type="button"
                onClick={() => switchLocalParticipant('aparna')}
                className={`flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-all ${
                  isAparna
                    ? 'bg-cyan-500/20 text-cyan-300 ring-1 ring-cyan-500/40'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Shield className="h-3 w-3" />
                <span>Aparna</span>
              </button>
              <button
                type="button"
                onClick={() => switchLocalParticipant('shreya')}
                className={`flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-all ${
                  !isAparna
                    ? 'bg-purple-500/20 text-purple-300 ring-1 ring-purple-500/40'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Sparkles className="h-3 w-3" />
                <span>Shreya</span>
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <span
                className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium ${
                  isAparna
                    ? 'border-cyan-500/30 bg-cyan-500/10 text-cyan-300'
                    : 'border-purple-500/30 bg-purple-500/10 text-purple-300'
                }`}
              >
                {isAparna ? 'Aparna' : 'Shreya'}
              </span>
              {authUser && (
                <button
                  type="button"
                  onClick={signOutSupabase}
                  className="rounded-lg border border-slate-800 bg-slate-900 px-2.5 py-1 text-xs text-slate-300 hover:border-slate-700 hover:text-white"
                >
                  Sign Out
                </button>
              )}
            </div>
          )}

          {/* Mobile/Tablet Menu Toggle */}
          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            className="rounded-lg border border-slate-800 bg-slate-900/80 p-1.5 text-slate-300 hover:text-white xl:hidden"
            aria-label="Toggle navigation menu"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Collapsible Navigation Drawer for < xl */}
      {mobileOpen && (
        <div className="border-t border-slate-800/80 bg-[#070b13] px-4 py-3 xl:hidden">
          <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = currentPage === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    if (item.id === 'analysis' && onSelectAnalyticsParticipant) {
                      onSelectAnalyticsParticipant(activeParticipant);
                    }
                    onNavigate(item.id);
                    setMobileOpen(false);
                  }}
                  className={`flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium ${
                    active
                      ? 'border border-slate-700 bg-slate-800 text-white'
                      : 'border border-slate-800/60 bg-slate-900/40 text-slate-300 hover:bg-slate-800/50'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </header>
  );
};
