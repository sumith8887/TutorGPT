import React from 'react';
import { Assignment } from '../../types';
import { Calendar } from 'lucide-react';
import { Link } from 'react-router-dom';

interface AssignmentCardProps {
  assignment: Assignment;
}

export const AssignmentCard: React.FC<AssignmentCardProps> = ({ assignment }) => {
  const getBadge = () => {
    switch (assignment.status) {
      case 'Graded':
        return <span className="px-2.5 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800">Graded ({assignment.submission?.gradePoints}/{assignment.maxPoints})</span>;
      case 'Submitted':
        return <span className="px-2.5 py-0.5 rounded text-[10px] font-bold bg-blue-100 text-blue-800">Submitted</span>;
      case 'Overdue':
        return <span className="px-2.5 py-0.5 rounded text-[10px] font-bold bg-red-100 text-red-800">Overdue</span>;
      case 'Pending':
      default:
        return <span className="px-2.5 py-0.5 rounded text-[10px] font-bold bg-amber-100 text-amber-800">Pending</span>;
    }
  };

  return (
    <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-soft-sm hover:shadow-soft-md transition-all flex flex-col justify-between space-y-4">
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-[10px] font-bold uppercase text-brand-600 tracking-wider">
            {assignment.courseTitle}
          </span>
          {getBadge()}
        </div>

        <h3 className="text-base font-bold text-slate-900 leading-snug">{assignment.title}</h3>
        <p className="text-xs text-slate-500 line-clamp-2 leading-relaxed">{assignment.description}</p>
      </div>

      <div className="flex items-center justify-between pt-3 border-t border-slate-100 text-xs">
        <span className="text-slate-400 flex items-center gap-1">
          <Calendar className="w-3.5 h-3.5" />
          Due: {new Date(assignment.dueDate).toLocaleDateString()}
        </span>
        <Link
          to={`/assignments/${assignment.id}`}
          className="font-bold text-brand-600 hover:text-brand-700"
        >
          View Details →
        </Link>
      </div>
    </div>
  );
};
