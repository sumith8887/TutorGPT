import {
  CourseProgress,
  TopicPerformance,
  WeakTopic,
  Recommendation,
  ActivityDay,
  RecentActivityItem,
} from '../types';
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
      await new Promise((res) => setTimeout(res, 120));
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
        return createServiceResponse(
          {
            enrolledCoursesCount: 0,
            completedLessonsCount: 0,
            averageScorePercentage: 0,
            learningStreakDays: 0,
            overallProgressPercentage: 0,
          },
          'User not authenticated',
          true
        );
      }

      const userId = authData.user.id;

      const [{ data: enrollments }, { data: completedRows }, { data: quizAttempts }, { data: profile }] =
        await Promise.all([
          supabase
            .from('enrollments')
            .select('course_id, courses(modules(lessons(id)))')
            .eq('user_id', userId),
          supabase.from('lesson_progress').select('lesson_id').eq('user_id', userId).eq('is_completed', true),
          supabase.from('quiz_attempts').select('score').eq('user_id', userId),
          supabase.from('profiles').select('streak_days').eq('id', userId).maybeSingle(),
        ]);

      const enrolledList = enrollments || [];
      const enrolledLessonIds = new Set<string>();
      enrolledList.forEach((e: any) => {
        (e.courses?.modules || []).forEach((m: any) => {
          (m.lessons || []).forEach((l: any) => enrolledLessonIds.add(l.id));
        });
      });

      const completedAll = (completedRows || []).map((r: any) => r.lesson_id);
      const completedInEnrolled = completedAll.filter((id) => enrolledLessonIds.has(id)).length;
      const totalInEnrolled = enrolledLessonIds.size;

      let avgScore = 0;
      if (quizAttempts && quizAttempts.length > 0) {
        const sum = quizAttempts.reduce((acc, curr) => acc + (Number(curr.score) || 0), 0);
        avgScore = Math.round(sum / quizAttempts.length);
      }

      const overallPercentage =
        totalInEnrolled > 0 ? Math.min(100, Math.round((completedInEnrolled / totalInEnrolled) * 100)) : 0;

      return createServiceResponse(
        {
          enrolledCoursesCount: enrolledList.length,
          completedLessonsCount: completedAll.length,
          averageScorePercentage: avgScore,
          learningStreakDays: profile?.streak_days || 0,
          overallProgressPercentage: overallPercentage,
        },
        null,
        true
      );
    } catch (err: any) {
      return createServiceResponse(
        {
          enrolledCoursesCount: 0,
          completedLessonsCount: 0,
          averageScorePercentage: 0,
          learningStreakDays: 0,
          overallProgressPercentage: 0,
        },
        err.message,
        true
      );
    }
  },

  async getCourseProgresses(): Promise<ServiceResponse<CourseProgress[]>> {
    if (isMockMode) {
      await new Promise((res) => setTimeout(res, 120));
      return createServiceResponse(mockCourseProgress);
    }

    try {
      const { data: authData } = await supabase.auth.getUser();
      if (!authData?.user) {
        return createServiceResponse<CourseProgress[]>([], 'User not authenticated', true);
      }

      const [{ data: enrollments, error }, { data: completedRows }] = await Promise.all([
        supabase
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
          .eq('user_id', authData.user.id),
        supabase
          .from('lesson_progress')
          .select('lesson_id')
          .eq('user_id', authData.user.id)
          .eq('is_completed', true),
      ]);

      if (error) {
        return createServiceResponse<CourseProgress[]>([], error.message, true);
      }

      const completedSet = new Set((completedRows || []).map((r: any) => r.lesson_id));

      const progresses: CourseProgress[] = (enrollments || []).map((e: any) => {
        const lessonIds: string[] = (e.courses?.modules || []).flatMap((m: any) =>
          (m.lessons || []).map((l: any) => l.id)
        );
        const totalLessonsCount = lessonIds.length;
        const completedCount = lessonIds.filter((id) => completedSet.has(id)).length;
        const progressPercent =
          totalLessonsCount > 0 ? Math.round((completedCount / totalLessonsCount) * 100) : Number(e.progress_percentage) || 0;

        return {
          courseId: e.course_id,
          courseTitle: e.courses?.title || 'Enrolled Course',
          provider: e.courses?.provider || 'NPTEL',
          completedLessons: completedCount,
          totalLessons: totalLessonsCount,
          progressPercentage: progressPercent,
          lastActivityDate: e.updated_at || e.enrolled_at || new Date().toISOString(),
        };
      });

      return createServiceResponse(progresses, null, true);
    } catch (err: any) {
      return createServiceResponse<CourseProgress[]>([], err.message, true);
    }
  },

  async getTopicPerformances(): Promise<ServiceResponse<TopicPerformance[]>> {
    if (isMockMode) {
      await new Promise((res) => setTimeout(res, 120));
      return createServiceResponse(mockTopicPerformances);
    }

    try {
      const { data: authData } = await supabase.auth.getUser();
      if (!authData?.user) return createServiceResponse<TopicPerformance[]>([], 'User not authenticated', true);

      const { data, error } = await supabase
        .from('student_topic_performance')
        .select('*, courses(category)')
        .eq('user_id', authData.user.id)
        .order('accuracy_percentage', { ascending: true });

      if (error) {
        return createServiceResponse<TopicPerformance[]>([], error.message, true);
      }

      const performances: TopicPerformance[] = (data || []).map((t: any) => {
        const acc = Number(t.accuracy_percentage);
        return {
          topic: t.topic_tag,
          category: t.courses?.category || 'Computer Science',
          accuracyPercentage: acc,
          quizzesAttempted: t.attempts_count || 1,
          status: acc >= 80 ? 'Strong' : acc >= 65 ? 'Average' : 'Weak',
        };
      });

      return createServiceResponse(performances, null, true);
    } catch (err: any) {
      return createServiceResponse<TopicPerformance[]>([], err.message, true);
    }
  },

  async getWeakTopics(): Promise<ServiceResponse<WeakTopic[]>> {
    if (isMockMode) {
      await new Promise((res) => setTimeout(res, 120));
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
            title,
            modules (
              order_index,
              lessons (id, title, order_index)
            )
          )
        `)
        .eq('user_id', authData.user.id)
        .lt('accuracy_percentage', 65)
        .order('accuracy_percentage', { ascending: true });

      if (error) {
        return createServiceResponse<WeakTopic[]>([], error.message, true);
      }

      const weakTopics: WeakTopic[] = (data || []).map((wt: any) => {
        const modules = (wt.courses?.modules || []).sort((a: any, b: any) => (a.order_index || 0) - (b.order_index || 0));
        const allLessons = modules.flatMap((m: any) =>
          (m.lessons || []).sort((a: any, b: any) => (a.order_index || 0) - (b.order_index || 0))
        );
        const matchingLesson =
          allLessons.find((l: any) => l.title.toLowerCase().includes(String(wt.topic_tag).toLowerCase())) || allLessons[0];

        return {
          id: wt.id,
          topic: wt.topic_tag,
          courseId: wt.course_id,
          courseTitle: wt.courses?.title || 'Enrolled Course',
          accuracyPercentage: Number(wt.accuracy_percentage),
          recommendedLessonId: matchingLesson?.id || '',
          recommendedLessonTitle: matchingLesson ? `Review: ${matchingLesson.title}` : `Review ${wt.topic_tag}`,
        };
      });

      return createServiceResponse(weakTopics, null, true);
    } catch (err: any) {
      return createServiceResponse<WeakTopic[]>([], err.message, true);
    }
  },

  async getRecommendations(): Promise<ServiceResponse<Recommendation[]>> {
    if (isMockMode) {
      await new Promise((res) => setTimeout(res, 120));
      return createServiceResponse(mockRecommendations);
    }

    try {
      const { data: authData } = await supabase.auth.getUser();
      if (!authData?.user) return createServiceResponse<Recommendation[]>([], 'User not authenticated', true);
      const userId = authData.user.id;

      // 1. Read persisted recommendations
      const { data: existing, error } = await supabase
        .from('recommendations')
        .select('*')
        .eq('user_id', userId)
        .eq('is_dismissed', false)
        .order('created_at', { ascending: false })
        .limit(6);

      if (error) {
        return createServiceResponse<Recommendation[]>([], error.message, true);
      }

      if (existing && existing.length > 0) {
        const recs: Recommendation[] = existing.map((r: any) => ({
          id: r.id,
          title: r.title,
          reason: r.reason,
          actionType: (r.action_type || 'lesson') as Recommendation['actionType'],
          targetUrl:
            r.target_url ||
            (r.lesson_id && r.course_id ? `/courses/${r.course_id}/lesson/${r.lesson_id}` : `/courses/${r.course_id || ''}`),
          priority: r.priority === 'high' ? 'High' : r.priority === 'low' ? 'Low' : 'Medium',
        }));
        return createServiceResponse(recs, null, true);
      }

      // 2. Compute fresh personalized recommendations from real persisted student state
      const synthesized: Recommendation[] = [];
      const [{ data: weakRows }, { data: enrollments }, { data: completedRows }, { data: assignments }, { data: subs }] =
        await Promise.all([
          supabase.from('student_topic_performance').select('*, courses(title)').eq('user_id', userId).lt('accuracy_percentage', 65),
          supabase
            .from('enrollments')
            .select('course_id, courses(title, modules(order_index, lessons(id, title, order_index)))')
            .eq('user_id', userId),
          supabase.from('lesson_progress').select('lesson_id').eq('user_id', userId).eq('is_completed', true),
          supabase.from('assignments').select('id, title, course_id, due_date'),
          supabase.from('assignment_submissions').select('assignment_id').eq('user_id', userId),
        ]);

      const completedSet = new Set((completedRows || []).map((r: any) => r.lesson_id));
      const submittedSet = new Set((subs || []).map((s: any) => s.assignment_id));

      (weakRows || []).slice(0, 2).forEach((wt: any) => {
        synthesized.push({
          id: `rec-wt-${wt.id}`,
          title: `Strengthen ${wt.topic_tag}`,
          reason: `Your accuracy in ${wt.topic_tag} (${wt.courses?.title || 'course'}) is ${wt.accuracy_percentage}%. Ask the AI Tutor or review lesson notes.`,
          actionType: 'tutor',
          targetUrl: `/courses/${wt.course_id}`,
          priority: Number(wt.accuracy_percentage) < 50 ? 'High' : 'Medium',
        });
      });

      (enrollments || []).forEach((e: any) => {
        const lessons = (e.courses?.modules || [])
          .sort((a: any, b: any) => (a.order_index || 0) - (b.order_index || 0))
          .flatMap((m: any) => (m.lessons || []).sort((a: any, b: any) => (a.order_index || 0) - (b.order_index || 0)));
        const nextLesson = lessons.find((l: any) => !completedSet.has(l.id));
        if (nextLesson && synthesized.length < 4) {
          synthesized.push({
            id: `rec-next-${nextLesson.id}`,
            title: `Continue: ${nextLesson.title}`,
            reason: `Next uncompleted lesson in ${e.courses?.title || 'your enrolled course'}.`,
            actionType: 'lesson',
            targetUrl: `/courses/${e.course_id}/lesson/${nextLesson.id}`,
            priority: 'Medium',
          });
        }
      });

      (assignments || []).forEach((a: any) => {
        if (!submittedSet.has(a.id) && synthesized.length < 5) {
          synthesized.push({
            id: `rec-assign-${a.id}`,
            title: `Complete ${a.title}`,
            reason: `Due ${new Date(a.due_date).toLocaleDateString()} — not yet submitted.`,
            actionType: 'assignment',
            targetUrl: `/assignments/${a.id}`,
            priority: 'High',
          });
        }
      });

      return createServiceResponse(synthesized, null, true);
    } catch (err: any) {
      return createServiceResponse<Recommendation[]>([], err.message, true);
    }
  },

  async getActivityHistory(): Promise<ServiceResponse<ActivityDay[]>> {
    if (isMockMode) {
      await new Promise((res) => setTimeout(res, 120));
      return createServiceResponse(mockActivityHistory);
    }

    try {
      const { data: authData } = await supabase.auth.getUser();
      if (!authData?.user) return createServiceResponse<ActivityDay[]>([], 'User not authenticated', true);

      const sinceDate = new Date();
      sinceDate.setDate(sinceDate.getDate() - 13);

      const { data, error } = await supabase
        .from('student_activity')
        .select('activity_type, duration_minutes, created_at')
        .eq('user_id', authData.user.id)
        .gte('created_at', sinceDate.toISOString());

      if (error) {
        return createServiceResponse<ActivityDay[]>([], error.message, true);
      }

      const byDate = new Map<string, { minutes: number; lessons: number }>();
      (data || []).forEach((row: any) => {
        const dayKey = new Date(row.created_at).toISOString().split('T')[0];
        const cur = byDate.get(dayKey) || { minutes: 0, lessons: 0 };
        cur.minutes += Number(row.duration_minutes) || 0;
        if (row.activity_type === 'lesson_completed') cur.lessons += 1;
        byDate.set(dayKey, cur);
      });

      const today = new Date();
      const days: ActivityDay[] = [];
      for (let i = 13; i >= 0; i--) {
        const d = new Date(today);
        d.setDate(d.getDate() - i);
        const key = d.toISOString().split('T')[0];
        const entry = byDate.get(key) || { minutes: 0, lessons: 0 };
        days.push({
          date: key,
          hoursSpent: Math.round((entry.minutes / 60) * 10) / 10,
          lessonsCompleted: entry.lessons,
        });
      }

      return createServiceResponse(days, null, true);
    } catch (err: any) {
      return createServiceResponse<ActivityDay[]>([], err.message, true);
    }
  },

  async getRecentActivities(): Promise<ServiceResponse<RecentActivityItem[]>> {
    if (isMockMode) {
      return createServiceResponse([
        {
          id: 'a1',
          activityType: 'lesson_completed',
          title: 'Completed Linear Regression Video',
          courseTitle: 'Machine Learning',
          createdAt: new Date(Date.now() - 2 * 3600 * 1000).toISOString(),
        },
        {
          id: 'a2',
          activityType: 'quiz_submitted',
          title: 'Scored 85% on Normalization Quiz',
          courseTitle: 'DBMS',
          createdAt: new Date(Date.now() - 24 * 3600 * 1000).toISOString(),
        },
      ]);
    }

    try {
      const { data: authData } = await supabase.auth.getUser();
      if (!authData?.user) return createServiceResponse([], 'Not authenticated', true);

      const { data, error } = await supabase
        .from('student_activity')
        .select('id, activity_type, title, created_at, courses(title)')
        .eq('user_id', authData.user.id)
        .order('created_at', { ascending: false })
        .limit(6);

      if (error) return createServiceResponse([], error.message, true);

      const items: RecentActivityItem[] = (data || []).map((row: any) => ({
        id: row.id,
        activityType: row.activity_type,
        title: row.title,
        courseTitle: row.courses?.title || 'TutorGPT LMS',
        createdAt: row.created_at,
      }));
      return createServiceResponse(items, null, true);
    } catch (err: any) {
      return createServiceResponse([], err.message, true);
    }
  },
};
