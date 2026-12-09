import React from 'react';
import { PlayCircle, CheckCircle2, FileCode } from 'lucide-react';

export const RecentActivity: React.FC = () => {
  const activities = [
    {
      id: 'a1',
      title: 'Completed Linear Regression Video',
      course: 'Machine Learning',
      time: '2 hours ago',
      icon: PlayCircle,
      color: 'text-brand-600 bg-brand-50',
    },
    {
      id: 'a2',
      title: 'Scored 85% on Normalization Quiz',
      course: 'DBMS',
      time: 'Yesterday',
      icon: CheckCircle2,
      color: 'text-emerald-600 bg-emerald-50',
    },
    {
      id: 'a3',
      title: 'Submitted Gradient Step Code',
      course: 'Machine Learning',
      time: '2 days ago',
      icon: FileCode,
      color: 'text-purple-600 bg-purple-50',
    },
  ];

  return (
    <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-soft-sm space-y-4">
      <h3 className="text-base font-bold text-slate-900 tracking-tight">Recent Activity</h3>
      <div className="space-y-3">
        {activities.map((act) => {
          const Icon = act.icon;
          return (
            <div key={act.id} className="flex items-center gap-3 p-2.5 rounded-xl hover:bg-slate-50 transition-colors">
              <div className={`p-2 rounded-xl shrink-0 ${act.color}`}>
                <Icon className="w-4 h-4" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-xs font-semibold text-slate-800 truncate">{act.title}</p>
                <p className="text-[11px] text-slate-400">{act.course}</p>
              </div>
              <span className="text-[10px] text-slate-400 font-medium whitespace-nowrap">{act.time}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
};
