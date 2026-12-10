import React, { createContext, useContext, useState, useCallback, useEffect } from 'react';
import {
  TutorActiveContext,
  TutorConversationSummary,
  TutorMessage,
  TutorPromptSuggestion,
} from '../types';
import { tutorService } from '../services/tutorService';
import { useAuth } from '../hooks/useAuth';

interface TutorContextType {
  isOpen: boolean;
  activeContext: TutorActiveContext;
  activeConversationId: string | null;
  conversations: TutorConversationSummary[];
  messages: TutorMessage[];
  suggestions: TutorPromptSuggestion[];
  isLoading: boolean;
  openTutor: () => void;
  closeTutor: () => void;
  toggleTutor: () => void;
  setContext: (context: Partial<TutorActiveContext>) => void;
  sendMessage: (text: string) => Promise<void>;
  loadConversation: (conversationId: string) => Promise<void>;
  clearHistory: () => void;
}

const defaultContext: TutorActiveContext = {
  contentType: 'general',
  courseTitle: 'General Learning',
};

const TutorContext = createContext<TutorContextType | undefined>(undefined);

function buildWelcomeMessage(userName?: string): TutorMessage {
  const greetingName = userName ? ` ${userName.split(' ')[0]}` : '';
  return {
    id: 'welcome-msg',
    sender: 'tutor',
    text: `Hi${greetingName}! I am your TutorGPT assistant. I can see the course, lesson, quiz question, or coding problem you are working on. How can I help you learn today?`,
    timestamp: 'Just now',
  };
}

export const TutorProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, isAuthenticated } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const [activeContext, setActiveContextState] = useState<TutorActiveContext>(defaultContext);
  const [activeConversationId, setActiveConversationId] = useState<string | null>(null);
  const [conversations, setConversations] = useState<TutorConversationSummary[]>([]);
  const [dynamicPrompts, setDynamicPrompts] = useState<string[] | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [messages, setMessages] = useState<TutorMessage[]>([buildWelcomeMessage(user?.name)]);

  useEffect(() => {
    setMessages((prev) => {
      if (prev.length === 1 && prev[0].id === 'welcome-msg') {
        return [buildWelcomeMessage(user?.name)];
      }
      return prev;
    });
  }, [user?.name]);

  const refreshConversations = useCallback(async () => {
    if (!isAuthenticated) {
      setConversations([]);
      return;
    }
    const res = await tutorService.getConversations();
    if (res.data) {
      setConversations(res.data);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    if (isAuthenticated) {
      refreshConversations();
    } else {
      setConversations([]);
      setActiveConversationId(null);
      setMessages([buildWelcomeMessage()]);
    }
  }, [isAuthenticated, refreshConversations]);

  const openTutor = useCallback(() => setIsOpen(true), []);
  const closeTutor = useCallback(() => setIsOpen(false), []);
  const toggleTutor = useCallback(() => setIsOpen((prev) => !prev), []);

  const setContext = useCallback((partialContext: Partial<TutorActiveContext>) => {
    setActiveContextState((prev) => ({
      ...prev,
      ...partialContext,
    }));
    setDynamicPrompts(null);
  }, []);

  const baseSuggestions = tutorService.getSuggestedPrompts(activeContext);
  const suggestions: TutorPromptSuggestion[] = dynamicPrompts?.length
    ? dynamicPrompts.map((promptText, i) => ({
        id: `dyn-${i}`,
        label: promptText.length > 42 ? `${promptText.slice(0, 39)}...` : promptText,
        promptText,
        category: activeContext.contentType,
      }))
    : baseSuggestions;

  const sendMessage = async (text: string) => {
    if (!text.trim() || isLoading) return;

    const userMsg: TutorMessage = {
      id: `user-${Date.now()}`,
      sender: 'user',
      text,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setMessages((prev) => [...prev, userMsg]);
    setIsLoading(true);

    try {
      const res = await tutorService.sendMessage(text, activeContext, activeConversationId);
      if (res.data) {
        setActiveConversationId(res.data.conversationId);
        setMessages((prev) => [...prev, res.data!.message]);
        if (res.data.message.suggestedPrompts?.length) {
          setDynamicPrompts(res.data.message.suggestedPrompts);
        }
        refreshConversations();
      } else {
        setMessages((prev) => [
          ...prev,
          {
            id: `err-${Date.now()}`,
            sender: 'tutor',
            text: res.error || 'Unable to reach the AI Tutor service right now. Please try again.',
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            isError: true,
          },
        ]);
      }
    } catch (err: any) {
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          sender: 'tutor',
          text: err?.message || 'Unexpected error communicating with AI Tutor.',
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          isError: true,
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  const loadConversation = async (conversationId: string) => {
    setIsLoading(true);
    const res = await tutorService.getConversationMessages(conversationId);
    if (res.data) {
      setActiveConversationId(conversationId);
      setMessages(res.data.length > 0 ? res.data : [buildWelcomeMessage(user?.name)]);
    }
    setIsLoading(false);
  };

  const clearHistory = () => {
    setActiveConversationId(null);
    setDynamicPrompts(null);
    setMessages([buildWelcomeMessage(user?.name)]);
  };

  return (
    <TutorContext.Provider
      value={{
        isOpen,
        activeContext,
        activeConversationId,
        conversations,
        messages,
        suggestions,
        isLoading,
        openTutor,
        closeTutor,
        toggleTutor,
        setContext,
        sendMessage,
        loadConversation,
        clearHistory,
      }}
    >
      {children}
    </TutorContext.Provider>
  );
};

export const useTutorContext = (): TutorContextType => {
  const context = useContext(TutorContext);
  if (!context) {
    throw new Error('useTutorContext must be used within a TutorProvider');
  }
  return context;
};
