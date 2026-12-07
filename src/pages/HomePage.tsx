import React, { useState } from 'react';
import { ComparisonCircle } from '../components/ComparisonCircle';
import { ParticipantColumn } from '../components/ParticipantColumn';
import { TaskModal } from '../components/TaskModal';
import { useDuo } from '../context/DuoContext';
import { ParticipantKey, StudySession } from '../types/duo';
import { getLocalDateString } from '../utils/time';

interface HomePageProps {
  onOpenDetailedAnalysis: (participantKey: ParticipantKey) => void;
}

export const HomePage: React.FC<HomePageProps> = ({ onOpenDetailedAnalysis }) => {
  const { sessions } = useDuo();
  const [selectedDate, setSelectedDate] = useState<string>(() => getLocalDateString());

  const [modalOpen, setModalOpen] = useState(false);
  const [modalParticipant, setModalParticipant] = useState<ParticipantKey>('aparna');
  const [modalDate, setModalDate] = useState<string>(selectedDate);
  const [editingSession, setEditingSession] = useState<StudySession | null>(null);

  const aparnaMinutes = sessions
    .filter((s) => s.participantKey === 'aparna' && s.sessionDate === selectedDate)
    .reduce((acc, s) => acc + s.durationMinutes, 0);

  const shreyaMinutes = sessions
    .filter((s) => s.participantKey === 'shreya' && s.sessionDate === selectedDate)
    .reduce((acc, s) => acc + s.durationMinutes, 0);

  const handleOpenAdd = (key: ParticipantKey, date: string) => {
    setModalParticipant(key);
    setModalDate(date);
    setEditingSession(null);
    setModalOpen(true);
  };

  const handleOpenEdit = (session: StudySession) => {
    setModalParticipant(session.participantKey);
    setModalDate(session.sessionDate);
    setEditingSession(session);
    setModalOpen(true);
  };

  return (
    <div className="relative mx-auto max-w-[1600px]">
      {/* Desktop Sketch Layout: Two Equal Side-by-Side Halves + ONE Central Vertical Divider + ONE Overlapping Circle */}
      <div className="relative flex flex-col lg:grid lg:grid-cols-2">
        {/* Continuous Central Vertical Divider (Desktop) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-1/2 z-10 hidden w-px -translate-x-1/2 bg-gradient-to-b from-slate-600/80 via-slate-700/70 to-slate-800/40 lg:block"
        />

        {/* Single Central Comparison Circle: stacked cleanly above on mobile, overlapping divider on desktop */}
        <div className="flex justify-center border-b border-slate-800/80 bg-[#060911] py-5 lg:pointer-events-none lg:absolute lg:left-1/2 lg:top-3 lg:z-20 lg:-translate-x-1/2 lg:border-b-0 lg:bg-transparent lg:py-0">
          <div className="lg:pointer-events-auto">
            <ComparisonCircle
              selectedDate={selectedDate}
              onSelectDate={setSelectedDate}
              aparnaMinutes={aparnaMinutes}
              shreyaMinutes={shreyaMinutes}
            />
          </div>
        </div>

        {/* Left Half: Aparna / Appey */}
        <ParticipantColumn
          participantKey="aparna"
          selectedDate={selectedDate}
          onAddTask={handleOpenAdd}
          onEditTask={handleOpenEdit}
          onOpenDetailedAnalysis={onOpenDetailedAnalysis}
        />

        {/* Horizontal divider when stacked on smaller screens */}
        <div className="h-px bg-slate-800 lg:hidden" />

        {/* Right Half: Shreya */}
        <ParticipantColumn
          participantKey="shreya"
          selectedDate={selectedDate}
          onAddTask={handleOpenAdd}
          onEditTask={handleOpenEdit}
          onOpenDetailedAnalysis={onOpenDetailedAnalysis}
        />
      </div>

      <TaskModal
        isOpen={modalOpen}
        participantKey={modalParticipant}
        initialDate={modalDate}
        editingSession={editingSession}
        onClose={() => setModalOpen(false)}
      />
    </div>
  );
};
