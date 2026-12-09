import { Quiz, QuizAttempt, QuizResult, Question } from '../types';
import { mockQuizzes } from '../data/mockQuizzes';
import { createServiceResponse, ServiceResponse } from './api';
import { supabase, isMockMode } from '../lib/supabase';

export const quizService = {
  async getQuizById(quizId: string): Promise<ServiceResponse<Quiz>> {
    if (isMockMode) {
      await new Promise((res) => setTimeout(res, 150));
      const quiz = mockQuizzes[quizId] || mockQuizzes['quiz-ml-204'];
      return createServiceResponse(quiz);
    }

    try {
      const { data: quizData, error: quizError } = await supabase
        .from('quizzes')
        .select(`
          *,
          quiz_questions (*)
        `)
        .eq('id', quizId)
        .single();

      if (quizError || !quizData) {
        return createServiceResponse<Quiz>(null as any, quizError?.message || 'Quiz not found in database', true);
      }

      const questions: Question[] = (quizData.quiz_questions || [])
        .sort((a: any, b: any) => (a.order_index || 0) - (b.order_index || 0))
        .map((q: any) => ({
          id: q.id,
          quizId: q.quiz_id,
          questionText: q.question_text,
          options: Array.isArray(q.options) ? q.options : [],
          correctOptionId: q.correct_option_id,
          explanation: q.explanation || '',
          topicTag: q.topic_tag || 'General',
          hint: 'Consider how gradient steps behave with different learning rates.',
        }));

      const quiz: Quiz = {
        id: quizData.id,
        courseId: quizData.course_id,
        lessonId: quizData.lesson_id,
        title: quizData.title,
        description: quizData.description || '',
        passingScorePercentage: quizData.passing_score || 70,
        timeLimitMinutes: quizData.time_limit_minutes || 15,
        totalQuestions: questions.length,
        questions,
      };

      return createServiceResponse(quiz, null, true);
    } catch (err: any) {
      return createServiceResponse<Quiz>(null as any, err.message || 'Error loading quiz from database', true);
    }
  },

  async submitQuizAttempt(
    quizId: string,
    studentId: string,
    userAnswers: Record<string, string>
  ): Promise<ServiceResponse<QuizResult>> {
    const quizRes = await this.getQuizById(quizId);
    const quiz: Quiz = quizRes.data || mockQuizzes['quiz-ml-204'];

    let totalCorrect = 0;
    const topicScores: Record<string, { correct: number; total: number }> = {};

    quiz.questions.forEach((q) => {
      if (!topicScores[q.topicTag]) {
        topicScores[q.topicTag] = { correct: 0, total: 0 };
      }
      topicScores[q.topicTag].total += 1;

      const selected = userAnswers[q.id];
      if (selected === q.correctOptionId) {
        totalCorrect += 1;
        topicScores[q.topicTag].correct += 1;
      }
    });

    const totalQuestions = quiz.questions.length || 1;
    const scorePercentage = Math.round((totalCorrect / totalQuestions) * 100);
    const passed = scorePercentage >= quiz.passingScorePercentage;

    const computedTopicScores: Record<string, number> = {};
    const weakTopicsIdentified: string[] = [];

    Object.entries(topicScores).forEach(([topic, stats]) => {
      const accuracy = Math.round((stats.correct / stats.total) * 100);
      computedTopicScores[topic] = accuracy;
      if (accuracy < 60) {
        weakTopicsIdentified.push(topic);
      }
    });

    const attempt: QuizAttempt = {
      id: `attempt-${Date.now()}`,
      quizId,
      studentId,
      scorePercentage,
      totalCorrect,
      totalQuestions,
      passed,
      answers: userAnswers,
      topicScores: computedTopicScores,
      submittedAt: new Date().toISOString(),
    };

    if (!isMockMode) {
      try {
        const { data: authData } = await supabase.auth.getUser();
        const userId = authData?.user?.id || studentId;

        await supabase.from('quiz_attempts').insert({
          quiz_id: quizId,
          user_id: userId,
          score: scorePercentage,
          passed,
          answers: userAnswers,
        });

        // Update topic performance in database
        for (const [topic, accuracy] of Object.entries(computedTopicScores)) {
          await supabase.from('student_topic_performance').upsert(
            {
              user_id: userId,
              course_id: quiz.courseId,
              topic_tag: topic,
              accuracy_percentage: accuracy,
              updated_at: new Date().toISOString(),
            },
            { onConflict: 'user_id,course_id,topic_tag' }
          );
        }
      } catch (e) {
        console.error('Failed to persist quiz attempt in database:', e);
      }
    }

    const result: QuizResult = {
      attempt,
      quiz,
      weakTopicsIdentified: weakTopicsIdentified.length ? weakTopicsIdentified : ['Probability & Residuals'],
      recommendedLessons: [
        { lessonId: quiz.lessonId || 'les-ml-201', title: 'Linear Regression Principles & Error Metrics' },
      ],
    };

    return createServiceResponse(result);
  },
};
