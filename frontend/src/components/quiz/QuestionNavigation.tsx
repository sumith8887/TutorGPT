import React from 'react';

interface QuestionNavigationProps {
  totalQuestions: number;
  currentIndex: number;
  answers: Record<string, string>;
  questionIds: string[];
  onSelectIndex: (idx: number) => void;
}

export const QuestionNavigation: React.FC<QuestionNavigationProps> = ({
  totalQuestions,
  currentIndex,
  answers,
  questionIds,
  onSelectIndex,
}) => {
  return (
    <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-soft-sm space-y-3">
      <p className="text-xs font-bold text-slate-700">Question Palette</p>
      <div className="flex flex-wrap gap-2">
        {Array.from({ length: totalQuestions }).map((_, idx) => {
          const qId = questionIds[idx];
          const isAnswered = Boolean(answers[qId]);
          const isCurrent = currentIndex === idx;

          let btnStyle = 'bg-slate-100 text-slate-600 border-slate-200';
          if (isCurrent) {
            btnStyle = 'bg-brand-600 text-white font-bold ring-2 ring-brand-400';
          } else if (isAnswered) {
            btnStyle = 'bg-brand-50 text-brand-700 border-brand-300 font-semibold';
          }

          return (
            <button
              key={idx}
              onClick={() => onSelectIndex(idx)}
              className={`w-9 h-9 rounded-xl border text-xs flex items-center justify-center transition-all ${btnStyle}`}
            >
              {idx + 1}
            </button>
          );
        })}
      </div>
    </div>
  );
};
