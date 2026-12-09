import React from 'react';
import { Note } from '../../types';
import { Tag } from 'lucide-react';

interface NotesViewerProps {
  note?: Note;
}

export const NotesViewer: React.FC<NotesViewerProps> = ({ note }) => {
  if (!note) {
    return (
      <div className="p-8 text-center text-slate-400 text-xs bg-white rounded-2xl border border-slate-200">
        No specific reading notes attached to this lesson.
      </div>
    );
  }

  return (
    <div className="bg-white p-6 sm:p-8 rounded-2xl border border-slate-200 shadow-soft-sm space-y-6">
      {/* Key Concepts Header */}
      {note.keyConcepts.length > 0 && (
        <div className="space-y-2">
          <div className="flex items-center gap-1.5 text-xs font-bold text-slate-500 uppercase tracking-wider">
            <Tag className="w-3.5 h-3.5 text-brand-600" />
            <span>Key Concepts & Topics Covered</span>
          </div>
          <div className="flex flex-wrap gap-2">
            {note.keyConcepts.map((concept) => (
              <span
                key={concept}
                className="px-3 py-1 rounded-full text-xs font-semibold bg-brand-50 text-brand-700 border border-brand-200"
              >
                {concept}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Markdown Content */}
      <div className="prose prose-slate max-w-none text-xs sm:text-sm leading-relaxed space-y-4">
        <div className="whitespace-pre-wrap font-sans bg-slate-50 p-6 rounded-xl border border-slate-100">
          {note.contentMarkdown}
        </div>
      </div>
    </div>
  );
};
