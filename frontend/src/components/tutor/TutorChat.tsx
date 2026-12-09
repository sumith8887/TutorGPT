import React, { useRef, useEffect } from 'react';
import { useTutorContext } from '../../hooks/useTutorContext';
import { TutorContextHeader } from './TutorContextHeader';
import { TutorSuggestions } from './TutorSuggestions';
import { TutorMessage } from './TutorMessage';
import { TutorInput } from './TutorInput';
import { X, Sparkles, Trash2 } from 'lucide-react';

export const TutorChat: React.FC = () => {
  const {
    isOpen,
    closeTutor,
    activeContext,
    messages,
    suggestions,
    isLoading,
    sendMessage,
    clearHistory,
  } = useTutorContext();

  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isOpen]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-y-0 right-0 z-50 w-full sm:w-[420px] lg:w-[460px] bg-slate-50 border-l border-slate-200 shadow-soft-xl flex flex-col transition-all duration-300 animate-slide-in">
      {/* Top Drawer Title Bar */}
      <div className="h-16 px-5 bg-slate-950 text-white flex items-center justify-between border-b border-slate-800 shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-violet-600 to-indigo-600 flex items-center justify-center text-white shadow-soft-sm">
            <Sparkles className="w-4 h-4 text-amber-300" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-white tracking-tight leading-none">
              Tutor<span className="text-violet-400">GPT</span> Assistant
            </h2>
            <p className="text-[10px] text-slate-400 font-medium">Personalized RAG Tutor</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={clearHistory}
            className="p-1.5 text-slate-400 hover:text-red-400 rounded-lg hover:bg-slate-800 transition-colors"
            title="Clear Chat History"
          >
            <Trash2 className="w-4 h-4" />
          </button>
          <button
            onClick={closeTutor}
            className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Active Page Context Banner */}
      <TutorContextHeader context={activeContext} />

      {/* Contextual Prompt Suggestions */}
      <TutorSuggestions suggestions={suggestions} onSelectSuggestion={sendMessage} />

      {/* Messages Scroll Area */}
      <div className="flex-1 p-4 overflow-y-auto space-y-3">
        {messages.map((msg) => (
          <TutorMessage key={msg.id} message={msg} />
        ))}
        {isLoading && (
          <div className="flex items-center gap-2 p-3 bg-white rounded-xl border border-slate-200 text-xs text-slate-500 animate-pulse">
            <Sparkles className="w-4 h-4 text-violet-600 animate-spin" />
            <span>TutorGPT is analyzing course context and notes...</span>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input Box */}
      <TutorInput onSend={sendMessage} isLoading={isLoading} />
    </div>
  );
};
