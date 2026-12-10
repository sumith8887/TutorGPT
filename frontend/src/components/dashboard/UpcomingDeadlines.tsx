import React from 'react';
import { Calendar, ArrowUpRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Assignment } from '../../types';

interface UpcomingDeadlinesProps {
  assignments?: Assignment[];
}

export const UpcomingDeadlines: React.FC<UpcomingDeadlinesProps> = ({ assignments = [] }) => {
  const sorted = [...assignments]
    .sort((a, b) => new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime())
    .slice(0, 4);

  return (
    <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-soft-sm space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-base font-bold text-slate-900 tracking-tight">Upcoming Deadlines</h3>
        <Link to="/assignments" className="text-xs font-semibold text-brand-600 hover:text-brand-700">
          View All
        </Link>
      </div>
      {sorted.length === 0 ? (
        <p className="text-xs text-slate-400 py-4 text-center">No assignments scheduled at the moment.</p>
      ) : (
        <div className="space-y-3">
          {sorted.map((item) => {
            const daysLeft = Math.ceil((new Date(item.dueDate).getTime() - Date.now()) / (1000 * 3600 * 24));
            const isUrgent = item.status === 'Pending' && daysLeft <= 7;
            return (
              <div
                key={item.id}
                className="p-3.5 rounded-xl border border-slate-100 bg-slate-50/50 flex items-center justify-between hover:bg-slate-50 transition-colors"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs font-bold text-slate-800">{item.title}</span>
                    {isUrgent && (
                      <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-amber-100 text-amber-800">
                        Due Soon
                      </span>
                    )}
                    <span
                      className={`px-1.5 py-0.5 rounded text-[10px] font-semibold ${
                        item.status === 'Graded'
                          ? 'bg-emerald-100 text-emerald-700'
                          : item.status === 'Submitted'
                          ? 'bg-brand-100 text-brand-700'
                          : 'bg-slate-200 text-slate-700'
                      }`}
                    >
                      {item.status}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400 flex items-center gap-1">
                    <Calendar className="w-3 h-3" />
                    {item.courseTitle} • {new Date(item.dueDate).toLocaleDateString()}
                  </p>
                </div>
                <Link
                  to={`/assignments/${item.id}`}
                  className="p-2 rounded-lg text-slate-400 hover:text-brand-600 hover:bg-white transition-colors"
                >
                  <ArrowUpRight className="w-4 h-4" />
                </Link>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
