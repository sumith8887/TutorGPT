import React, { useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { useQuiz } from '../../hooks/useQuiz';
import { useTutorContext } from '../../hooks/useTutorContext';
import { QuizHeader } from '../../components/quiz/QuizHeader';
import { QuestionCard } from '../../components/quiz/QuestionCard';
import { QuestionNavigation } from '../../components/quiz/QuestionNavigation';
import { QuizResult } from '../../components/quiz/QuizResult';
import { Loader } from '../../components/common/Loader';
import { Button } from '../../components/common/Button';
import { ArrowLeft, ArrowRight, Send } from 'lucide-react';

export const Quiz: React.FC = () => {
  const { quizId } = useParams<{ quizId: string }>();
  const activeQuizId = quizId || 'quiz-ml-204';

  const {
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
  } = useQuiz(activeQuizId);

  const { setContext } = useTutorContext();

  useEffect(() => {
    if (quiz) {
      const currentQ = quiz.questions[currentQuestionIndex];
      setContext({
        contentType: 'quiz',
        quizId: quiz.id,
        questionId: currentQ?.id,
        questionText: currentQ?.questionText,
        topic: currentQ?.topicTag,
      });
    }
  }, [quiz, currentQuestionIndex, setContext]);

  if (isLoading || !quiz) return <Loader label="Loading interactive quiz bank..." />;

  const currentQuestion = quiz.questions[currentQuestionIndex];
  const questionIds = quiz.questions.map((q) => q.id);

  if (isSubmitted && quizResult) {
    return <QuizResult result={quizResult} />;
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <QuizHeader
        quiz={quiz}
        timeRemainingSeconds={timeRemainingSeconds}
        currentQuestionIndex={currentQuestionIndex}
        totalQuestions={quiz.totalQuestions}
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-4">
          <QuestionCard
            question={currentQuestion}
            questionNumber={currentQuestionIndex + 1}
            selectedOptionId={answers[currentQuestion.id]}
            onSelectOption={(optId) => selectAnswer(currentQuestion.id, optId)}
            isSubmitted={isSubmitted}
          />

          <div className="flex items-center justify-between p-4 bg-white rounded-2xl border border-slate-200 shadow-soft-sm">
            <Button
              disabled={currentQuestionIndex === 0}
              onClick={() => setCurrentQuestionIndex((prev) => prev - 1)}
              variant="outline"
              size="sm"
              icon={ArrowLeft}
            >
              Previous
            </Button>

            {currentQuestionIndex < quiz.questions.length - 1 ? (
              <Button
                onClick={() => setCurrentQuestionIndex((prev) => prev + 1)}
                variant="primary"
                size="sm"
                icon={ArrowRight}
                iconPosition="right"
              >
                Next Question
              </Button>
            ) : (
              <Button
                onClick={() => submitQuiz()}
                variant="primary"
                size="sm"
                icon={Send}
                iconPosition="right"
              >
                Submit Quiz
              </Button>
            )}
          </div>
        </div>

        <div className="space-y-4">
          <QuestionNavigation
            totalQuestions={quiz.totalQuestions}
            currentIndex={currentQuestionIndex}
            answers={answers}
            questionIds={questionIds}
            onSelectIndex={setCurrentQuestionIndex}
          />
        </div>
      </div>
    </div>
  );
};
