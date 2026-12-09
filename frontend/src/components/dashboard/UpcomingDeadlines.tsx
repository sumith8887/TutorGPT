import React from 'react';
import { Calendar, ArrowUpRight } from 'lucide-react';
import { Link } from 'react-router-dom';

export const UpcomingDeadlines: React.FC = () => {
  const deadlines = [
    {
      id: 'assign-ml-01',
      title: 'Gradient Descent NumPy Script',
      course: 'Machine Learning',
      dueDate: 'Sept 25, 23:59',
      status: 'Pending',
      urgent: true,
    },
    {
      id: 'assign-db-02',
      title: 'SQL Normalization Assignment',
      course: 'DBMS',
      dueDate: 'Sept 30, 23:59',
      status: 'Submitted',
      urgent: false,
    },
  ];

  return (
    <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-soft-sm space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-base font-bold text-slate-900 tracking-tight">Upcoming Deadlines</h3>
        <Link to="/assignments" className="text-xs font-semibold text-brand-600 hover:text-brand-700">
          View All
        </Link>
      </div>
      <div className="space-y-3">
        {deadlines.map((item) => (
          <div
            key={item.id}
            className="p-3.5 rounded-xl border border-slate-100 bg-slate-50/50 flex items-center justify-between hover:bg-slate-50 transition-colors"
          >
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-slate-800">{item.title}</span>
                {item.urgent && (
                  <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-amber-100 text-amber-800">
                    Due Soon
                  </span>
                )}
              </div>
              <p className="text-[11px] text-slate-400 flex items-center gap-1">
                <Calendar className="w-3 h-3" />
                {item.course} • {item.dueDate}
              </p>
            </div>
            <Link
              to={`/assignments/${item.id}`}
              className="p-2 rounded-lg text-slate-400 hover:text-brand-600 hover:bg-white transition-colors"
            >
              <ArrowUpRight className="w-4 h-4" />
            </Link>
          </div>
        ))}
      </div>
    </div>
  );
};
