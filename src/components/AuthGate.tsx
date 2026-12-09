import React, { useState } from 'react';
import { Lock, Shield, Sparkles } from 'lucide-react';
import { useDuo } from '../context/DuoContext';

export const AuthGate: React.FC = () => {
  const {
    authUser,
    needsProfileClaim,
    profiles,
    hasEnvConfig,
    disconnectSupabase,
    signInWithSupabase,
    signUpWithSupabase,
    claimSupabaseProfile,
    signOutSupabase,
    errorMessage,
    clearError,
  } = useDuo();

  const [isSignUp, setIsSignUp] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [info, setInfo] = useState<string | null>(null);

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    clearError();
    setInfo(null);
    setBusy(true);
    try {
      if (isSignUp) {
        await signUpWithSupabase(email, password);
        setInfo(
          'Account created. If email confirmation is enabled, check your inbox, then sign in.'
        );
      } else {
        await signInWithSupabase(email, password);
      }
    } catch {
      // Error message already captured in DuoContext
    } finally {
      setBusy(false);
    }
  };

  const handleClaim = async (key: 'aparna' | 'shreya') => {
    clearError();
    setBusy(true);
    try {
      await claimSupabaseProfile(key);
    } catch {
      // Error message already captured in DuoContext
    } finally {
      setBusy(false);
    }
  };

  if (authUser && needsProfileClaim) {
    const aparnaClaimed = !profiles.aparna.id.startsWith('local-');
    const shreyaClaimed = !profiles.shreya.id.startsWith('local-');

    return (
      <div className="flex min-h-screen items-center justify-center bg-[#05070c] p-4">
        <div className="w-full max-w-lg rounded-2xl border border-slate-800 bg-[#080d17] p-6 shadow-2xl">
          <h1 className="text-xl font-bold text-white">Select Your DUO Participant Profile</h1>
          <p className="mt-1 text-xs text-slate-400">
            Signed in as {authUser.email}. Claim your participant workspace below (one account per
            student, enforced by Row Level Security).
          </p>

          {errorMessage && (
            <div className="mt-3 rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">
              {errorMessage}
            </div>
          )}

          <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <button
              type="button"
              disabled={busy || aparnaClaimed}
              onClick={() => handleClaim('aparna')}
              className="flex flex-col items-start rounded-xl border border-cyan-500/40 bg-cyan-500/10 p-4 text-left hover:bg-cyan-500/20 disabled:cursor-not-allowed disabled:opacity-45"
            >
              <div className="flex w-full items-center justify-between">
                <Shield className="h-5 w-5 text-cyan-400" />
                {aparnaClaimed && (
                  <span className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-[10px] text-slate-300">
                    Already claimed
                  </span>
                )}
              </div>
              <span className="mt-2 text-sm font-bold text-white">APARNA / APPEY</span>
              <span className="text-xs text-cyan-300">Cybersecurity Student</span>
            </button>

            <button
              type="button"
              disabled={busy || shreyaClaimed}
              onClick={() => handleClaim('shreya')}
              className="flex flex-col items-start rounded-xl border border-purple-500/40 bg-purple-500/10 p-4 text-left hover:bg-purple-500/20 disabled:cursor-not-allowed disabled:opacity-45"
            >
              <div className="flex w-full items-center justify-between">
                <Sparkles className="h-5 w-5 text-purple-400" />
                {shreyaClaimed && (
                  <span className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-[10px] text-slate-300">
                    Already claimed
                  </span>
                )}
              </div>
              <span className="mt-2 text-sm font-bold text-white">SHREYA</span>
              <span className="text-xs text-purple-300">Data Science Student</span>
            </button>
          </div>

          <div className="mt-5 flex items-center justify-between">
            <button
              type="button"
              onClick={signOutSupabase}
              className="text-xs text-slate-400 underline hover:text-white"
            >
              Sign out
            </button>
            {!hasEnvConfig && (
              <button
                type="button"
                onClick={disconnectSupabase}
                className="text-xs text-slate-500 underline hover:text-slate-300"
              >
                Switch back to Local Mode
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#05070c] p-4">
      <div className="w-full max-w-md rounded-2xl border border-slate-800 bg-[#080d17] p-6 shadow-2xl">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-700 bg-gradient-to-br from-cyan-500/20 to-purple-500/20">
            <Lock className="h-5 w-5 text-slate-200" />
          </div>
          <div>
            <h1 className="font-mono text-lg font-bold tracking-[0.2em] text-white">DUO</h1>
            <p className="text-xs text-slate-400">Two minds. Two disciplines. One shared journey.</p>
          </div>
        </div>

        <form onSubmit={handleAuthSubmit} className="mt-6 space-y-4">
          {errorMessage && (
            <div className="rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">
              {errorMessage}
            </div>
          )}
          {info && (
            <div className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-200">
              {info}
            </div>
          )}
          <div>
            <label className="mb-1 block text-xs text-slate-300">Email</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-lg border border-slate-800 bg-[#060910] px-3 py-2 text-sm text-white focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-slate-300">Password</label>
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-lg border border-slate-800 bg-[#060910] px-3 py-2 text-sm text-white focus:outline-none"
            />
          </div>
          <button
            type="submit"
            disabled={busy}
            className="w-full rounded-lg bg-slate-100 py-2.5 text-xs font-semibold text-slate-950 hover:bg-white disabled:opacity-50"
          >
            {busy ? 'Authenticating...' : isSignUp ? 'Create DUO Account' : 'Sign In to DUO'}
          </button>
        </form>

        <button
          type="button"
          onClick={() => {
            setIsSignUp((v) => !v);
            clearError();
          }}
          className="mt-4 w-full text-center text-xs text-slate-400 hover:text-white"
        >
          {isSignUp ? 'Already have an account? Sign In' : 'New participant? Create an account'}
        </button>

        {!hasEnvConfig && (
          <button
            type="button"
            onClick={disconnectSupabase}
            className="mt-2 w-full text-center text-[11px] text-slate-500 underline hover:text-slate-300"
          >
            Use Local Browser Mode instead
          </button>
        )}
      </div>
    </div>
  );
};
