import React from 'react';
import { TutorPromptSuggestion } from '../../types';

interface TutorSuggestionsProps {
  suggestions: TutorPromptSuggestion[];
  onSelectSuggestion: (promptText: string) => void;
}

export const TutorSuggestions: React.FC<TutorSuggestionsProps> = ({
  suggestions,
  onSelectSuggestion,
}) => {
  if (!suggestions.length) return null;

  return (
    <div className="px-4 py-2 flex items-center gap-2 overflow-x-auto no-scrollbar border-b border-slate-100 bg-slate-50/70">
      {suggestions.map((s) => (
        <button
          key={s.id}
          onClick={() => onSelectSuggestion(s.promptText)}
          className="whitespace-nowrap px-3 py-1.5 rounded-full text-xs font-medium bg-white text-slate-700 border border-slate-200 hover:border-violet-300 hover:bg-violet-50 hover:text-violet-700 transition-all shrink-0 shadow-soft-sm"
        >
          {s.label}
        </button>
      ))}
    </div>
  );
};
