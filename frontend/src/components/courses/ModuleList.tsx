import React from 'react';
import { Module } from '../../types';
import { ModuleCard } from './ModuleCard';

interface ModuleListProps {
  modules: Module[];
  courseId: string;
}

export const ModuleList: React.FC<ModuleListProps> = ({ modules, courseId }) => {
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-bold text-slate-900 tracking-tight">Course Syllabus & Modules</h2>
        <span className="text-xs text-slate-500 font-medium">{modules.length} Modules Total</span>
      </div>
      <div className="space-y-4">
        {modules.map((mod, idx) => (
          <ModuleCard key={mod.id} module={mod} courseId={courseId} defaultExpanded={idx === 1 || idx === 0} />
        ))}
      </div>
    </div>
  );
};
