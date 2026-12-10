import React from 'react';
import { WeakTopic } from '../../types';
import { AlertCircle, ArrowRight, Sparkles } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useTutorContext } from '../../hooks/useTutorContext';

interface WeakTopicsProps {
  weakTopics: WeakTopic[];
}

export const WeakTopics: React.FC<WeakTopicsProps> = ({ weakTopics }) => {
  const { openTutor, setContext } = useTutorContext();

  const handleAskTutor = (wt: WeakTopic) => {
    setContext({
      contentType: 'progress',
      courseId: wt.courseId,
      courseTitle: wt.courseTitle,
      weakTopics: [wt.topic],
      topic: wt.topic,
    });
    openTutor();
  };

  return (
    <div className="bg-red-50/40 p-6 rounded-2xl border border-red-200 shadow-soft-sm space-y-4">
      <div className="flex items-center gap-2">
        <AlertCircle className="w-5 h-5 text-red-600" />
        <h3 className="text-base font-bold text-red-950 tracking-tight">Identified Weak Topics</h3>
      </div>
      <div className="space-y-3">
        {weakTopics.map((wt) => {
          const reviseUrl = wt.recommendedLessonId
            ? `/courses/${wt.courseId}/lesson/${wt.recommendedLessonId}`
            : `/courses/${wt.courseId}`;
          return (
            <div
              key={wt.id}
              className="p-4 bg-white rounded-xl border border-red-100 shadow-soft-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-slate-900">{wt.topic}</span>
                  <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-red-100 text-red-800">
                    {wt.accuracyPercentage}% Accuracy
                  </span>
                </div>
                <p className="text-[11px] text-slate-500">{wt.courseTitle}</p>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  onClick={() => handleAskTutor(wt)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-violet-50 text-violet-700 hover:bg-violet-100 text-xs font-semibold border border-violet-200 transition-colors"
                >
                  <Sparkles className="w-3.5 h-3.5 text-violet-600" />
                  <span>Ask Tutor Strategy</span>
                </button>
                <Link
                  to={reviseUrl}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-brand-600 text-white hover:bg-brand-700 text-xs font-semibold transition-colors"
                >
                  <span>Revise</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
