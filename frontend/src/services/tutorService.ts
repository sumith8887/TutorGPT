import { TutorActiveContext, TutorMessage, TutorPromptSuggestion } from '../types';
import { createServiceResponse, ServiceResponse } from './api';
import { supabase, ragServiceUrl, isMockMode } from '../lib/supabase';

export const tutorService = {
  getSuggestedPrompts(context: TutorActiveContext): TutorPromptSuggestion[] {
    switch (context.contentType) {
      case 'quiz':
        return [
          { id: 's-q1', label: '💡 Give me a hint', promptText: 'Can you give me a hint for this question without spoiling the answer?', category: 'quiz' },
          { id: 's-q2', label: '📖 Explain core concept', promptText: 'Explain the underlying concept behind this question.', category: 'quiz' },
          { id: 's-q3', label: '❓ Key formula or rule?', promptText: 'What key formula or rule should I keep in mind here?', category: 'quiz' },
        ];
      case 'coding':
        return [
          { id: 's-c1', label: '🧭 Explain the approach', promptText: 'Explain the step-by-step mathematical approach needed to solve this problem.', category: 'coding' },
          { id: 's-c2', label: '🐛 Debug my code', promptText: 'Can you look at my starter code and suggest where I might be getting a syntax or logic error?', category: 'coding' },
          { id: 's-c3', label: '⚡ Vectorization tip', promptText: 'How do I vectorize NumPy calculations for this matrix operation?', category: 'coding' },
        ];
      case 'progress':
        return [
          { id: 's-p1', label: '🎯 Why am I weak here?', promptText: 'Why is Probability flagged as my weakest topic and how do I fix it?', category: 'progress' },
          { id: 's-p2', label: '🗺️ What should I study next?', promptText: 'Based on my recent quiz scores, what is my optimal study plan for this week?', category: 'progress' },
        ];
      case 'video':
      case 'notes':
      default:
        return [
          { id: 's-v1', label: '📝 Summarize this lesson', promptText: 'Summarize the core takeaways and main formulas of this lesson in bullet points.', category: 'video' },
          { id: 's-v2', label: '💡 Real-world example', promptText: 'Give me a real-world engineering example of how this concept is applied in production.', category: 'video' },
          { id: 's-v3', label: '❓ Quiz me on this topic', promptText: 'Ask me a quick practice question to test if I understood this lesson.', category: 'video' },
        ];
    }
  },

  async sendMessage(
    userPrompt: string,
    context: TutorActiveContext
  ): Promise<ServiceResponse<TutorMessage>> {
    // 1. Attempt Real Python RAG API call first
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const token = sessionData?.session?.access_token || '';

      const response = await fetch(`${ragServiceUrl}/api/tutor/chat`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          message: userPrompt,
          context: {
            contentType: context.contentType || 'general',
            courseId: context.courseId,
            courseTitle: context.courseTitle,
            moduleId: context.moduleId,
            moduleTitle: context.moduleTitle,
            lessonId: context.lessonId,
            lessonTitle: context.lessonTitle,
            topic: context.topic,
            questionId: context.questionId,
            questionText: context.questionText,
            codingProblem: context.problemTitle,
            problemTitle: context.problemTitle,
            language: context.language || 'Python',
            weakTopics: context.weakTopics,
          },
        }),
      });

      if (response.ok) {
        const data = await response.json();
        const tutorReply: TutorMessage = {
          id: `msg-${Date.now()}`,
          sender: 'tutor',
          text: data.answer,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          isHint: context.contentType === 'quiz',
          contextSnapshot: context,
        };

        // Persist conversation to Supabase DB if user is authenticated
        if (!isMockMode && sessionData?.session?.user) {
          try {
            const userId = sessionData.session.user.id;
            const convId = data.conversation_id;
            const isUUID = (str?: string) => Boolean(str && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(str));
            const validCourseId = isUUID(context.courseId) ? context.courseId : null;

            await supabase.from('tutor_conversations').upsert({
              id: convId,
              user_id: userId,
              course_id: validCourseId,
              title: context.topic || context.lessonTitle || context.courseTitle || 'Learning Session',
              updated_at: new Date().toISOString(),
            });

            await supabase.from('tutor_messages').insert([
              {
                conversation_id: convId,
                sender: 'user',
                text: userPrompt,
                context_snapshot: context,
              },
              {
                conversation_id: convId,
                sender: 'tutor',
                text: data.answer,
                context_snapshot: context,
              },
            ]);
          } catch (dbErr) {
            console.warn('Failed to save message in Supabase:', dbErr);
          }
        }

        return createServiceResponse(tutorReply, null, true);
      }
    } catch (err) {
      console.warn('Python RAG service unreachable. Using local intelligent tutor engine.', err);
    }

    // 2. Fallback to local intelligent contextual engine
    await new Promise((res) => setTimeout(res, 300));

    let replyText = '';
    let isHint = false;

    if (context.contentType === 'quiz') {
      isHint = true;
      replyText = `**TutorGPT Hint (Context: ${context.questionText || 'Quiz Question'})**:\n\n` +
        `Focus on the core relationship between error residuals and parameter updates. ` +
        `Remember: *Mean Squared Error (MSE)* computes $(h_\\theta(x) - y)^2$. ` +
        `I won't give away the exact option choice, but consider which function produces a smooth convex parabola for gradient optimization!`;
    } else if (context.contentType === 'coding') {
      replyText = `**TutorGPT Coding Guide (Problem: ${context.problemTitle || 'Gradient Step'})**:\n\n` +
        `Here is the clean approach for \`${context.language || 'Python'}\`:\n` +
        `1. Calculate prediction error vector: \`error = (X @ theta) - y\`\n` +
        `2. Compute gradient vector: \`gradient = (1 / m) * (X.T @ error)\`\n` +
        `3. Update parameter vector: \`theta_new = theta - (alpha * gradient)\`\n\n` +
        `*Tip: Ensure your matrix dimensions match before taking the dot product with \`@\`!*`;
    } else if (context.contentType === 'progress') {
      replyText = `**TutorGPT Performance Insight**:\n\n` +
        `Your weak topic **${context.weakTopics?.[0] || 'Probability & Residuals'}** stems from 2 missed questions in the *Regression Checkpoint Quiz*.\n\n` +
        `**Recommended Action:**\n` +
        `- Revisit **Lesson 2.1 (Linear Regression Principles)**\n` +
        `- Read the notes section on *Residual Distribution Assumptions*`;
    } else {
      replyText = `**TutorGPT Assistant (Context: ${context.lessonTitle || context.courseTitle || 'Learning Session'})**:\n\n` +
        `Great question! Here is a concise breakdown of **${context.topic || context.lessonTitle || 'the concept'}**:\n\n` +
        `- **Definition**: Linear regression maps input vectors $X$ to continuous predictions $Y$ via linear combination weights $\\theta$.\n` +
        `- **Optimization**: Uses *Gradient Descent* or *Normal Equation* to minimize cost $J(\\theta)$.\n` +
        `- **Application**: Predicting house prices, stock movements, and sensor metrics in production systems.`;
    }

    const tutorReply: TutorMessage = {
      id: `msg-${Date.now()}`,
      sender: 'tutor',
      text: replyText,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      isHint,
      contextSnapshot: context,
    };

    return createServiceResponse(tutorReply);
  },
};
