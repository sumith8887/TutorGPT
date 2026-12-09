export type ContentType = 'video' | 'notes' | 'quiz' | 'coding';

export interface Video {
  youtubeId: string;
  durationSeconds: number;
  videoUrl: string;
}

export interface Note {
  contentMarkdown: string;
  keyConcepts: string[];
  readingTimeMinutes: number;
}

export interface TranscriptSegment {
  startTime: number; // in seconds
  endTime: number;
  text: string;
}

export interface Transcript {
  lessonId: string;
  language: string;
  segments: TranscriptSegment[];
}

export interface Lesson {
  id: string;
  courseId: string;
  moduleId: string;
  title: string;
  description: string;
  orderNumber: number;
  type: ContentType;
  video?: Video;
  note?: Note;
  transcript?: Transcript;
  quizId?: string;
  codingProblemId?: string;
  completed?: boolean;
}

export interface LessonProgress {
  id: string;
  studentId: string;
  lessonId: string;
  courseId: string;
  completed: boolean;
  watchDurationSeconds?: number;
  completedAt?: string;
}
