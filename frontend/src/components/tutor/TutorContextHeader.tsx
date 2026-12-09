import React from 'react';
import { TutorActiveContext } from '../../types';
import { Sparkles, BookOpen, FileText, HelpCircle, Code, TrendingUp } from 'lucide-react';

interface TutorContextHeaderProps {
  context: TutorActiveContext;
}

export const TutorContextHeader: React.FC<TutorContextHeaderProps> = ({ context }) => {
  const getContextIcon = () => {
    switch (context.contentType) {
      case 'quiz':
        return <HelpCircle className="w-4 h-4 text-amber-500" />;
      case 'coding':
        return <Code className="w-4 h-4 text-emerald-500" />;
      case 'progress':
        return <TrendingUp className="w-4 h-4 text-brand-500" />;
      case 'notes':
        return <FileText className="w-4 h-4 text-purple-500" />;
      case 'video':
      default:
        return <BookOpen className="w-4 h-4 text-indigo-500" />;
    }
  };

  return (
    <div className="bg-slate-900 text-slate-200 px-5 py-3.5 border-b border-slate-800 flex items-center justify-between shadow-soft-sm">
      <div className="flex items-center gap-3 min-w-0">
        <div className="w-8 h-8 rounded-xl bg-violet-600/20 border border-violet-500/30 flex items-center justify-center shrink-0">
          {getContextIcon()}
        </div>
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="text-[10px] uppercase font-bold text-violet-400 tracking-wider">
              You are asking about
            </span>
            <span className="inline-flex items-center gap-1 text-[10px] bg-slate-800 text-slate-300 px-1.5 py-0.5 rounded font-mono">
              <Sparkles className="w-2.5 h-2.5 text-amber-400" />
              RAG Active Context
            </span>
          </div>
          <p className="text-xs font-semibold text-white truncate">
            {context.courseTitle || 'Machine Learning'}
            {context.moduleTitle && ` → ${context.moduleTitle}`}
            {context.lessonTitle && ` → ${context.lessonTitle}`}
            {context.questionText && ` → "${context.questionText.slice(0, 30)}..."`}
            {context.problemTitle && ` → ${context.problemTitle}`}
          </p>
        </div>
      </div>
    </div>
  );
};
