export interface CourseProgress {
  courseId: string;
  courseTitle: string;
  provider: 'NPTEL' | 'SWAYAM';
  completedLessons: number;
  totalLessons: number;
  progressPercentage: number;
  lastActivityDate: string;
}

export interface TopicPerformance {
  topic: string;
  category: string;
  accuracyPercentage: number;
  quizzesAttempted: number;
  status: 'Strong' | 'Average' | 'Weak';
}

export interface WeakTopic {
  id: string;
  topic: string;
  courseId: string;
  courseTitle: string;
  accuracyPercentage: number;
  recommendedLessonId: string;
  recommendedLessonTitle: string;
}

export interface Recommendation {
  id: string;
  title: string;
  reason: string; // e.g. "Weak topic detected in Probability", "Continue Module 3"
  actionType: 'lesson' | 'quiz' | 'coding' | 'tutor' | 'assignment' | 'notes';
  targetUrl: string;
  priority: 'High' | 'Medium' | 'Low';
}

export interface ActivityDay {
  date: string;
  hoursSpent: number;
  lessonsCompleted: number;
}

export interface RecentActivityItem {
  id: string;
  activityType: 'lesson_completed' | 'quiz_submitted' | 'assignment_submitted' | 'coding_submitted' | 'tutor_chat' | 'course_enrolled';
  title: string;
  courseTitle: string;
  createdAt: string;
}
