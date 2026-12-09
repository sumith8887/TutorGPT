import React, { useEffect } from 'react';
import { useTutorContext } from '../../hooks/useTutorContext';
import { TutorContextHeader } from '../../components/tutor/TutorContextHeader';
import { TutorSuggestions } from '../../components/tutor/TutorSuggestions';
import { TutorMessage } from '../../components/tutor/TutorMessage';
import { TutorInput } from '../../components/tutor/TutorInput';
import { Sparkles, Trash2, Bot } from 'lucide-react';

export const Tutor: React.FC = () => {
  const {
    activeContext,
    messages,
    suggestions,
    isLoading,
    sendMessage,
    clearHistory,
    setContext,
  } = useTutorContext();

  useEffect(() => {
    setContext({
      contentType: 'general',
      courseTitle: 'Dedicated AI Tutor Studio',
    });
  }, [setContext]);

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="space-y-1">
        <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight flex items-center gap-2">
          <Bot className="w-7 h-7 text-violet-600" />
          <span>TutorGPT AI RAG Studio</span>
        </h1>
        <p className="text-xs text-slate-500">
          Ask questions, request step-by-step math derivations, code debugging, or weak-topic revision plans.
        </p>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-soft-sm overflow-hidden flex flex-col h-[calc(100vh-220px)] min-h-[500px]">
        <div className="p-4 bg-slate-950 text-white flex items-center justify-between border-b border-slate-800">
          <div className="flex items-center gap-3">
            <Sparkles className="w-5 h-5 text-amber-300" />
            <span className="text-xs font-bold">RAG Augmented Context active</span>
          </div>
          <button
            onClick={clearHistory}
            className="p-1.5 text-slate-400 hover:text-red-400 rounded-lg hover:bg-slate-800 transition-colors"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>

        <TutorContextHeader context={activeContext} />
        <TutorSuggestions suggestions={suggestions} onSelectSuggestion={sendMessage} />

        <div className="flex-1 p-6 overflow-y-auto space-y-4">
          {messages.map((msg) => (
            <TutorMessage key={msg.id} message={msg} />
          ))}
          {isLoading && (
            <div className="flex items-center gap-2 p-3 bg-slate-50 rounded-xl text-xs text-slate-500 animate-pulse">
              <Sparkles className="w-4 h-4 text-violet-600 animate-spin" />
              <span>Searching NPTEL vector embeddings & documents...</span>
            </div>
          )}
        </div>

        <TutorInput onSend={sendMessage} isLoading={isLoading} />
      </div>
    </div>
  );
};
