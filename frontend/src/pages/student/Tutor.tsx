import React, { useEffect } from 'react';
import { useTutorContext } from '../../hooks/useTutorContext';
import { TutorContextHeader } from '../../components/tutor/TutorContextHeader';
import { TutorSuggestions } from '../../components/tutor/TutorSuggestions';
import { TutorMessage } from '../../components/tutor/TutorMessage';
import { TutorInput } from '../../components/tutor/TutorInput';
import { Sparkles, Plus, Bot, History } from 'lucide-react';

export const Tutor: React.FC = () => {
  const {
    activeContext,
    activeConversationId,
    conversations,
    messages,
    suggestions,
    isLoading,
    sendMessage,
    loadConversation,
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

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Conversation History Sidebar */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-soft-sm p-4 space-y-3 h-fit">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
              <History className="w-4 h-4 text-violet-600" />
              Conversations
            </span>
            <button
              onClick={clearHistory}
              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-violet-50 text-violet-700 hover:bg-violet-100 text-[11px] font-bold"
            >
              <Plus className="w-3 h-3" />
              New
            </button>
          </div>
          {conversations.length === 0 ? (
            <p className="text-[11px] text-slate-400">Your saved tutor sessions will appear here.</p>
          ) : (
            <div className="space-y-1.5 max-h-96 overflow-y-auto">
              {conversations.map((conv) => (
                <button
                  key={conv.id}
                  onClick={() => loadConversation(conv.id)}
                  className={`w-full text-left p-2.5 rounded-xl text-xs transition-colors border ${
                    activeConversationId === conv.id
                      ? 'bg-violet-50 border-violet-200 text-violet-900 font-bold'
                      : 'bg-slate-50 border-slate-100 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <p className="truncate">{conv.title}</p>
                  <p className="text-[10px] text-slate-400 mt-0.5">
                    {new Date(conv.updatedAt).toLocaleDateString()}
                  </p>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Main Chat Studio */}
        <div className="lg:col-span-3 bg-white rounded-2xl border border-slate-200 shadow-soft-sm overflow-hidden flex flex-col h-[calc(100vh-220px)] min-h-[500px]">
          <div className="p-4 bg-slate-950 text-white flex items-center justify-between border-b border-slate-800">
            <div className="flex items-center gap-3">
              <Sparkles className="w-5 h-5 text-amber-300" />
              <span className="text-xs font-bold">RAG Augmented Context Active</span>
            </div>
            <button
              onClick={clearHistory}
              className="px-2.5 py-1 text-xs text-slate-300 hover:text-white rounded-lg hover:bg-slate-800 transition-colors"
            >
              New Chat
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
                <span>Searching course vector embeddings &amp; documents...</span>
              </div>
            )}
          </div>

          <TutorInput onSend={sendMessage} isLoading={isLoading} />
        </div>
      </div>
    </div>
  );
};
