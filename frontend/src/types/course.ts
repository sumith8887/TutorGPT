export type CourseProvider = 'NPTEL' | 'SWAYAM';

export type CourseCategory =
  | 'Computer Science'
  | 'Data Science'
  | 'Artificial Intelligence'
  | 'Software Engineering'
  | 'Cybersecurity';

export interface LessonSummary {
  id: string;
  title: string;
  duration: string; // e.g. "15 mins"
  type: 'video' | 'notes' | 'quiz' | 'coding';
  completed?: boolean;
}

export interface Module {
  id: string;
  courseId: string;
  orderNumber: number;
  title: string;
  description: string;
  lessons: LessonSummary[];
}

export interface Course {
  id: string;
  provider: CourseProvider;
  providerCourseId: string;
  title: string;
  slug: string;
  instructor: string;
  institution: string;
  description: string;
  thumbnailUrl: string;
  category: CourseCategory;
  level: 'Beginner' | 'Intermediate' | 'Advanced';
  durationWeeks: number;
  totalLessons: number;
  sourceUrl: string;
  modules: Module[];
  enrolledStudentsCount: number;
  rating: number;
  isPublished?: boolean;
}

export interface CourseFilters {
  searchQuery: string;
  provider: CourseProvider | 'All';
  category: CourseCategory | 'All';
  level: 'All' | 'Beginner' | 'Intermediate' | 'Advanced';
}

export interface Enrollment {
  id: string;
  studentId: string;
  courseId: string;
  enrolledAt: string;
  progressPercentage: number;
  completedLessonsCount: number;
  lastAccessedLessonId?: string;
}
