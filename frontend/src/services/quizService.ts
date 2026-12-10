import { Quiz, QuizAttempt, QuizResult, Question } from '../types';
import { mockQuizzes } from '../data/mockQuizzes';
import { createServiceResponse, ServiceResponse } from './api';
import { supabase, isMockMode } from '../lib/supabase';

export const quizService = {
  async getQuizById(quizId: string): Promise<ServiceResponse<Quiz>> {
    if (isMockMode) {
      await new Promise((res) => setTimeout(res, 120));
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
          hint: q.hint || '',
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
    userAnswers: Record<string, string>,
    timeTakenSeconds?: number
  ): Promise<ServiceResponse<QuizResult>> {
    const quizRes = await this.getQuizById(quizId);
    if (!quizRes.data) {
      return createServiceResponse<QuizResult>(null as any, quizRes.error || 'Cannot submit: quiz not found.', !isMockMode);
    }
    const quiz: Quiz = quizRes.data;

    let totalCorrect = 0;
    const topicScores: Record<string, { correct: number; total: number }> = {};

    quiz.questions.forEach((q) => {
      const tag = q.topicTag || 'General';
      if (!topicScores[tag]) {
        topicScores[tag] = { correct: 0, total: 0 };
      }
      topicScores[tag].total += 1;

      const selected = userAnswers[q.id];
      if (selected && selected === q.correctOptionId) {
        totalCorrect += 1;
        topicScores[tag].correct += 1;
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
      if (accuracy < 65) {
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

    const recommendedLessons: { lessonId: string; title: string }[] = [];

    if (!isMockMode) {
      try {
        const { data: authData } = await supabase.auth.getUser();
        const userId = authData?.user?.id;
        if (!userId) {
          return createServiceResponse<QuizResult>(null as any, 'User session expired. Please sign in again.', true);
        }

        const { data: attemptRow, error: attemptErr } = await supabase
          .from('quiz_attempts')
          .insert({
            quiz_id: quizId,
            user_id: userId,
            score: scorePercentage,
            passed,
            answers: userAnswers,
            time_taken_seconds: timeTakenSeconds ?? null,
            total_correct: totalCorrect,
            total_questions: totalQuestions,
          })
          .select()
          .single();

        if (attemptErr || !attemptRow) {
          return createServiceResponse<QuizResult>(null as any, attemptErr?.message || 'Failed to save quiz attempt.', true);
        }
        attempt.id = attemptRow.id;
        attempt.studentId = userId;

        // Persist per-question answers into quiz_answers
        const answerRows = quiz.questions.map((q) => ({
          attempt_id: attemptRow.id,
          question_id: q.id,
          user_id: userId,
          selected_option_id: userAnswers[q.id] || null,
          is_correct: userAnswers[q.id] === q.correctOptionId,
        }));
        if (answerRows.length > 0) {
          await supabase.from('quiz_answers').insert(answerRows);
        }

        // Update running topic performance & attempts_count
        for (const [topic, accuracy] of Object.entries(computedTopicScores)) {
          const { data: existingPerf } = await supabase
            .from('student_topic_performance')
            .select('accuracy_percentage, attempts_count')
            .eq('user_id', userId)
            .eq('course_id', quiz.courseId)
            .eq('topic_tag', topic)
            .maybeSingle();

          const prevCount = existingPerf?.attempts_count || 0;
          const prevAcc = Number(existingPerf?.accuracy_percentage || 0);
          const newCount = prevCount + 1;
          const blendedAccuracy = prevCount > 0 ? Math.round(((prevAcc * prevCount) + accuracy) / newCount) : accuracy;

          await supabase.from('student_topic_performance').upsert(
            {
              user_id: userId,
              course_id: quiz.courseId,
              topic_tag: topic,
              accuracy_percentage: blendedAccuracy,
              attempts_count: newCount,
              updated_at: new Date().toISOString(),
            },
            { onConflict: 'user_id,course_id,topic_tag' }
          );
        }

        // Log student activity
        await supabase.from('student_activity').insert({
          user_id: userId,
          course_id: quiz.courseId,
          lesson_id: quiz.lessonId || null,
          activity_type: 'quiz_submitted',
          title: `Scored ${scorePercentage}% on ${quiz.title}`,
          duration_minutes: Math.max(5, Math.ceil((timeTakenSeconds || 300) / 60)),
          metadata: { quiz_id: quizId, score: scorePercentage, passed },
        });

        // Lookup lesson recommendation & persist recommendations for weak topics
        if (quiz.lessonId) {
          const { data: lessonRow } = await supabase
            .from('lessons')
            .select('id, title')
            .eq('id', quiz.lessonId)
            .maybeSingle();
          if (lessonRow) {
            recommendedLessons.push({ lessonId: lessonRow.id, title: lessonRow.title });
          }
        }

        if (weakTopicsIdentified.length > 0) {
          for (const topic of weakTopicsIdentified) {
            const targetUrl = quiz.lessonId
              ? `/courses/${quiz.courseId}/lesson/${quiz.lessonId}`
              : `/courses/${quiz.courseId}`;

            await supabase.from('recommendations').insert({
              user_id: userId,
              course_id: quiz.courseId,
              lesson_id: quiz.lessonId || null,
              title: `Review ${topic}`,
              reason: `Quiz accuracy in ${topic} was ${computedTopicScores[topic]}% on ${quiz.title}.`,
              priority: computedTopicScores[topic] < 50 ? 'high' : 'medium',
              action_type: quiz.lessonId ? 'lesson' : 'tutor',
              target_url: targetUrl,
            });
          }
        }
      } catch (e: any) {
        return createServiceResponse<QuizResult>(null as any, e.message || 'Failed to persist quiz results.', true);
      }
    } else if (quiz.lessonId) {
      recommendedLessons.push({ lessonId: quiz.lessonId, title: `Review ${quiz.title} Lesson` });
    }

    const result: QuizResult = {
      attempt,
      quiz,
      weakTopicsIdentified,
      recommendedLessons,
    };

    return createServiceResponse(result, null, !isMockMode);
  },

  async getAttemptHistory(quizId: string): Promise<ServiceResponse<QuizAttempt[]>> {
    if (isMockMode) return createServiceResponse([]);
    try {
      const { data: authData } = await supabase.auth.getUser();
      if (!authData?.user) return createServiceResponse([], 'Not authenticated', true);
      const { data, error } = await supabase
        .from('quiz_attempts')
        .select('*')
        .eq('quiz_id', quizId)
        .eq('user_id', authData.user.id)
        .order('completed_at', { ascending: false })
        .limit(10);

      if (error) return createServiceResponse([], error.message, true);
      const mapped: QuizAttempt[] = (data || []).map((a: any) => ({
        id: a.id,
        quizId: a.quiz_id,
        studentId: a.user_id,
        scorePercentage: a.score,
        totalCorrect: a.total_correct || 0,
        totalQuestions: a.total_questions || 0,
        passed: a.passed,
        answers: a.answers || {},
        topicScores: {},
        submittedAt: a.completed_at,
      }));
      return createServiceResponse(mapped, null, true);
    } catch (err: any) {
      return createServiceResponse([], err.message, true);
    }
  },
};
