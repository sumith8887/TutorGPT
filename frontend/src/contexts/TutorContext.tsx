import React, { createContext, useContext, useState, useCallback } from 'react';
import { TutorActiveContext, TutorMessage, TutorPromptSuggestion } from '../types';
import { tutorService } from '../services/tutorService';

interface TutorContextType {
  isOpen: boolean;
  activeContext: TutorActiveContext;
  messages: TutorMessage[];
  suggestions: TutorPromptSuggestion[];
  isLoading: boolean;
  openTutor: () => void;
  closeTutor: () => void;
  toggleTutor: () => void;
  setContext: (context: Partial<TutorActiveContext>) => void;
  sendMessage: (text: string) => Promise<void>;
  clearHistory: () => void;
}

const defaultContext: TutorActiveContext = {
  contentType: 'general',
  courseTitle: 'General Learning',
};

const TutorContext = createContext<TutorContextType | undefined>(undefined);

export const TutorProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [activeContext, setActiveContextState] = useState<TutorActiveContext>(defaultContext);
  const [isLoading, setIsLoading] = useState(false);
  const [messages, setMessages] = useState<TutorMessage[]>([
    {
      id: 'welcome-msg',
      sender: 'tutor',
      text: '👋 Hi Alex! I am your TutorGPT assistant. I know what lesson or quiz question you are currently viewing. How can I help you learn today?',
      timestamp: 'Just now',
    },
  ]);

  const openTutor = useCallback(() => setIsOpen(true), []);
  const closeTutor = useCallback(() => setIsOpen(false), []);
  const toggleTutor = useCallback(() => setIsOpen((prev) => !prev), []);

  const setContext = useCallback((partialContext: Partial<TutorActiveContext>) => {
    setActiveContextState((prev) => ({
      ...prev,
      ...partialContext,
    }));
  }, []);

  const suggestions = tutorService.getSuggestedPrompts(activeContext);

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
      const res = await tutorService.sendMessage(text, activeContext);
      if (res.data) {
        setMessages((prev) => [...prev, res.data!]);
      }
    } catch (err) {
      console.error('Tutor error:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const clearHistory = () => {
    setMessages([
      {
        id: `welcome-${Date.now()}`,
        sender: 'tutor',
        text: 'History cleared. What topic or problem would you like to explore next?',
        timestamp: 'Just now',
      },
    ]);
  };

  return (
    <TutorContext.Provider
      value={{
        isOpen,
        activeContext,
        messages,
        suggestions,
        isLoading,
        openTutor,
        closeTutor,
        toggleTutor,
        setContext,
        sendMessage,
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
