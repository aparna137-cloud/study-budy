import React, { useState } from 'react';
import { AuthGate } from './components/AuthGate';
import { Navbar } from './components/Navbar';
import { DuoProvider, useDuo } from './context/DuoContext';
import { CalendarPage } from './pages/CalendarPage';
import { DailyHistoryPage } from './pages/DailyHistoryPage';
import { DetailedAnalysisPage } from './pages/DetailedAnalysisPage';
import { HomePage } from './pages/HomePage';
import { LeaderboardPage } from './pages/LeaderboardPage';
import { MyGoalsPage } from './pages/MyGoalsPage';
import { SettingsPage } from './pages/SettingsPage';
import { SharedGoalsPage } from './pages/SharedGoalsPage';
import { AppPage, ParticipantKey } from './types/duo';

const DuoShell: React.FC = () => {
  const { mode, loading, authUser, needsProfileClaim, activeParticipant } = useDuo();
  const [currentPage, setCurrentPage] = useState<AppPage>('home');
  const [analyticsTarget, setAnalyticsTarget] = useState<ParticipantKey>(activeParticipant);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#05070c] text-xs font-mono text-slate-400">
        Initializing DUO workspace...
      </div>
    );
  }

  if (mode === 'supabase' && (!authUser || needsProfileClaim)) {
    return <AuthGate />;
  }

  const handleOpenDetailedAnalysis = (participantKey: ParticipantKey) => {
    setAnalyticsTarget(participantKey);
    setCurrentPage('analysis');
  };

  return (
    <div className="min-h-screen bg-[#05070c] text-slate-100">
      <Navbar
        currentPage={currentPage}
        onNavigate={setCurrentPage}
        onSelectAnalyticsParticipant={setAnalyticsTarget}
      />
      <main>
        {currentPage === 'home' && (
          <HomePage
            onOpenDetailedAnalysis={handleOpenDetailedAnalysis}
            onOpenSettings={() => setCurrentPage('settings')}
          />
        )}
        {currentPage === 'history' && <DailyHistoryPage />}
        {currentPage === 'goals' && <MyGoalsPage />}
        {currentPage === 'analysis' && (
          <DetailedAnalysisPage
            requestedParticipant={analyticsTarget}
            onBackHome={() => setCurrentPage('home')}
          />
        )}
        {currentPage === 'shared-goals' && <SharedGoalsPage />}
        {currentPage === 'leaderboard' && <LeaderboardPage />}
        {currentPage === 'calendar' && <CalendarPage />}
        {currentPage === 'settings' && <SettingsPage />}
      </main>
    </div>
  );
};

export function App() {
  return (
    <DuoProvider>
      <DuoShell />
    </DuoProvider>
  );
}

export default App;
