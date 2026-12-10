export type TutorContentType = 'video' | 'notes' | 'quiz' | 'coding' | 'progress' | 'general';

export interface TutorCitation {
  id: string;
  source: string;
  title: string;
  document_id?: string | null;
  page_number?: number | null;
  chunk_index?: number | null;
  score: number;
}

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
  isError?: boolean;
  citations?: TutorCitation[];
  retrievalStatus?: 'matched' | 'no_match';
  suggestedPrompts?: string[];
  contextSnapshot?: Partial<TutorActiveContext>;
}

export interface TutorPromptSuggestion {
  id: string;
  label: string;
  promptText: string;
  category: TutorContentType;
}

export interface TutorConversationSummary {
  id: string;
  title: string;
  courseId?: string;
  updatedAt: string;
}
