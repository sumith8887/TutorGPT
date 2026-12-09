export interface QuestionOption {
  id: string;
  text: string;
}

export interface Question {
  id: string;
  quizId: string;
  questionText: string;
  options: QuestionOption[];
  correctOptionId: string;
  explanation: string;
  topicTag: string; // e.g. "Linear Regression", "Normalization"
  hint: string;
}

export interface Quiz {
  id: string;
  courseId: string;
  moduleId?: string;
  lessonId?: string;
  title: string;
  description: string;
  timeLimitMinutes: number;
  totalQuestions: number;
  passingScorePercentage: number;
  questions: Question[];
}

export interface QuizAnswerSubmission {
  questionId: string;
  selectedOptionId: string;
}

export interface QuizAttempt {
  id: string;
  quizId: string;
  studentId: string;
  scorePercentage: number;
  totalCorrect: number;
  totalQuestions: number;
  passed: boolean;
  answers: Record<string, string>; // questionId -> selectedOptionId
  topicScores: Record<string, number>; // topic -> accuracy percentage
  submittedAt: string;
}

export interface QuizResult {
  attempt: QuizAttempt;
  quiz: Quiz;
  weakTopicsIdentified: string[];
  recommendedLessons: { lessonId: string; title: string }[];
}
