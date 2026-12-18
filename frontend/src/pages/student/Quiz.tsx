import React, { useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { useQuiz } from '../../hooks/useQuiz';
import { useTutorContext } from '../../hooks/useTutorContext';
import { QuizHeader } from '../../components/quiz/QuizHeader';
import { QuestionCard } from '../../components/quiz/QuestionCard';
import { QuestionNavigation } from '../../components/quiz/QuestionNavigation';
import { QuizResult } from '../../components/quiz/QuizResult';
import { Loader } from '../../components/common/Loader';
import { ErrorState } from '../../components/common/ErrorState';
import { Button } from '../../components/common/Button';
import { ArrowLeft, ArrowRight, Send, Clock, CheckCircle2, AlertCircle, Play } from 'lucide-react';

export const Quiz: React.FC = () => {
  const { quizId } = useParams<{ quizId: string }>();
  const activeQuizId = quizId || 'quiz-ml-204';

  const {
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
  } = useQuiz(activeQuizId);

  const { setContext } = useTutorContext();

  useEffect(() => {
    if (quiz) {
      const currentQ = quiz.questions[currentQuestionIndex];
      setContext({
        contentType: 'quiz',
        courseId: quiz.courseId,
        lessonId: quiz.lessonId,
        quizId: quiz.id,
        questionId: currentQ?.id,
        questionText: currentQ?.questionText,
        topic: currentQ?.topicTag,
      });
    }
  }, [quiz, currentQuestionIndex, setContext]);

  if (isLoading) return <Loader label="Loading interactive quiz bank..." />;
  if (!quiz) return <ErrorState title="Quiz Unavailable" message={error || 'The requested quiz could not be loaded.'} />;

  if (isSubmitted && quizResult) {
    return <QuizResult result={quizResult} onRetake={retakeQuiz} />;
  }

  if (!hasStarted) {
    return (
      <div className="max-w-2xl mx-auto bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-soft-sm space-y-6 animate-fade-in">
        <div className="space-y-2 border-b border-slate-100 pb-4">
          <span className="px-2.5 py-1 rounded-full text-[10px] font-bold uppercase bg-amber-50 text-amber-800 border border-amber-200">
            Assessment Instructions
          </span>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">{quiz.title}</h1>
          <p className="text-xs text-slate-600 leading-relaxed">{quiz.description}</p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-100 space-y-1">
            <span className="text-slate-400 font-medium">Questions</span>
            <p className="text-lg font-extrabold text-slate-900">{quiz.totalQuestions}</p>
          </div>
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-100 space-y-1">
            <span className="text-slate-400 font-medium flex items-center gap-1">
              <Clock className="w-3.5 h-3.5" /> Time Limit
            </span>
            <p className="text-lg font-extrabold text-slate-900">{quiz.timeLimitMinutes} mins</p>
          </div>
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-100 space-y-1">
            <span className="text-slate-400 font-medium flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> Passing Score
            </span>
            <p className="text-lg font-extrabold text-slate-900">{quiz.passingScorePercentage}%</p>
          </div>
        </div>

        <ul className="list-disc list-inside text-xs text-slate-600 space-y-1.5 bg-slate-50 p-4 rounded-xl border border-slate-100">
          <li>You can navigate freely between questions and change your answers before submitting.</li>
          <li>The countdown timer starts once you click <strong>Start Quiz</strong> and auto-submits when time expires.</li>
          <li>Use <strong>Ask Tutor for this</strong> anytime for conceptual hints without spoiling the answer.</li>
        </ul>

        <div className="flex justify-end">
          <Button variant="primary" icon={Play} onClick={startQuiz} disabled={quiz.questions.length === 0}>
            Start Quiz
          </Button>
        </div>
      </div>
    );
  }

  const currentQuestion = quiz.questions[currentQuestionIndex];
  if (!currentQuestion) {
    return <ErrorState title="No Questions Found" message="This quiz has no questions configured yet." />;
  }

  const questionIds = quiz.questions.map((q) => q.id);

  return (
    <div className="space-y-6 animate-fade-in">
      <QuizHeader
        quiz={quiz}
        timeRemainingSeconds={timeRemainingSeconds}
        currentQuestionIndex={currentQuestionIndex}
        totalQuestions={quiz.totalQuestions}
      />

      {error && (
        <div className="p-3 bg-red-50 border border-red-200 rounded-xl flex items-center gap-2 text-xs text-red-700">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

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
                isLoading={isSubmitting}
                disabled={isSubmitting || isSubmitted}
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
