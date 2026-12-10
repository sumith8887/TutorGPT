import {
  TutorActiveContext,
  TutorConversationSummary,
  TutorMessage,
  TutorPromptSuggestion,
} from '../types';
import { createServiceResponse, ServiceResponse } from './api';
import { supabase, ragServiceUrl, isMockMode } from '../lib/supabase';

export interface TutorChatResult {
  message: TutorMessage;
  conversationId: string;
}

export const tutorService = {
  getSuggestedPrompts(context: TutorActiveContext): TutorPromptSuggestion[] {
    switch (context.contentType) {
      case 'quiz':
        return [
          {
            id: 's-q1',
            label: '💡 Give me a hint',
            promptText: 'Can you give me a conceptual hint for this question without revealing the answer?',
            category: 'quiz',
          },
          {
            id: 's-q2',
            label: '📖 Explain core concept',
            promptText: 'Explain the underlying concept behind this question.',
            category: 'quiz',
          },
          {
            id: 's-q3',
            label: '❓ Key formula or rule?',
            promptText: 'What key formula or rule should I keep in mind here?',
            category: 'quiz',
          },
        ];
      case 'coding':
        return [
          {
            id: 's-c1',
            label: '🧭 Explain the approach',
            promptText: 'Explain the step-by-step approach needed to solve this problem.',
            category: 'coding',
          },
          {
            id: 's-c2',
            label: '🐛 Debug my code',
            promptText: 'Can you inspect my current code and point out any bugs or edge cases?',
            category: 'coding',
          },
          {
            id: 's-c3',
            label: '⚡ Complexity & shapes',
            promptText: 'What input shapes, edge cases, and time complexity should I check?',
            category: 'coding',
          },
        ];
      case 'progress':
        return [
          {
            id: 's-p1',
            label: '🎯 How to fix weak topics?',
            promptText: 'Why am I struggling on these weak topics and how should I revise them?',
            category: 'progress',
          },
          {
            id: 's-p2',
            label: '🗺️ Build a study plan',
            promptText: 'Based on my recent progress and weak topics, what should I study next?',
            category: 'progress',
          },
        ];
      case 'video':
      case 'notes':
      default:
        return [
          {
            id: 's-v1',
            label: '📝 Summarize this lesson',
            promptText: 'Summarize the core takeaways and main formulas of this lesson.',
            category: 'video',
          },
          {
            id: 's-v2',
            label: '💡 Real-world example',
            promptText: 'Give me a practical example of how this concept is applied.',
            category: 'video',
          },
          {
            id: 's-v3',
            label: '❓ Check my understanding',
            promptText: 'Ask me a short conceptual question to test my understanding of this topic.',
            category: 'video',
          },
        ];
    }
  },

  async sendMessage(
    userPrompt: string,
    context: TutorActiveContext,
    conversationId?: string | null
  ): Promise<ServiceResponse<TutorChatResult>> {
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const token = sessionData?.session?.access_token || '';

      if (!isMockMode && !token) {
        return createServiceResponse<TutorChatResult>(
          null,
          'Your session has expired. Please sign in again to use the AI Tutor.',
          true
        );
      }

      if (token || !isMockMode) {
        const response = await fetch(`${ragServiceUrl}/api/tutor/chat`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            message: userPrompt,
            conversation_id: conversationId || undefined,
            context: {
              contentType: context.contentType || 'general',
              courseId: context.courseId,
              courseTitle: context.courseTitle,
              provider: context.provider,
              moduleId: context.moduleId,
              moduleTitle: context.moduleTitle,
              lessonId: context.lessonId,
              lessonTitle: context.lessonTitle,
              topic: context.topic,
              quizId: context.quizId,
              questionId: context.questionId,
              questionText: context.questionText,
              problemId: context.problemId,
              codingProblem: context.problemTitle,
              problemTitle: context.problemTitle,
              language: context.language || 'Python',
              userCode: context.userCode,
              weakTopics: context.weakTopics,
              overallProgress: context.overallProgress,
            },
          }),
        });

        const data = await response.json().catch(() => ({}));
        if (!response.ok) {
          return createServiceResponse<TutorChatResult>(
            null,
            data?.detail || `AI Tutor service returned HTTP ${response.status}`,
            true
          );
        }

        const tutorReply: TutorMessage = {
          id: `msg-${Date.now()}`,
          sender: 'tutor',
          text: data.answer,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          isHint: context.contentType === 'quiz',
          citations: Array.isArray(data.citations) ? data.citations : [],
          retrievalStatus: data.retrieval_status,
          suggestedPrompts: Array.isArray(data.suggested_prompts) ? data.suggested_prompts : [],
          contextSnapshot: context,
        };

        return createServiceResponse(
          { message: tutorReply, conversationId: data.conversation_id },
          null,
          true
        );
      }
    } catch (err: any) {
      if (!isMockMode) {
        return createServiceResponse<TutorChatResult>(
          null,
          `Python RAG service is unreachable at ${ragServiceUrl}. Please verify the backend is running.`,
          true
        );
      }
      console.warn('Mock mode: RAG service unreachable, using explicit mock tutor reply.', err);
    }

    // Explicit mock-mode only response (never reached when VITE_DATA_SOURCE=supabase)
    await new Promise((res) => setTimeout(res, 250));
    let replyText = '';
    const isHint = context.contentType === 'quiz';

    if (context.contentType === 'quiz') {
      replyText =
        `[Mock Mode Hint] Context: ${context.questionText || 'Quiz Question'}\n\n` +
        `Think about how parameter step sizes affect convergence toward the minimum of the cost surface.`;
    } else if (context.contentType === 'coding') {
      replyText =
        `[Mock Mode Guide] Problem: ${context.problemTitle || 'Coding Exercise'} (${context.language || 'Python'})\n\n` +
        `Verify matrix shapes before computing dot products and test with small sample arrays first.`;
    } else if (context.contentType === 'progress') {
      replyText =
        `[Mock Mode Revision] Weak topic: ${context.weakTopics?.[0] || 'Core Concepts'}\n\n` +
        `Revisit the corresponding lesson notes and attempt a short practice quiz.`;
    } else {
      replyText =
        `[Mock Mode] Context: ${context.lessonTitle || context.courseTitle || 'General Learning'}\n\n` +
        `Enable Supabase mode and run the Python RAG service for vector-retrieved citations and LLM responses.`;
    }

    const mockReply: TutorMessage = {
      id: `msg-${Date.now()}`,
      sender: 'tutor',
      text: replyText,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      isHint,
      citations: [],
      contextSnapshot: context,
    };
    return createServiceResponse({
      message: mockReply,
      conversationId: conversationId || `mock-conv-${Date.now()}`,
    });
  },

  async getConversations(): Promise<ServiceResponse<TutorConversationSummary[]>> {
    if (isMockMode) return createServiceResponse([]);
    try {
      const { data: authData } = await supabase.auth.getUser();
      if (!authData?.user) return createServiceResponse([], null, true);

      const { data, error } = await supabase
        .from('tutor_conversations')
        .select('id, title, course_id, updated_at')
        .eq('user_id', authData.user.id)
        .order('updated_at', { ascending: false })
        .limit(15);

      if (error) return createServiceResponse([], error.message, true);
      return createServiceResponse(
        (data || []).map((c: any) => ({
          id: c.id,
          title: c.title || 'Learning Session',
          courseId: c.course_id,
          updatedAt: c.updated_at,
        })),
        null,
        true
      );
    } catch (err: any) {
      return createServiceResponse([], err.message, true);
    }
  },

  async getConversationMessages(conversationId: string): Promise<ServiceResponse<TutorMessage[]>> {
    if (isMockMode) return createServiceResponse([]);
    try {
      const { data, error } = await supabase
        .from('tutor_messages')
        .select('*')
        .eq('conversation_id', conversationId)
        .order('timestamp', { ascending: true });

      if (error) return createServiceResponse([], error.message, true);
      return createServiceResponse(
        (data || []).map((m: any) => ({
          id: m.id,
          sender: m.sender,
          text: m.text,
          timestamp: new Date(m.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          citations: Array.isArray(m.citations) ? m.citations : [],
          suggestedPrompts: Array.isArray(m.suggested_prompts) ? m.suggested_prompts : [],
          contextSnapshot: m.context_snapshot || undefined,
          isHint: m.context_snapshot?.contentType === 'quiz' && m.sender === 'tutor',
        })),
        null,
        true
      );
    } catch (err: any) {
      return createServiceResponse([], err.message, true);
    }
  },
};
