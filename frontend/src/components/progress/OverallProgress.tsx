import React from 'react';
import { Award, Flame, Target } from 'lucide-react';

interface OverallProgressProps {
  overallPercentage: number;
  learningStreakDays: number;
  averageScorePercentage: number;
}

export const OverallProgress: React.FC<OverallProgressProps> = ({
  overallPercentage,
  learningStreakDays,
  averageScorePercentage,
}) => {
  return (
    <div className="bg-white p-6 sm:p-8 rounded-2xl border border-slate-200 shadow-soft-sm space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Overall Learning Progress</h2>
          <p className="text-xs text-slate-500">Across all enrolled NPTEL & SWAYAM courses</p>
        </div>
        <div className="text-right">
          <span className="text-3xl font-extrabold text-brand-600 tracking-tight">{overallPercentage}%</span>
          <p className="text-[10px] uppercase font-bold text-slate-400">Total Completion</p>
        </div>
      </div>

      <div className="w-full h-3 bg-slate-100 rounded-full overflow-hidden">
        <div
          className="h-full bg-gradient-to-r from-brand-600 via-indigo-600 to-violet-600 rounded-full transition-all duration-500"
          style={{ width: `${overallPercentage}%` }}
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 border-t border-slate-100">
        <div className="p-3 bg-brand-50/60 rounded-xl border border-brand-100 flex items-center gap-3">
          <Flame className="w-5 h-5 text-amber-500 shrink-0" />
          <div>
            <p className="text-xs font-bold text-slate-800">{learningStreakDays} Days Streak</p>
            <p className="text-[10px] text-slate-500">Active daily habit</p>
          </div>
        </div>

        <div className="p-3 bg-violet-50/60 rounded-xl border border-violet-100 flex items-center gap-3">
          <Award className="w-5 h-5 text-violet-600 shrink-0" />
          <div>
            <p className="text-xs font-bold text-slate-800">{averageScorePercentage}% Quiz Avg</p>
            <p className="text-[10px] text-slate-500">High mastery rating</p>
          </div>
        </div>

        <div className="p-3 bg-emerald-50/60 rounded-xl border border-emerald-100 flex items-center gap-3">
          <Target className="w-5 h-5 text-emerald-600 shrink-0" />
          <div>
            <p className="text-xs font-bold text-slate-800">Target 80%</p>
            <p className="text-[10px] text-slate-500">Target goal</p>
          </div>
        </div>
      </div>
    </div>
  );
};
