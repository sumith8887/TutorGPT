import React from 'react';
import { ActivityDay } from '../../types';

interface ActivityChartProps {
  activity: ActivityDay[];
}

function formatDayLabel(rawDate: string): string {
  if (/^\d{4}-\d{2}-\d{2}$/.test(rawDate)) {
    const [, month, day] = rawDate.split('-');
    return `${Number(month)}/${Number(day)}`;
  }
  return rawDate;
}

export const ActivityChart: React.FC<ActivityChartProps> = ({ activity }) => {
  const maxHours = Math.max(...activity.map((a) => a.hoursSpent), 1);

  return (
    <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-soft-sm space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-base font-bold text-slate-900 tracking-tight">Learning Activity</h3>
        <span className="text-xs text-slate-400 font-medium">Hours spent per day</span>
      </div>
      {activity.length === 0 ? (
        <p className="text-xs text-slate-400 py-8 text-center">No study activity recorded yet.</p>
      ) : (
        <div className="flex items-end justify-between h-44 pt-4 px-1 border-b border-slate-100 gap-1 sm:gap-2 overflow-x-auto">
          {activity.map((day) => {
            const heightPercent = day.hoursSpent > 0 ? Math.max(8, Math.round((day.hoursSpent / maxHours) * 100)) : 4;
            return (
              <div key={day.date} className="flex-1 min-w-[18px] flex flex-col items-center gap-1.5 h-full justify-end group">
                <span className="text-[10px] font-semibold text-slate-500 opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap">
                  {day.hoursSpent}h
                </span>
                <div
                  className={`w-full max-w-[24px] rounded-t-md transition-all duration-300 ${
                    day.hoursSpent > 0 ? 'bg-brand-500 hover:bg-brand-600 shadow-soft-sm' : 'bg-slate-200'
                  }`}
                  style={{ height: `${heightPercent}%` }}
                  title={`${day.date}: ${day.hoursSpent}h (${day.lessonsCompleted} lessons)`}
                />
                <span className="text-[10px] font-semibold text-slate-500 whitespace-nowrap">
                  {formatDayLabel(day.date)}
                </span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
