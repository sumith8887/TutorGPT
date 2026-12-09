import React from 'react';
import { Assignment } from '../../types';
import { Calendar, Award } from 'lucide-react';

interface AssignmentDetailsProps {
  assignment: Assignment;
}

export const AssignmentDetails: React.FC<AssignmentDetailsProps> = ({ assignment }) => {
  return (
    <div className="bg-white p-6 sm:p-8 rounded-2xl border border-slate-200 shadow-soft-sm space-y-6">
      <div className="space-y-2 pb-4 border-b border-slate-100">
        <span className="text-xs font-bold text-brand-600 uppercase">{assignment.courseTitle}</span>
        <h1 className="text-2xl font-bold text-slate-900">{assignment.title}</h1>
        <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500 pt-1">
          <span className="flex items-center gap-1">
            <Calendar className="w-4 h-4 text-slate-400" />
            Due: {new Date(assignment.dueDate).toLocaleString()}
          </span>
          <span className="flex items-center gap-1">
            <Award className="w-4 h-4 text-amber-500" />
            Max Points: {assignment.maxPoints}
          </span>
        </div>
      </div>

      <div className="space-y-3">
        <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider">Description</h3>
        <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">{assignment.description}</p>
      </div>

      <div className="space-y-3">
        <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider">Instructions & Guidelines</h3>
        <ul className="list-disc list-inside text-xs text-slate-600 space-y-1 bg-slate-50 p-4 rounded-xl border border-slate-100">
          {assignment.instructions.map((inst, i) => (
            <li key={i}>{inst}</li>
          ))}
        </ul>
      </div>
    </div>
  );
};
