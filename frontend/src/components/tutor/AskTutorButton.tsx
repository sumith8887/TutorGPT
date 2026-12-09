import React from 'react';
import { useTutorContext } from '../../hooks/useTutorContext';
import { Sparkles, MessageSquare } from 'lucide-react';

export const AskTutorButton: React.FC = () => {
  const { openTutor, isOpen } = useTutorContext();

  if (isOpen) return null; // Hide floating trigger when drawer is active

  return (
    <div className="fixed bottom-6 right-6 z-40">
      {/* Desktop Version */}
      <button
        onClick={openTutor}
        className="hidden sm:flex items-center gap-2.5 px-5 py-3 rounded-full bg-gradient-to-r from-violet-600 via-indigo-600 to-brand-600 text-white font-semibold text-sm shadow-soft-xl hover:shadow-2xl hover:scale-105 active:scale-95 transition-all duration-300 ring-4 ring-violet-500/20 group"
      >
        <div className="relative">
          <Sparkles className="w-5 h-5 text-amber-300 animate-pulse" />
          <span className="absolute -top-1 -right-1 w-2 h-2 bg-emerald-400 rounded-full"></span>
        </div>
        <span className="tracking-wide">Ask Tutor for this</span>
        <MessageSquare className="w-4 h-4 opacity-80 group-hover:translate-x-0.5 transition-transform" />
      </button>

      {/* Mobile Compact Version */}
      <button
        onClick={openTutor}
        className="sm:hidden flex items-center justify-center w-14 h-14 rounded-full bg-gradient-to-r from-violet-600 to-indigo-600 text-white shadow-soft-xl active:scale-90 transition-transform ring-4 ring-violet-500/20"
        aria-label="Ask Tutor"
      >
        <Sparkles className="w-6 h-6 text-amber-300" />
      </button>
    </div>
  );
};
