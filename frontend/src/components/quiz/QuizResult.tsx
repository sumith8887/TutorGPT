import React from 'react';
import { QuizResult as QuizResultType } from '../../types';
import { AlertTriangle, ArrowRight, RotateCcw, Sparkles } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button } from '../common/Button';
import { useTutorContext } from '../../hooks/useTutorContext';

interface QuizResultProps {
  result: QuizResultType;
  onRetake?: () => void;
}

export const QuizResult: React.FC<QuizResultProps> = ({ result, onRetake }) => {
  const { attempt, weakTopicsIdentified, recommendedLessons } = result;
  const { openTutor, setContext } = useTutorContext();

  const handleAskTutorWeak = () => {
    setContext({
      contentType: 'progress',
      weakTopics: weakTopicsIdentified,
      overallProgress: attempt.scorePercentage,
    });
    openTutor();
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-soft-sm space-y-6">
      {/* Score Header */}
      <div className="text-center space-y-3 pb-6 border-b border-slate-100">
        <div
          className={`w-20 h-20 mx-auto rounded-full flex items-center justify-center text-3xl font-extrabold ${
            attempt.passed ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700'
          }`}
        >
          {attempt.scorePercentage}%
        </div>
        <h2 className="text-2xl font-extrabold text-slate-900">
          {attempt.passed ? '🎉 Checkpoint Passed!' : '⚠️ Needs Revision'}
        </h2>
        <p className="text-xs text-slate-500">
          You scored {attempt.totalCorrect} out of {attempt.totalQuestions} questions correctly.
        </p>
      </div>

      {/* Weak Topics & Recommendations */}
      {weakTopicsIdentified.length > 0 && (
        <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 space-y-3">
          <div className="flex items-center gap-2 text-amber-800 font-bold text-xs">
            <AlertTriangle className="w-4 h-4 text-amber-600" />
            <span>Weak Topics Identified for Revision</span>
          </div>
          <div className="flex flex-wrap gap-2">
            {weakTopicsIdentified.map((topic) => (
              <span
                key={topic}
                className="px-3 py-1 rounded-full text-xs font-semibold bg-white text-amber-900 border border-amber-300"
              >
                {topic}
              </span>
            ))}
          </div>

          <div className="pt-2 flex justify-between items-center">
            <button
              onClick={handleAskTutorWeak}
              className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-900 hover:underline"
            >
              <Sparkles className="w-3.5 h-3.5 text-amber-600" />
              <span>Ask Tutor How to Fix Weak Topics</span>
            </button>
          </div>
        </div>
      )}

      {/* Recommended Lessons */}
      {recommendedLessons.length > 0 && (
        <div className="space-y-3">
          <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider">
            Recommended Revision Lessons
          </h3>
          {recommendedLessons.map((rec) => (
            <Link
              key={rec.lessonId}
              to={`/courses/course-ml-001/lesson/${rec.lessonId}`}
              className="flex items-center justify-between p-3 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 transition-colors"
            >
              <span className="text-xs font-semibold text-slate-800">{rec.title}</span>
              <ArrowRight className="w-4 h-4 text-brand-600" />
            </Link>
          ))}
        </div>
      )}

      {/* Action Footer */}
      <div className="flex items-center justify-between pt-4 border-t border-slate-100">
        {onRetake && (
          <Button onClick={onRetake} variant="outline" size="sm" icon={RotateCcw}>
            Retake Quiz
          </Button>
        )}
        <Link to="/courses">
          <Button variant="primary" size="sm" icon={ArrowRight} iconPosition="right">
            Back to Course
          </Button>
        </Link>
      </div>
    </div>
  );
};
