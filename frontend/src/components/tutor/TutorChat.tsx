import React, { useRef, useEffect } from 'react';
import { useTutorContext } from '../../hooks/useTutorContext';
import { TutorContextHeader } from './TutorContextHeader';
import { TutorSuggestions } from './TutorSuggestions';
import { TutorMessage } from './TutorMessage';
import { TutorInput } from './TutorInput';
import { X, Sparkles, Plus, History } from 'lucide-react';

export const TutorChat: React.FC = () => {
  const {
    isOpen,
    closeTutor,
    activeContext,
    activeConversationId,
    conversations,
    messages,
    suggestions,
    isLoading,
    sendMessage,
    loadConversation,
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
            className="flex items-center gap-1 px-2 py-1 text-[11px] font-semibold text-slate-300 hover:text-white rounded-lg hover:bg-slate-800 transition-colors"
            title="Start New Conversation"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>New</span>
          </button>
          <button
            onClick={closeTutor}
            className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors"
            aria-label="Close AI Tutor"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Saved Conversations Switcher */}
      {conversations.length > 0 && (
        <div className="px-4 py-2 bg-slate-900/95 border-b border-slate-800 flex items-center gap-2 text-[11px] text-slate-300">
          <History className="w-3.5 h-3.5 text-violet-400 shrink-0" />
          <select
            value={activeConversationId || ''}
            onChange={(e) => {
              if (e.target.value) loadConversation(e.target.value);
              else clearHistory();
            }}
            className="flex-1 bg-slate-800 border border-slate-700 rounded-lg px-2 py-1 text-[11px] text-slate-200 focus:outline-none"
            aria-label="Past conversations"
          >
            <option value="">Current / New Session</option>
            {conversations.map((conv) => (
              <option key={conv.id} value={conv.id}>
                {conv.title} ({new Date(conv.updatedAt).toLocaleDateString()})
              </option>
            ))}
          </select>
        </div>
      )}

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
            <span>TutorGPT is retrieving course context and synthesizing response...</span>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input Box */}
      <TutorInput onSend={sendMessage} isLoading={isLoading} />
    </div>
  );
};
