import React from 'react';
import { LessonSummary } from '../../types';
import { Link } from 'react-router-dom';
import { PlayCircle, FileText, HelpCircle, Code, CheckCircle2, Circle } from 'lucide-react';

interface LessonItemProps {
  lesson: LessonSummary;
  courseId: string;
}

export const LessonItem: React.FC<LessonItemProps> = ({ lesson, courseId }) => {
  const getIcon = () => {
    switch (lesson.type) {
      case 'quiz':
        return <HelpCircle className="w-4 h-4 text-amber-500" />;
      case 'coding':
        return <Code className="w-4 h-4 text-emerald-500" />;
      case 'notes':
        return <FileText className="w-4 h-4 text-purple-500" />;
      case 'video':
      default:
        return <PlayCircle className="w-4 h-4 text-brand-600" />;
    }
  };

  const getTargetUrl = () => {
    if (lesson.type === 'quiz') return `/quiz/${lesson.id}`;
    if (lesson.type === 'coding') return `/coding/${lesson.id}`;
    if (lesson.type === 'notes') return `/notes/${lesson.id}`;
    return `/courses/${courseId}/lesson/${lesson.id}`;
  };

  return (
    <Link
      to={getTargetUrl()}
      className="flex items-center justify-between p-3 rounded-xl bg-slate-50/70 hover:bg-slate-100/90 border border-slate-100 transition-all group"
    >
      <div className="flex items-center gap-3 min-w-0">
        <div className="p-1.5 rounded-lg bg-white shadow-soft-sm shrink-0">{getIcon()}</div>
        <div className="min-w-0">
          <p className="text-xs font-semibold text-slate-800 group-hover:text-brand-600 transition-colors truncate">
            {lesson.title}
          </p>
          <span className="text-[10px] text-slate-400 font-medium capitalize">
            {lesson.type} • {lesson.duration}
          </span>
        </div>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        {lesson.completed ? (
          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-600">
            <CheckCircle2 className="w-4 h-4" />
            <span className="hidden sm:inline">Completed</span>
          </span>
        ) : (
          <Circle className="w-4 h-4 text-slate-300 group-hover:text-brand-400 transition-colors" />
        )}
      </div>
    </Link>
  );
};
