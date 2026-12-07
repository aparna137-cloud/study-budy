import React from 'react';
import { Calendar } from 'lucide-react';
import {
  formatDailyComparisonMessage,
  formatDisplayDate,
  formatDuration,
  getLocalDateString,
  shiftDateString,
} from '../utils/time';

interface ComparisonCircleProps {
  selectedDate: string;
  onSelectDate: (date: string) => void;
  aparnaMinutes: number;
  shreyaMinutes: number;
}

export const ComparisonCircle: React.FC<ComparisonCircleProps> = ({
  selectedDate,
  onSelectDate,
  aparnaMinutes,
  shreyaMinutes,
}) => {
  const today = getLocalDateString();
  const yesterday = shiftDateString(today, -1);
  const comparisonText = formatDailyComparisonMessage(aparnaMinutes, shreyaMinutes);

  const totalCombined = aparnaMinutes + shreyaMinutes;
  const aparnaRatio = totalCombined > 0 ? Math.round((aparnaMinutes / totalCombined) * 100) : 50;

  return (
    <div className="flex flex-col items-center">
      {/* Compact Date Selector above the circle */}
      <div className="mb-2.5 flex flex-wrap items-center justify-center gap-1.5 rounded-full border border-slate-800/90 bg-[#080d17]/95 px-2.5 py-1 shadow-lg backdrop-blur-md">
        <button
          type="button"
          onClick={() => onSelectDate(today)}
          className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium transition-colors ${
            selectedDate === today
              ? 'bg-slate-800 text-white ring-1 ring-slate-600'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          Today
        </button>
        <button
          type="button"
          onClick={() => onSelectDate(yesterday)}
          className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium transition-colors ${
            selectedDate === yesterday
              ? 'bg-slate-800 text-white ring-1 ring-slate-600'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          Yesterday
        </button>
        <label className="flex cursor-pointer items-center gap-1 rounded-full px-2 py-0.5 text-[11px] text-slate-300 hover:bg-slate-800/60">
          <Calendar className="h-3 w-3 text-slate-400" />
          <input
            type="date"
            value={selectedDate}
            max={today}
            onChange={(e) => e.target.value && onSelectDate(e.target.value)}
            aria-label="Select comparison date"
            className="bg-transparent font-mono text-[11px] text-slate-200 focus:outline-none"
          />
        </label>
      </div>

      {/* The Sketch-Faithful Large Central Comparison Circle */}
      <div
        data-testid="central-comparison-circle"
        className="relative flex h-60 w-60 flex-col justify-between overflow-hidden rounded-full border-2 border-slate-600/80 bg-[#080c15]/95 shadow-[0_0_50px_rgba(0,0,0,0.85)] backdrop-blur-md sm:h-68 sm:w-68 lg:h-72 lg:w-72"
      >
        {/* Subtle split background tint */}
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'linear-gradient(90deg, rgba(0,212,255,0.06) 0%, rgba(0,212,255,0.01) 49.5%, rgba(168,85,247,0.01) 50.5%, rgba(168,85,247,0.06) 100%)',
          }}
        />

        {/* Central vertical divider passing through the circle as in the sketch */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-1/2 w-px -translate-x-1/2 bg-gradient-to-b from-slate-500/80 via-slate-600/60 to-slate-500/80"
        />

        {/* Top date label */}
        <div className="relative z-10 border-b border-slate-800/80 bg-[#050810]/80 px-6 pt-3 pb-1.5 text-center">
          <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-slate-400">
            Day Analysis
          </p>
          <p className="text-[11px] font-medium text-slate-200">
            {formatDisplayDate(selectedDate)}
          </p>
        </div>

        {/* Two equal left/right halves inside the circle */}
        <div className="relative z-10 grid flex-1 grid-cols-2 items-center px-3 py-2">
          {/* Left Half: Aparna */}
          <div className="flex flex-col items-center justify-center pr-2 text-center">
            <span className="font-mono text-[10px] uppercase tracking-widest text-cyan-400">
              Aparna
            </span>
            <span
              data-testid="circle-aparna-duration"
              className="mt-1 text-lg font-bold tracking-tight text-white sm:text-xl"
            >
              {formatDuration(aparnaMinutes)}
            </span>
            <span className="mt-0.5 font-mono text-[10px] text-slate-400">
              {aparnaMinutes} min
            </span>
          </div>

          {/* Right Half: Shreya */}
          <div className="flex flex-col items-center justify-center pl-2 text-center">
            <span className="font-mono text-[10px] uppercase tracking-widest text-purple-400">
              Shreya
            </span>
            <span
              data-testid="circle-shreya-duration"
              className="mt-1 text-lg font-bold tracking-tight text-white sm:text-xl"
            >
              {formatDuration(shreyaMinutes)}
            </span>
            <span className="mt-0.5 font-mono text-[10px] text-slate-400">
              {shreyaMinutes} min
            </span>
          </div>
        </div>

        {/* Bottom relative comparison indicator (supplementary, never replaces actual hours) */}
        <div className="relative z-10 border-t border-slate-800/80 bg-[#050810]/85 px-6 pb-3.5 pt-2 text-center">
          {totalCombined > 0 && (
            <div className="mx-auto mb-1.5 flex h-1 w-28 overflow-hidden rounded-full bg-slate-800">
              <div
                className="bg-cyan-400/90 transition-all duration-300"
                style={{ width: `${aparnaRatio}%` }}
              />
              <div
                className="bg-purple-400/90 transition-all duration-300"
                style={{ width: `${100 - aparnaRatio}%` }}
              />
            </div>
          )}
          <p
            data-testid="circle-comparison-summary"
            className="text-[11px] font-medium leading-tight text-slate-300"
          >
            {comparisonText}
          </p>
        </div>
      </div>
    </div>
  );
};
