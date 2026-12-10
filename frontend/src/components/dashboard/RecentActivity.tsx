import React from 'react';
import { PlayCircle, CheckCircle2, FileCode, BookOpen, Sparkles } from 'lucide-react';
import { RecentActivityItem } from '../../types';

interface RecentActivityProps {
  activities?: RecentActivityItem[];
}

export const RecentActivity: React.FC<RecentActivityProps> = ({ activities = [] }) => {
  const getStyle = (type: RecentActivityItem['activityType']) => {
    switch (type) {
      case 'quiz_submitted':
        return { icon: CheckCircle2, color: 'text-emerald-600 bg-emerald-50' };
      case 'coding_submitted':
      case 'assignment_submitted':
        return { icon: FileCode, color: 'text-purple-600 bg-purple-50' };
      case 'tutor_chat':
        return { icon: Sparkles, color: 'text-violet-600 bg-violet-50' };
      case 'course_enrolled':
        return { icon: BookOpen, color: 'text-amber-600 bg-amber-50' };
      case 'lesson_completed':
      default:
        return { icon: PlayCircle, color: 'text-brand-600 bg-brand-50' };
    }
  };

  return (
    <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-soft-sm space-y-4">
      <h3 className="text-base font-bold text-slate-900 tracking-tight">Recent Activity</h3>
      {activities.length === 0 ? (
        <p className="text-xs text-slate-400 py-4 text-center">
          No learning activity recorded yet. Complete a lesson or quiz to track your progress!
        </p>
      ) : (
        <div className="space-y-3">
          {activities.map((act) => {
            const { icon: Icon, color } = getStyle(act.activityType);
            return (
              <div key={act.id} className="flex items-center gap-3 p-2.5 rounded-xl hover:bg-slate-50 transition-colors">
                <div className={`p-2 rounded-xl shrink-0 ${color}`}>
                  <Icon className="w-4 h-4" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-semibold text-slate-800 truncate">{act.title}</p>
                  <p className="text-[11px] text-slate-400">{act.courseTitle}</p>
                </div>
                <span className="text-[10px] text-slate-400 font-medium whitespace-nowrap">
                  {new Date(act.createdAt).toLocaleDateString()}
                </span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
