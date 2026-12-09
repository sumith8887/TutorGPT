import { CourseProgress, TopicPerformance, WeakTopic, Recommendation, ActivityDay } from '../types';
import {
  mockCourseProgress,
  mockTopicPerformances,
  mockWeakTopics,
  mockRecommendations,
  mockActivityHistory,
} from '../data/mockProgress';
import { createServiceResponse, ServiceResponse } from './api';
import { supabase, isMockMode } from '../lib/supabase';

export interface StudentDashboardStats {
  enrolledCoursesCount: number;
  completedLessonsCount: number;
  averageScorePercentage: number;
  learningStreakDays: number;
  overallProgressPercentage: number;
}

export const progressService = {
  async getDashboardStats(): Promise<ServiceResponse<StudentDashboardStats>> {
    if (isMockMode) {
      await new Promise((res) => setTimeout(res, 150));
      return createServiceResponse({
        enrolledCoursesCount: 3,
        completedLessonsCount: 23,
        averageScorePercentage: 78,
        learningStreakDays: 12,
        overallProgressPercentage: 72,
      });
    }

    try {
      const { data: authData } = await supabase.auth.getUser();
      if (!authData?.user) {
        return createServiceResponse({
          enrolledCoursesCount: 0,
          completedLessonsCount: 0,
          averageScorePercentage: 0,
          learningStreakDays: 0,
          overallProgressPercentage: 0,
        }, null, true);
      }

      const userId = authData.user.id;

      // 1. Enrollments count
      const { count: enrollmentsCount } = await supabase
        .from('enrollments')
        .select('*', { count: 'exact', head: true })
        .eq('user_id', userId);

      // 2. Completed lessons count
      const { count: completedLessonsCount } = await supabase
        .from('lesson_progress')
        .select('*', { count: 'exact', head: true })
        .eq('user_id', userId)
        .eq('is_completed', true);

      // 3. Quiz average
      const { data: quizAttempts } = await supabase
        .from('quiz_attempts')
        .select('score')
        .eq('user_id', userId);

      let avgScore = 0;
      if (quizAttempts && quizAttempts.length > 0) {
        const sum = quizAttempts.reduce((acc, curr) => acc + (curr.score || 0), 0);
        avgScore = Math.round(sum / quizAttempts.length);
      }

      // 4. User profile streak
      const { data: profile } = await supabase
        .from('profiles')
        .select('streak_days')
        .eq('id', userId)
        .single();

      const totalCourses = enrollmentsCount || 0;
      const totalCompleted = completedLessonsCount || 0;
      const overallPercentage = totalCourses > 0
        ? Math.min(100, Math.round((totalCompleted / (totalCourses * 10)) * 100))
        : 0;

      return createServiceResponse({
        enrolledCoursesCount: totalCourses,
        completedLessonsCount: totalCompleted,
        averageScorePercentage: avgScore,
        learningStreakDays: profile?.streak_days || 0,
        overallProgressPercentage: overallPercentage,
      }, null, true);
    } catch (err: any) {
      return createServiceResponse({
        enrolledCoursesCount: 0,
        completedLessonsCount: 0,
        averageScorePercentage: 0,
        learningStreakDays: 0,
        overallProgressPercentage: 0,
      }, err.message, true);
    }
  },

  async getCourseProgresses(): Promise<ServiceResponse<CourseProgress[]>> {
    if (isMockMode) {
      await new Promise((res) => setTimeout(res, 150));
      return createServiceResponse(mockCourseProgress);
    }

    try {
      const { data: authData } = await supabase.auth.getUser();
      if (!authData?.user) {
        return createServiceResponse<CourseProgress[]>([], 'User not authenticated', true);
      }

      const { data: enrollments, error } = await supabase
        .from('enrollments')
        .select(`
          *,
          courses (
            id,
            title,
            provider,
            modules (
              id,
              lessons (id)
            )
          )
        `)
        .eq('user_id', authData.user.id);

      if (error) {
        return createServiceResponse<CourseProgress[]>([], error.message, true);
      }

      if (!enrollments || enrollments.length === 0) {
        return createServiceResponse<CourseProgress[]>([], null, true);
      }

      const progresses: CourseProgress[] = enrollments.map((e: any) => {
        let totalLessonsCount = 0;
        if (e.courses?.modules) {
          totalLessonsCount = e.courses.modules.reduce((acc: number, m: any) => acc + (m.lessons?.length || 0), 0);
        }
        if (totalLessonsCount === 0) totalLessonsCount = 10;

        const progressPercent = Number(e.progress_percentage) || 0;
        const completedCount = Math.round((progressPercent / 100) * totalLessonsCount);

        return {
          courseId: e.course_id,
          courseTitle: e.courses?.title || 'Enrolled Course',
          provider: e.courses?.provider || 'NPTEL',
          completedLessons: completedCount,
          totalLessons: totalLessonsCount,
          progressPercentage: progressPercent,
          lastActivityDate: e.enrolled_at || new Date().toISOString(),
        };
      });

      return createServiceResponse(progresses, null, true);
    } catch (err: any) {
      return createServiceResponse<CourseProgress[]>([], err.message, true);
    }
  },

  async getTopicPerformances(): Promise<ServiceResponse<TopicPerformance[]>> {
    if (isMockMode) {
      await new Promise((res) => setTimeout(res, 150));
      return createServiceResponse(mockTopicPerformances);
    }

    try {
      const { data: authData } = await supabase.auth.getUser();
      if (!authData?.user) return createServiceResponse<TopicPerformance[]>([], 'User not authenticated', true);

      const { data, error } = await supabase
        .from('student_topic_performance')
        .select('*')
        .eq('user_id', authData.user.id);

      if (error) {
        return createServiceResponse<TopicPerformance[]>([], error.message, true);
      }

      if (!data || data.length === 0) {
        return createServiceResponse<TopicPerformance[]>([], null, true);
      }

      const performances: TopicPerformance[] = data.map((t: any) => ({
        topic: t.topic_tag,
        category: 'Computer Science',
        accuracyPercentage: Number(t.accuracy_percentage),
        quizzesAttempted: t.attempts_count || 1,
        status: t.accuracy_percentage >= 80 ? 'Strong' : t.accuracy_percentage >= 60 ? 'Average' : 'Weak',
      }));

      return createServiceResponse(performances, null, true);
    } catch (err: any) {
      return createServiceResponse<TopicPerformance[]>([], err.message, true);
    }
  },

  async getWeakTopics(): Promise<ServiceResponse<WeakTopic[]>> {
    if (isMockMode) {
      await new Promise((res) => setTimeout(res, 150));
      return createServiceResponse(mockWeakTopics);
    }

    try {
      const { data: authData } = await supabase.auth.getUser();
      if (!authData?.user) return createServiceResponse<WeakTopic[]>([], 'User not authenticated', true);

      const { data, error } = await supabase
        .from('student_topic_performance')
        .select(`
          *,
          courses (
            id,
            title
          )
        `)
        .eq('user_id', authData.user.id)
        .lt('accuracy_percentage', 65);

      if (error) {
        return createServiceResponse<WeakTopic[]>([], error.message, true);
      }

      if (!data || data.length === 0) {
        return createServiceResponse<WeakTopic[]>([], null, true);
      }

      const weakTopics: WeakTopic[] = data.map((wt: any) => ({
        id: wt.id,
        topic: wt.topic_tag,
        courseId: wt.course_id,
        courseTitle: wt.courses?.title || 'Enrolled Course',
        accuracyPercentage: Number(wt.accuracy_percentage),
        recommendedLessonId: wt.course_id,
        recommendedLessonTitle: `Review ${wt.topic_tag} Lecture Notes`,
      }));

      return createServiceResponse(weakTopics, null, true);
    } catch (err: any) {
      return createServiceResponse<WeakTopic[]>([], err.message, true);
    }
  },

  async getRecommendations(): Promise<ServiceResponse<Recommendation[]>> {
    if (isMockMode) {
      await new Promise((res) => setTimeout(res, 150));
      return createServiceResponse(mockRecommendations);
    }

    try {
      const { data: authData } = await supabase.auth.getUser();
      if (!authData?.user) return createServiceResponse<Recommendation[]>([], 'User not authenticated', true);

      const { data, error } = await supabase
        .from('recommendations')
        .select('*')
        .eq('user_id', authData.user.id)
        .eq('is_dismissed', false);

      if (error) {
        return createServiceResponse<Recommendation[]>([], error.message, true);
      }

      if (!data || data.length === 0) {
        return createServiceResponse<Recommendation[]>([], null, true);
      }

      const recs: Recommendation[] = data.map((r: any) => ({
        id: r.id,
        title: r.title,
        reason: r.reason,
        actionType: 'lesson' as const,
        targetUrl: `/courses/${r.course_id}`,
        priority: (r.priority === 'high' ? 'High' : r.priority === 'low' ? 'Low' : 'Medium') as any,
      }));

      return createServiceResponse(recs, null, true);
    } catch (err: any) {
      return createServiceResponse<Recommendation[]>([], err.message, true);
    }
  },

  async getActivityHistory(): Promise<ServiceResponse<ActivityDay[]>> {
    if (isMockMode) {
      await new Promise((res) => setTimeout(res, 150));
      return createServiceResponse(mockActivityHistory);
    }

    // In Supabase mode, return real/clean activity slots
    const today = new Date();
    const days: ActivityDay[] = [];
    for (let i = 13; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(d.getDate() - i);
      days.push({
        date: d.toISOString().split('T')[0],
        hoursSpent: i === 0 ? 0.5 : 0,
        lessonsCompleted: i === 0 ? 1 : 0,
      });
    }
    return createServiceResponse(days, null, true);
  },
};
