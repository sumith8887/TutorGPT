export type TutorContentType = 'video' | 'notes' | 'quiz' | 'coding' | 'progress' | 'general';

export interface TutorActiveContext {
  studentId?: string;
  courseId?: string;
  courseTitle?: string;
  provider?: string;
  moduleId?: string;
  moduleTitle?: string;
  lessonId?: string;
  lessonTitle?: string;
  contentType: TutorContentType;
  topic?: string;
  
  // Quiz active context
  quizId?: string;
  questionId?: string;
  questionText?: string;
  
  // Coding active context
  problemId?: string;
  problemTitle?: string;
  language?: string;
  userCode?: string;

  // Progress active context
  weakTopics?: string[];
  overallProgress?: number;
}

export interface TutorMessage {
  id: string;
  sender: 'user' | 'tutor';
  text: string;
  timestamp: string;
  isHint?: boolean;
  contextSnapshot?: Partial<TutorActiveContext>;
}

export interface TutorPromptSuggestion {
  id: string;
  label: string;
  promptText: string;
  category: TutorContentType;
}
