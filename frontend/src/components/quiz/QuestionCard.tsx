import React from 'react';
import { Question } from '../../types';
import { Check, Lightbulb } from 'lucide-react';
import { useTutorContext } from '../../hooks/useTutorContext';

interface QuestionCardProps {
  question: Question;
  questionNumber: number;
  selectedOptionId?: string;
  onSelectOption: (optionId: string) => void;
  isSubmitted?: boolean;
}

export const QuestionCard: React.FC<QuestionCardProps> = ({
  question,
  questionNumber,
  selectedOptionId,
  onSelectOption,
  isSubmitted = false,
}) => {
  const { openTutor, setContext } = useTutorContext();

  const handleAskHint = () => {
    setContext({
      contentType: 'quiz',
      quizId: question.quizId,
      questionId: question.id,
      questionText: question.questionText,
      topic: question.topicTag,
    });
    openTutor();
  };

  return (
    <div className="bg-white p-6 sm:p-8 rounded-2xl border border-slate-200 shadow-soft-sm space-y-6">
      {/* Question Header & Hint Trigger */}
      <div className="flex items-start justify-between gap-4">
        <div className="space-y-1">
          <span className="text-[10px] font-bold uppercase text-brand-600 tracking-wider">
            Topic: {question.topicTag}
          </span>
          <h2 className="text-base sm:text-lg font-bold text-slate-900 leading-snug">
            {questionNumber}. {question.questionText}
          </h2>
        </div>

        {!isSubmitted && (
          <button
            onClick={handleAskHint}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-50 text-amber-800 border border-amber-200 hover:bg-amber-100 text-xs font-semibold shrink-0 transition-colors"
          >
            <Lightbulb className="w-4 h-4 text-amber-600" />
            <span>Ask Tutor Hint</span>
          </button>
        )}
      </div>

      {/* Options List */}
      <div className="space-y-3">
        {question.options.map((opt) => {
          const isSelected = selectedOptionId === opt.id;
          const isCorrect = isSubmitted && opt.id === question.correctOptionId;
          const isWrong = isSubmitted && isSelected && !isCorrect;

          let optionStyle =
            'border-slate-200 hover:border-brand-300 hover:bg-brand-50/40 text-slate-800';

          if (isSelected && !isSubmitted) {
            optionStyle = 'border-brand-600 bg-brand-50 text-brand-900 font-semibold ring-1 ring-brand-600';
          } else if (isCorrect) {
            optionStyle = 'border-emerald-500 bg-emerald-50 text-emerald-950 font-bold';
          } else if (isWrong) {
            optionStyle = 'border-red-500 bg-red-50 text-red-950 font-semibold';
          }

          return (
            <button
              key={opt.id}
              disabled={isSubmitted}
              onClick={() => onSelectOption(opt.id)}
              className={`w-full p-4 rounded-xl border text-left text-xs sm:text-sm transition-all duration-150 flex items-center justify-between gap-3 ${optionStyle}`}
            >
              <span>{opt.text}</span>
              {isSelected && !isSubmitted && (
                <div className="w-5 h-5 rounded-full bg-brand-600 text-white flex items-center justify-center shrink-0">
                  <Check className="w-3.5 h-3.5" />
                </div>
              )}
            </button>
          );
        })}
      </div>

      {/* Explanation Box after submission */}
      {isSubmitted && (
        <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-1">
          <p className="font-bold text-slate-800">Explanation:</p>
          <p className="text-slate-600 leading-relaxed">{question.explanation}</p>
        </div>
      )}
    </div>
  );
};
