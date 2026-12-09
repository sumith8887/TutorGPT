import React from 'react';
import { Quiz } from '../../types';
import { QuizTimer } from './QuizTimer';

interface QuizHeaderProps {
  quiz: Quiz;
  timeRemainingSeconds: number;
  currentQuestionIndex: number;
  totalQuestions: number;
}

export const QuizHeader: React.FC<QuizHeaderProps> = ({
  quiz,
  timeRemainingSeconds,
  currentQuestionIndex,
  totalQuestions,
}) => {
  return (
    <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-soft-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div className="space-y-1">
        <div className="flex items-center gap-2">
          <span className="px-2.5 py-0.5 rounded text-[10px] font-bold bg-amber-50 text-amber-800 border border-amber-200">
            Interactive Checkpoint Quiz
          </span>
          <span className="text-xs text-slate-400 font-medium">
            Question {currentQuestionIndex + 1} of {totalQuestions}
          </span>
        </div>
        <h1 className="text-xl font-bold text-slate-900">{quiz.title}</h1>
        <p className="text-xs text-slate-500">{quiz.description}</p>
      </div>

      <QuizTimer seconds={timeRemainingSeconds} />
    </div>
  );
};
