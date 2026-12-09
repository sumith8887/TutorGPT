import React from 'react';
import { ActivityDay } from '../../types';

interface ActivityChartProps {
  activity: ActivityDay[];
}

export const ActivityChart: React.FC<ActivityChartProps> = ({ activity }) => {
  const maxHours = Math.max(...activity.map((a) => a.hoursSpent), 1);

  return (
    <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-soft-sm space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-base font-bold text-slate-900 tracking-tight">Weekly Learning Activity</h3>
        <span className="text-xs text-slate-400 font-medium">Hours spent per day</span>
      </div>
      <div className="flex items-end justify-between h-40 pt-4 px-2 border-b border-slate-100 gap-2">
        {activity.map((day) => {
          const heightPercent = Math.round((day.hoursSpent / maxHours) * 100);
          return (
            <div key={day.date} className="flex-1 flex flex-col items-center gap-2 h-full justify-end group">
              <span className="text-[10px] font-semibold text-slate-400 opacity-0 group-hover:opacity-100 transition-opacity">
                {day.hoursSpent}h
              </span>
              <div
                className="w-full max-w-[28px] bg-brand-500 hover:bg-brand-600 rounded-t-lg transition-all duration-300 shadow-soft-sm"
                style={{ height: `${heightPercent}%` }}
              />
              <span className="text-xs font-semibold text-slate-600">{day.date}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
};
