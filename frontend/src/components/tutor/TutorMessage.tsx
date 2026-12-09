import React from 'react';
import { TutorMessage as MessageType } from '../../types';
import { Sparkles, User, Lightbulb } from 'lucide-react';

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
            : 'bg-gradient-to-tr from-violet-600 to-indigo-600 text-white'
        }`}
      >
        {isUser ? <User className="w-4 h-4" /> : <Sparkles className="w-4 h-4 text-amber-300" />}
      </div>

      {/* Message Bubble */}
      <div
        className={`max-w-[85%] rounded-2xl p-4 text-xs leading-relaxed ${
          isUser
            ? 'bg-brand-600 text-white rounded-tr-none'
            : message.isHint
            ? 'bg-amber-50 text-slate-800 border border-amber-200 shadow-soft-sm rounded-tl-none'
            : 'bg-white text-slate-800 border border-slate-200/80 shadow-soft-sm rounded-tl-none'
        }`}
      >
        {message.isHint && (
          <div className="flex items-center gap-1.5 font-bold text-amber-800 mb-2">
            <Lightbulb className="w-4 h-4 text-amber-600" />
            <span>Learning Hint (No Quiz Spoiler)</span>
          </div>
        )}
        <div className="whitespace-pre-wrap font-sans">{message.text}</div>
        <div
          className={`mt-2 text-[10px] text-right font-medium ${
            isUser ? 'text-brand-100' : 'text-slate-400'
          }`}
        >
          {message.timestamp}
        </div>
      </div>
    </div>
  );
};
