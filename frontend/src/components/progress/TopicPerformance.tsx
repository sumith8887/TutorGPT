import React from 'react';
import { TopicPerformance as TopicType } from '../../types';

interface TopicPerformanceProps {
  topics: TopicType[];
}

export const TopicPerformance: React.FC<TopicPerformanceProps> = ({ topics }) => {
  return (
    <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-soft-sm space-y-4">
      <h3 className="text-base font-bold text-slate-900 tracking-tight">Topic Mastery Matrix</h3>
      {topics.length === 0 ? (
        <p className="text-xs text-slate-400 py-4 text-center">
          Attempt a course quiz to measure your topic-by-topic mastery.
        </p>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {topics.map((t) => {
            let badgeStyle = 'bg-slate-100 text-slate-700';
            if (t.status === 'Strong') badgeStyle = 'bg-emerald-50 text-emerald-800 border border-emerald-200';
            if (t.status === 'Weak') badgeStyle = 'bg-red-50 text-red-800 border border-red-200';
            if (t.status === 'Average') badgeStyle = 'bg-amber-50 text-amber-800 border border-amber-200';

            return (
              <div key={t.topic} className="p-3.5 rounded-xl border border-slate-100 bg-slate-50/40 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-900 truncate">{t.topic}</span>
                  <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${badgeStyle}`}>
                    {t.status}
                  </span>
                </div>
                <div className="flex items-center justify-between text-[11px] text-slate-500">
                  <span>Category: {t.category}</span>
                  <span className="font-semibold text-slate-700">{t.accuracyPercentage}% Accuracy</span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
