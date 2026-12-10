import { Course, CourseFilters, CourseProvider } from '../types';
import { mockCourses } from '../data/mockCourses';
import { createServiceResponse, ServiceResponse } from './api';
import { supabase, isMockMode } from '../lib/supabase';

function mapSupabaseCourseToFrontend(
  dbCourse: any,
  completedLessonIds: Set<string>,
  enrollmentCounts: Record<string, number>
): Course {
  const modules = (dbCourse.modules || [])
    .sort((a: any, b: any) => (a.order_index || 0) - (b.order_index || 0))
    .map((mod: any) => ({
      id: mod.id,
      courseId: dbCourse.id,
      orderNumber: mod.order_index || 1,
      title: mod.title,
      description: mod.description || '',
      lessons: (mod.lessons || [])
        .sort((l1: any, l2: any) => (l1.order_index || 0) - (l2.order_index || 0))
        .map((les: any) => ({
          id: les.id,
          title: les.title,
          duration: `${les.duration_minutes || 15} mins`,
          type: (les.lesson_type || 'video') as 'video' | 'notes' | 'quiz' | 'coding',
          completed: completedLessonIds.has(les.id),
        })),
    }));

  const totalLessons = modules.reduce((acc: number, m: any) => acc + m.lessons.length, 0);

  return {
    id: dbCourse.id,
    provider: dbCourse.provider || 'NPTEL',
    providerCourseId: dbCourse.provider_course_id || dbCourse.id.substring(0, 8),
    title: dbCourse.title,
    slug: dbCourse.id,
    instructor: dbCourse.instructor_name || 'NPTEL Faculty',
    institution: dbCourse.institution || (dbCourse.provider === 'SWAYAM' ? 'IIT Bombay' : 'IIT Madras'),
    description: dbCourse.description,
    thumbnailUrl:
      dbCourse.thumbnail_url ||
      'https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?auto=format&fit=crop&q=80&w=800',
    category: dbCourse.category || 'Computer Science',
    level: dbCourse.level || 'Beginner',
    durationWeeks: dbCourse.duration_weeks || 8,
    totalLessons,
    sourceUrl: dbCourse.source_url || (dbCourse.provider === 'SWAYAM' ? 'https://swayam.gov.in' : 'https://nptel.ac.in'),
    modules,
    enrolledStudentsCount: enrollmentCounts[dbCourse.id] || 0,
    rating: Number(dbCourse.rating) || 4.8,
    isPublished: dbCourse.is_published !== false,
  };
}

async function fetchUserCompletedLessonIds(): Promise<Set<string>> {
  const { data: authData } = await supabase.auth.getUser();
  if (!authData?.user) return new Set();
  const { data } = await supabase
    .from('lesson_progress')
    .select('lesson_id')
    .eq('user_id', authData.user.id)
    .eq('is_completed', true);
  return new Set((data || []).map((r: any) => r.lesson_id));
}

async function fetchEnrollmentCounts(): Promise<Record<string, number>> {
  const { data, error } = await supabase.rpc('get_course_enrollment_counts');
  if (error || !Array.isArray(data)) return {};
  const map: Record<string, number> = {};
  data.forEach((row: any) => {
    map[row.course_id] = Number(row.enrolled_count) || 0;
  });
  return map;
}

export const courseService = {
  async getCourses(filters?: Partial<CourseFilters>, includeUnpublished: boolean = false): Promise<ServiceResponse<Course[]>> {
    if (isMockMode) {
      await new Promise((res) => setTimeout(res, 120));
      let result = [...mockCourses];
      if (filters) {
        if (filters.searchQuery) {
          const query = filters.searchQuery.toLowerCase();
          result = result.filter(
            (c) =>
              c.title.toLowerCase().includes(query) ||
              c.instructor.toLowerCase().includes(query) ||
              c.description.toLowerCase().includes(query)
          );
        }
        if (filters.provider && filters.provider !== 'All') {
          result = result.filter((c) => c.provider === filters.provider);
        }
        if (filters.category && filters.category !== 'All') {
          result = result.filter((c) => c.category === filters.category);
        }
        if (filters.level && filters.level !== 'All') {
          result = result.filter((c) => c.level === filters.level);
        }
      }
      return createServiceResponse(result);
    }

    try {
      let query = supabase
        .from('courses')
        .select(`
          *,
          modules (
            *,
            lessons (*)
          )
        `)
        .order('created_at', { ascending: false });

      if (!includeUnpublished) {
        query = query.eq('is_published', true);
      }
      if (filters?.provider && filters.provider !== 'All') {
        query = query.eq('provider', filters.provider);
      }
      if (filters?.category && filters.category !== 'All') {
        query = query.eq('category', filters.category);
      }
      if (filters?.level && filters.level !== 'All') {
        query = query.eq('level', filters.level);
      }
      if (filters?.searchQuery) {
        query = query.or(`title.ilike.%${filters.searchQuery}%,instructor_name.ilike.%${filters.searchQuery}%`);
      }

      const [{ data, error }, completedIds, counts] = await Promise.all([
        query,
        fetchUserCompletedLessonIds(),
        fetchEnrollmentCounts(),
      ]);

      if (error) {
        return createServiceResponse<Course[]>([], error.message, true);
      }

      const courses = (data || []).map((c: any) => mapSupabaseCourseToFrontend(c, completedIds, counts));
      return createServiceResponse(courses, null, true);
    } catch (err: any) {
      return createServiceResponse<Course[]>([], err.message || 'Failed to fetch courses', true);
    }
  },

  async getCourseById(courseId: string): Promise<ServiceResponse<Course | null>> {
    if (isMockMode) {
      await new Promise((res) => setTimeout(res, 120));
      const course = mockCourses.find((c) => c.id === courseId || c.slug === courseId);
      if (!course) {
        return createServiceResponse<Course | null>(null, `Course with ID ${courseId} not found`);
      }
      return createServiceResponse(course);
    }

    try {
      const isUUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(courseId);
      if (!isUUID) {
        return createServiceResponse<Course | null>(null, `Course ID '${courseId}' is not a valid database identifier.`, true);
      }

      const [{ data, error }, completedIds, counts] = await Promise.all([
        supabase
          .from('courses')
          .select(`
            *,
            modules (
              *,
              lessons (*)
            )
          `)
          .eq('id', courseId)
          .single(),
        fetchUserCompletedLessonIds(),
        fetchEnrollmentCounts(),
      ]);

      if (error || !data) {
        return createServiceResponse<Course | null>(null, error?.message || 'Course not found in database', true);
      }

      return createServiceResponse(mapSupabaseCourseToFrontend(data, completedIds, counts), null, true);
    } catch (err: any) {
      return createServiceResponse<Course | null>(null, err.message || 'Error loading course from database', true);
    }
  },

  async getCourseQuizzes(courseId: string): Promise<ServiceResponse<{ id: string; title: string; lessonId?: string; passingScore: number; timeLimitMinutes: number }[]>> {
    if (isMockMode) {
      return createServiceResponse([
        { id: 'quiz-ml-204', title: 'Regression & Cost Functions Checkpoint', passingScore: 70, timeLimitMinutes: 15 },
      ]);
    }
    try {
      const { data, error } = await supabase
        .from('quizzes')
        .select('id, title, lesson_id, passing_score, time_limit_minutes')
        .eq('course_id', courseId)
        .order('created_at', { ascending: true });
      if (error) return createServiceResponse([], error.message, true);
      return createServiceResponse(
        (data || []).map((q: any) => ({
          id: q.id,
          title: q.title,
          lessonId: q.lesson_id,
          passingScore: q.passing_score || 70,
          timeLimitMinutes: q.time_limit_minutes || 15,
        })),
        null,
        true
      );
    } catch (err: any) {
      return createServiceResponse([], err.message, true);
    }
  },

  async isEnrolled(courseId: string): Promise<boolean> {
    if (isMockMode) return true;
    const { data: authData } = await supabase.auth.getUser();
    if (!authData?.user) return false;
    const { data } = await supabase
      .from('enrollments')
      .select('id')
      .eq('user_id', authData.user.id)
      .eq('course_id', courseId)
      .maybeSingle();
    return Boolean(data);
  },

  async getEnrolledCourses(studentCourseIds: string[]): Promise<ServiceResponse<Course[]>> {
    if (isMockMode) {
      await new Promise((res) => setTimeout(res, 120));
      const enrolled = mockCourses.filter((c) => studentCourseIds.includes(c.id));
      return createServiceResponse(enrolled);
    }

    try {
      const { data: authData } = await supabase.auth.getUser();
      if (!authData?.user) {
        return createServiceResponse<Course[]>([], 'User not authenticated', true);
      }

      const { data: enrollments, error: enrollError } = await supabase
        .from('enrollments')
        .select('course_id')
        .eq('user_id', authData.user.id);

      if (enrollError) {
        return createServiceResponse<Course[]>([], enrollError.message, true);
      }

      if (!enrollments || enrollments.length === 0) {
        return createServiceResponse<Course[]>([], null, true);
      }

      const ids = enrollments.map((e) => e.course_id);
      const [{ data: coursesData, error: coursesError }, completedIds, counts] = await Promise.all([
        supabase
          .from('courses')
          .select(`
            *,
            modules (
              *,
              lessons (*)
            )
          `)
          .in('id', ids),
        fetchUserCompletedLessonIds(),
        fetchEnrollmentCounts(),
      ]);

      if (coursesError) {
        return createServiceResponse<Course[]>([], coursesError.message, true);
      }

      return createServiceResponse(
        (coursesData || []).map((c: any) => mapSupabaseCourseToFrontend(c, completedIds, counts)),
        null,
        true
      );
    } catch (err: any) {
      return createServiceResponse<Course[]>([], err.message || 'Failed to load enrolled courses', true);
    }
  },

  async enrollInCourse(courseId: string): Promise<ServiceResponse<boolean>> {
    if (isMockMode) {
      await new Promise((res) => setTimeout(res, 150));
      return createServiceResponse(true);
    }

    try {
      const { data: authData } = await supabase.auth.getUser();
      if (!authData?.user) {
        return createServiceResponse(false, 'Must be logged in to enroll', true);
      }

      const { error } = await supabase
        .from('enrollments')
        .upsert(
          { user_id: authData.user.id, course_id: courseId, status: 'active' },
          { onConflict: 'user_id,course_id' }
        );

      if (error) {
        return createServiceResponse(false, error.message, true);
      }

      const { data: courseRow } = await supabase.from('courses').select('title').eq('id', courseId).maybeSingle();
      await supabase.from('student_activity').insert({
        user_id: authData.user.id,
        course_id: courseId,
        activity_type: 'course_enrolled',
        title: `Enrolled in ${courseRow?.title || 'Course'}`,
        duration_minutes: 5,
      });

      return createServiceResponse(true, null, true);
    } catch (err: any) {
      return createServiceResponse(false, err.message || 'Failed to enroll', true);
    }
  },

  // Admin Course Management Operations
  async toggleCoursePublish(courseId: string, isPublished: boolean): Promise<ServiceResponse<boolean>> {
    if (isMockMode) return createServiceResponse(true);
    const { error } = await supabase
      .from('courses')
      .update({ is_published: isPublished, updated_at: new Date().toISOString() })
      .eq('id', courseId);
    if (error) return createServiceResponse(false, error.message, true);
    return createServiceResponse(true, null, true);
  },

  async deleteCourse(courseId: string): Promise<ServiceResponse<boolean>> {
    if (isMockMode) return createServiceResponse(true);
    const { error } = await supabase.from('courses').delete().eq('id', courseId);
    if (error) return createServiceResponse(false, error.message, true);
    return createServiceResponse(true, null, true);
  },

  async deleteModule(moduleId: string): Promise<ServiceResponse<boolean>> {
    if (isMockMode) return createServiceResponse(true);
    const { error } = await supabase.from('modules').delete().eq('id', moduleId);
    if (error) return createServiceResponse(false, error.message, true);
    return createServiceResponse(true, null, true);
  },

  async deleteLesson(lessonId: string): Promise<ServiceResponse<boolean>> {
    if (isMockMode) return createServiceResponse(true);
    const { error } = await supabase.from('lessons').delete().eq('id', lessonId);
    if (error) return createServiceResponse(false, error.message, true);
    return createServiceResponse(true, null, true);
  },

  async addLessonToModule(input: {
    moduleId: string;
    title: string;
    description?: string;
    videoUrl?: string;
    notesMarkdown?: string;
    transcriptText?: string;
    durationMinutes?: number;
    orderIndex: number;
  }): Promise<ServiceResponse<boolean>> {
    if (isMockMode) return createServiceResponse(true);
    const { data: lesson, error } = await supabase
      .from('lessons')
      .insert({
        module_id: input.moduleId,
        title: input.title,
        description: input.description || '',
        video_url: input.videoUrl || null,
        notes_markdown: input.notesMarkdown || null,
        transcript_text: input.transcriptText || null,
        duration_minutes: input.durationMinutes || 20,
        order_index: input.orderIndex,
      })
      .select()
      .single();
    if (error || !lesson) return createServiceResponse(false, error?.message || 'Failed to add lesson', true);

    if (input.videoUrl) {
      const ytMatch = input.videoUrl.match(/(?:v=|\/embed\/|\/watch\?v=|youtu\.be\/)([\w-]{11})/);
      await supabase.from('videos').upsert({
        lesson_id: lesson.id,
        youtube_id: ytMatch ? ytMatch[1] : null,
        video_url: input.videoUrl,
        duration_seconds: (input.durationMinutes || 20) * 60,
        provider: 'YouTube',
      });
    }
    return createServiceResponse(true, null, true);
  },

  async addCourseResource(input: {
    courseId: string;
    title: string;
    description: string;
    fileType: string;
    fileUrl: string;
    provider: CourseProvider;
  }): Promise<ServiceResponse<boolean>> {
    if (isMockMode) return createServiceResponse(true);
    const { error } = await supabase.from('resources').insert({
      course_id: input.courseId,
      title: input.title,
      description: input.description,
      file_type: input.fileType,
      file_url: input.fileUrl,
      provider: input.provider,
    });
    if (error) return createServiceResponse(false, error.message, true);
    return createServiceResponse(true, null, true);
  },
};
