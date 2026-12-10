import React from 'react';
import { TutorMessage as MessageType } from '../../types';
import { Sparkles, User, Lightbulb, BookMarked, AlertTriangle } from 'lucide-react';

interface TutorMessageProps {
  message: MessageType;
}

export const TutorMessage: React.FC<TutorMessageProps> = ({ message }) => {
  const isUser = message.sender === 'user';

  return (
    <div className={`flex gap-3 ${isUser ? 'flex-row-reverse' : 'flex-row'} mb-4`}>
      {/* Sender Avatar */}
      <div
        className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 shadow-soft-sm ${
          isUser
            ? 'bg-slate-800 text-white'
            : message.isError
            ? 'bg-red-600 text-white'
            : 'bg-gradient-to-tr from-violet-600 to-indigo-600 text-white'
        }`}
      >
        {isUser ? (
          <User className="w-4 h-4" />
        ) : message.isError ? (
          <AlertTriangle className="w-4 h-4" />
        ) : (
          <Sparkles className="w-4 h-4 text-amber-300" />
        )}
      </div>

      {/* Message Bubble */}
      <div
        className={`max-w-[85%] rounded-2xl p-4 text-xs leading-relaxed ${
          isUser
            ? 'bg-brand-600 text-white rounded-tr-none'
            : message.isError
            ? 'bg-red-50 text-red-900 border border-red-200 shadow-soft-sm rounded-tl-none'
            : message.isHint
            ? 'bg-amber-50 text-slate-800 border border-amber-200 shadow-soft-sm rounded-tl-none'
            : 'bg-white text-slate-800 border border-slate-200/80 shadow-soft-sm rounded-tl-none'
        }`}
      >
        {message.isHint && !message.isError && (
          <div className="flex items-center gap-1.5 font-bold text-amber-800 mb-2">
            <Lightbulb className="w-4 h-4 text-amber-600" />
            <span>Learning Hint (No Quiz Spoiler)</span>
          </div>
        )}

        <div className="whitespace-pre-wrap font-sans">{message.text}</div>

        {/* Source Citations */}
        {!isUser && message.citations && message.citations.length > 0 && (
          <div className="mt-3 pt-2.5 border-t border-slate-100 space-y-1.5">
            <div className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-slate-500">
              <BookMarked className="w-3 h-3 text-violet-600" />
              <span>Retrieved Sources</span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {message.citations.map((cit) => (
                <span
                  key={cit.id}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-violet-50 border border-violet-200 text-[10px] text-violet-900 font-medium"
                  title={`Similarity: ${(cit.score * 100).toFixed(0)}%`}
                >
                  <span className="font-bold">{cit.source}:</span>
                  <span className="truncate max-w-[180px]">{cit.title}</span>
                  {cit.page_number ? <span className="text-violet-600">p.{cit.page_number}</span> : null}
                </span>
              ))}
            </div>
          </div>
        )}

        <div
          className={`mt-2 text-[10px] text-right font-medium ${
            isUser ? 'text-brand-100' : message.isError ? 'text-red-500' : 'text-slate-400'
          }`}
        >
          {message.timestamp}
        </div>
      </div>
    </div>
  );
};
