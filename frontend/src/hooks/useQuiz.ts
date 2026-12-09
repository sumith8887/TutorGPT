import { useState, useEffect } from 'react';
import { Quiz, QuizResult } from '../types';
import { quizService } from '../services/quizService';

export function useQuiz(quizId: string) {
  const [quiz, setQuiz] = useState<Quiz | null>(null);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState<number>(0);
  const [answers, setAnswers] = useState<Record<string, string>>({}); // questionId -> selectedOptionId
  const [timeRemainingSeconds, setTimeRemainingSeconds] = useState<number>(900); // 15 mins default
  const [isSubmitted, setIsSubmitted] = useState<boolean>(false);
  const [quizResult, setQuizResult] = useState<QuizResult | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  useEffect(() => {
    async function fetchQuiz() {
      setIsLoading(true);
      const res = await quizService.getQuizById(quizId);
      if (res.data) {
        setQuiz(res.data);
        setTimeRemainingSeconds(res.data.timeLimitMinutes * 60);
      }
      setIsLoading(false);
    }
    fetchQuiz();
  }, [quizId]);

  // Timer countdown
  useEffect(() => {
    if (!quiz || isSubmitted || timeRemainingSeconds <= 0) return;
    const interval = setInterval(() => {
      setTimeRemainingSeconds((prev) => prev - 1);
    }, 1000);
    return () => clearInterval(interval);
  }, [quiz, isSubmitted, timeRemainingSeconds]);

  const selectAnswer = (questionId: string, optionId: string) => {
    if (isSubmitted) return;
    setAnswers((prev) => ({
      ...prev,
      [questionId]: optionId,
    }));
  };

  const submitQuiz = async (studentId: string = 'student-001') => {
    if (isSubmitted || !quiz) return;
    setIsLoading(true);
    const res = await quizService.submitQuizAttempt(quiz.id, studentId, answers);
    if (res.data) {
      setQuizResult(res.data);
      setIsSubmitted(true);
    }
    setIsLoading(false);
  };

  return {
    quiz,
    currentQuestionIndex,
    setCurrentQuestionIndex,
    answers,
    selectAnswer,
    timeRemainingSeconds,
    isSubmitted,
    quizResult,
    submitQuiz,
    isLoading,
  };
}
