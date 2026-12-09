import { Student } from '../types';

export const mockStudent: Student = {
  id: 'student-001',
  email: 'alex.dev@tutorgpt.edu',
  name: 'Alex Johnson',
  avatarUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=256&q=80',
  role: 'student',
  enrolledCourseIds: ['course-ml-001', 'course-dbms-002', 'course-dsa-003'],
  learningStreak: 12,
  totalHoursLearned: 48.5,
  createdAt: '2026-01-15T09:00:00Z',
};
