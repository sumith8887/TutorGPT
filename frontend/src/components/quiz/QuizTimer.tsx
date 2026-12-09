import React from 'react';
import { Clock } from 'lucide-react';

interface QuizTimerProps {
  seconds: number;
}

export const QuizTimer: React.FC<QuizTimerProps> = ({ seconds }) => {
  const mins = Math.floor(seconds / 60);
  const remainder = seconds % 60;
  const isUrgent = seconds < 180; // under 3 mins

  return (
    <div
      className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl border text-xs font-bold font-mono transition-colors shrink-0 ${
        isUrgent
          ? 'bg-red-50 text-red-700 border-red-200 animate-pulse'
          : 'bg-slate-50 text-slate-700 border-slate-200'
      }`}
    >
      <Clock className="w-4 h-4" />
      <span>
        {mins < 10 ? `0${mins}` : mins}:{remainder < 10 ? `0${remainder}` : remainder}
      </span>
    </div>
  );
};
