import React, { useState } from 'react';
import { Module } from '../../types';
import { LessonItem } from './LessonItem';
import { ChevronDown, ChevronUp } from 'lucide-react';

interface ModuleCardProps {
  module: Module;
  courseId: string;
  defaultExpanded?: boolean;
}

export const ModuleCard: React.FC<ModuleCardProps> = ({
  module,
  courseId,
  defaultExpanded = true,
}) => {
  const [isExpanded, setIsExpanded] = useState(defaultExpanded);

  const completedCount = module.lessons.filter((l) => l.completed).length;
  const totalCount = module.lessons.length;

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-soft-sm overflow-hidden transition-all">
      {/* Module Header Toggle */}
      <button
        onClick={() => setIsExpanded(!isExpanded)}
        className="w-full px-6 py-4 flex items-center justify-between bg-slate-50/60 hover:bg-slate-100/60 transition-colors text-left"
      >
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-8 h-8 rounded-xl bg-brand-50 text-brand-600 font-bold text-xs flex items-center justify-center shrink-0">
            {module.orderNumber}
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-bold uppercase text-slate-400">
                Module {module.orderNumber}
              </span>
              <span className="text-[10px] text-slate-400 font-medium">
                ({completedCount}/{totalCount} completed)
              </span>
            </div>
            <h3 className="text-sm font-bold text-slate-900 truncate">{module.title}</h3>
          </div>
        </div>

        <div className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg">
          {isExpanded ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
        </div>
      </button>

      {/* Module Description & Lesson List */}
      {isExpanded && (
        <div className="p-6 pt-3 space-y-3 border-t border-slate-100">
          <p className="text-xs text-slate-500 mb-3">{module.description}</p>
          <div className="space-y-2">
            {module.lessons.map((lesson) => (
              <LessonItem key={lesson.id} lesson={lesson} courseId={courseId} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
