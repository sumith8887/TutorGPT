export type UserRole = 'student' | 'admin';

export interface LearningPreferences {
  autoHints: boolean;
  revisionReminders: boolean;
}

export interface Student {
  id: string;
  email: string;
  name: string;
  avatarUrl?: string;
  bio?: string;
  role: UserRole;
  enrolledCourseIds: string[];
  learningStreak: number; // days
  totalHoursLearned: number;
  points?: number;
  learningPreferences?: LearningPreferences;
  createdAt: string;
}

export interface AuthState {
  user: Student | null;
  isAuthenticated: boolean;
  isLoading: boolean;
}

export interface LoginCredentials {
  email: string;
  password?: string;
}

export interface RegisterData {
  name: string;
  email: string;
  password?: string;
  role?: UserRole;
}
