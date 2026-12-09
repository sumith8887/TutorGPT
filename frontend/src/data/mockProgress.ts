import { CourseProgress, TopicPerformance, WeakTopic, Recommendation, ActivityDay } from '../types';

export const mockCourseProgress: CourseProgress[] = [
  {
    courseId: 'course-ml-001',
    courseTitle: 'Machine Learning & Applications',
    provider: 'NPTEL',
    completedLessons: 6,
    totalLessons: 24,
    progressPercentage: 68,
    lastActivityDate: '2026-09-09T16:20:00Z',
  },
  {
    courseId: 'course-dbms-002',
    courseTitle: 'Database Management Systems',
    provider: 'SWAYAM',
    completedLessons: 5,
    totalLessons: 18,
    progressPercentage: 55,
    lastActivityDate: '2026-09-08T11:15:00Z',
  },
  {
    courseId: 'course-dsa-003',
    courseTitle: 'Data Structures & Algorithms in C++',
    provider: 'NPTEL',
    completedLessons: 12,
    totalLessons: 30,
    progressPercentage: 40,
    lastActivityDate: '2026-09-05T09:40:00Z',
  },
];

export const mockTopicPerformances: TopicPerformance[] = [
  { topic: 'Linear Regression', category: 'Machine Learning', accuracyPercentage: 85, quizzesAttempted: 4, status: 'Strong' },
  { topic: 'Gradient Descent', category: 'Machine Learning', accuracyPercentage: 78, quizzesAttempted: 3, status: 'Average' },
  { topic: 'Probability & Residuals', category: 'Machine Learning', accuracyPercentage: 42, quizzesAttempted: 5, status: 'Weak' },
  { topic: 'ER Diagram Mapping', category: 'DBMS', accuracyPercentage: 90, quizzesAttempted: 2, status: 'Strong' },
  { topic: 'Functional Dependencies & 3NF', category: 'DBMS', accuracyPercentage: 50, quizzesAttempted: 4, status: 'Weak' },
  { topic: 'Graph BFS / DFS', category: 'Algorithms', accuracyPercentage: 88, quizzesAttempted: 6, status: 'Strong' },
];

export const mockWeakTopics: WeakTopic[] = [
  {
    id: 'wt-1',
    topic: 'Probability & Error Residuals',
    courseId: 'course-ml-001',
    courseTitle: 'Machine Learning & Applications',
    accuracyPercentage: 42,
    recommendedLessonId: 'les-ml-201',
    recommendedLessonTitle: 'Linear Regression Principles & Residual Assumptions',
  },
  {
    id: 'wt-2',
    topic: 'Functional Dependencies & 3NF Normalization',
    courseId: 'course-dbms-002',
    courseTitle: 'Database Management Systems',
    accuracyPercentage: 50,
    recommendedLessonId: 'les-db-202',
    recommendedLessonTitle: '3NF & BCNF Normalization Rules',
  },
];

export const mockRecommendations: Recommendation[] = [
  {
    id: 'rec-1',
    title: 'Review Probability & Error Residuals',
    reason: 'Weak topic detected (42% accuracy in recent quiz attempts)',
    actionType: 'lesson',
    targetUrl: '/courses/course-ml-001/lesson/les-ml-201',
    priority: 'High',
  },
  {
    id: 'rec-2',
    title: 'Attempt Regression Concepts Checkpoint',
    reason: 'Module 2 progress is at 50%',
    actionType: 'quiz',
    targetUrl: '/quiz/quiz-ml-204',
    priority: 'Medium',
  },
  {
    id: 'rec-3',
    title: 'Complete Gradient Descent Coding Challenge',
    reason: 'Practical coding reinforcement for Machine Learning',
    actionType: 'coding',
    targetUrl: '/coding/problem-gd-01',
    priority: 'Medium',
  },
];

export const mockActivityHistory: ActivityDay[] = [
  { date: 'Mon', hoursSpent: 2.5, lessonsCompleted: 3 },
  { date: 'Tue', hoursSpent: 1.8, lessonsCompleted: 2 },
  { date: 'Wed', hoursSpent: 3.2, lessonsCompleted: 4 },
  { date: 'Thu', hoursSpent: 0.5, lessonsCompleted: 1 },
  { date: 'Fri', hoursSpent: 4.0, lessonsCompleted: 5 },
  { date: 'Sat', hoursSpent: 2.1, lessonsCompleted: 2 },
  { date: 'Sun', hoursSpent: 3.5, lessonsCompleted: 3 },
];
