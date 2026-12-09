import React, { useState } from 'react';
import { Send, Paperclip } from 'lucide-react';

interface TutorInputProps {
  onSend: (text: string) => void;
  isLoading: boolean;
}

export const TutorInput: React.FC<TutorInputProps> = ({ onSend, isLoading }) => {
  const [text, setText] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim() || isLoading) return;
    onSend(text);
    setText('');
  };

  return (
    <form onSubmit={handleSubmit} className="p-3 bg-white border-t border-slate-200">
      <div className="flex items-center gap-2 bg-slate-50 rounded-xl border border-slate-200 focus-within:border-violet-500 focus-within:ring-1 focus-within:ring-violet-500 p-2 transition-all">
        <button
          type="button"
          className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-200/60"
          title="Attach context file or notes (Simulated)"
        >
          <Paperclip className="w-4 h-4" />
        </button>
        <input
          type="text"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Ask TutorGPT anything about this lesson or problem..."
          className="flex-1 bg-transparent text-xs text-slate-800 placeholder-slate-400 focus:outline-none"
        />
        <button
          type="submit"
          disabled={!text.trim() || isLoading}
          className="p-2 rounded-lg bg-violet-600 text-white hover:bg-violet-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors shadow-soft-sm"
        >
          <Send className="w-4 h-4" />
        </button>
      </div>
    </form>
  );
};
