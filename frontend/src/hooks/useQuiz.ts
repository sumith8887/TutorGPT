import { useState, useEffect, useRef, useCallback } from 'react';
import { Quiz, QuizResult } from '../types';
import { quizService } from '../services/quizService';
import { useAuth } from './useAuth';

export function useQuiz(quizId: string) {
  const { user } = useAuth();
  const [quiz, setQuiz] = useState<Quiz | null>(null);
  const [hasStarted, setHasStarted] = useState<boolean>(false);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState<number>(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [timeRemainingSeconds, setTimeRemainingSeconds] = useState<number>(900);
  const [isSubmitted, setIsSubmitted] = useState<boolean>(false);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [quizResult, setQuizResult] = useState<QuizResult | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const submitLockRef = useRef<boolean>(false);

  useEffect(() => {
    async function fetchQuiz() {
      setIsLoading(true);
      setError(null);
      setHasStarted(false);
      setIsSubmitted(false);
      setQuizResult(null);
      setAnswers({});
      setCurrentQuestionIndex(0);
      submitLockRef.current = false;

      const res = await quizService.getQuizById(quizId);
      if (res.data) {
        setQuiz(res.data);
        setTimeRemainingSeconds((res.data.timeLimitMinutes || 15) * 60);
      } else {
        setError(res.error || 'Failed to load quiz.');
      }
      setIsLoading(false);
    }
    fetchQuiz();
  }, [quizId]);

  const startQuiz = useCallback(() => {
    if (!quiz) return;
    setTimeRemainingSeconds((quiz.timeLimitMinutes || 15) * 60);
    setHasStarted(true);
  }, [quiz]);

  const submitQuiz = useCallback(async () => {
    if (submitLockRef.current || isSubmitted || !quiz) return;
    submitLockRef.current = true;
    setIsSubmitting(true);
    setError(null);

    const totalSeconds = (quiz.timeLimitMinutes || 15) * 60;
    const elapsedSeconds = Math.max(1, totalSeconds - timeRemainingSeconds);

    const res = await quizService.submitQuizAttempt(
      quiz.id,
      user?.id || 'student-001',
      answers,
      elapsedSeconds
    );

    setIsSubmitting(false);
    if (res.data) {
      setQuizResult(res.data);
      setIsSubmitted(true);
    } else {
      submitLockRef.current = false;
      setError(res.error || 'Failed to submit quiz attempt.');
    }
  }, [answers, isSubmitted, quiz, timeRemainingSeconds, user?.id]);

  // Countdown timer active only after student starts the quiz
  useEffect(() => {
    if (!quiz || !hasStarted || isSubmitted) return;
    if (timeRemainingSeconds <= 0) {
      submitQuiz();
      return;
    }
    const interval = setInterval(() => {
      setTimeRemainingSeconds((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => clearInterval(interval);
  }, [quiz, hasStarted, isSubmitted, timeRemainingSeconds, submitQuiz]);

  const selectAnswer = (questionId: string, optionId: string) => {
    if (isSubmitted || isSubmitting) return;
    setAnswers((prev) => ({
      ...prev,
      [questionId]: optionId,
    }));
  };

  const retakeQuiz = useCallback(() => {
    if (!quiz) return;
    submitLockRef.current = false;
    setAnswers({});
    setCurrentQuestionIndex(0);
    setQuizResult(null);
    setIsSubmitted(false);
    setError(null);
    setTimeRemainingSeconds((quiz.timeLimitMinutes || 15) * 60);
    setHasStarted(true);
  }, [quiz]);

  return {
    quiz,
    hasStarted,
    startQuiz,
    retakeQuiz,
    currentQuestionIndex,
    setCurrentQuestionIndex,
    answers,
    selectAnswer,
    timeRemainingSeconds,
    isSubmitted,
    isSubmitting,
    quizResult,
    submitQuiz,
    isLoading,
    error,
  };
}
