import { Course, CourseFilters } from '../types';
import { mockCourses } from '../data/mockCourses';
import { createServiceResponse, ServiceResponse } from './api';
import { supabase, isMockMode } from '../lib/supabase';

function mapSupabaseCourseToFrontend(dbCourse: any): Course {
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
          type: 'video' as const,
          completed: false,
        })),
    }));

  const totalLessons = modules.reduce((acc: number, m: any) => acc + m.lessons.length, 0);

  return {
    id: dbCourse.id,
    provider: dbCourse.provider || 'NPTEL',
    providerCourseId: dbCourse.id.substring(0, 8),
    title: dbCourse.title,
    slug: dbCourse.id,
    instructor: dbCourse.instructor_name || 'NPTEL Faculty',
    institution: dbCourse.provider === 'SWAYAM' ? 'IIT Bombay' : 'IIT Madras',
    description: dbCourse.description,
    thumbnailUrl: dbCourse.thumbnail_url || 'https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?auto=format&fit=crop&q=80&w=800',
    category: dbCourse.category || 'Computer Science',
    level: dbCourse.level || 'Beginner',
    durationWeeks: dbCourse.duration_weeks || 8,
    totalLessons: totalLessons || 12,
    sourceUrl: 'https://nptel.ac.in',
    modules,
    enrolledStudentsCount: 1420,
    rating: 4.8,
  };
}

export const courseService = {
  async getCourses(filters?: Partial<CourseFilters>): Promise<ServiceResponse<Course[]>> {
    if (isMockMode) {
      await new Promise((res) => setTimeout(res, 150));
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
        .eq('is_published', true);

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
        query = query.ilike('title', `%${filters.searchQuery}%`);
      }

      const { data, error } = await query;

      if (error) {
        return createServiceResponse<Course[]>([], error.message, true);
      }

      const courses = (data || []).map(mapSupabaseCourseToFrontend);
      return createServiceResponse(courses, null, true);
    } catch (err: any) {
      return createServiceResponse<Course[]>([], err.message || 'Failed to fetch courses', true);
    }
  },

  async getCourseById(courseId: string): Promise<ServiceResponse<Course | null>> {
    if (isMockMode) {
      await new Promise((res) => setTimeout(res, 150));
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

      const { data, error } = await supabase
        .from('courses')
        .select(`
          *,
          modules (
            *,
            lessons (*)
          )
        `)
        .eq('id', courseId)
        .single();

      if (error || !data) {
        return createServiceResponse<Course | null>(null, error?.message || 'Course not found in database', true);
      }

      return createServiceResponse(mapSupabaseCourseToFrontend(data), null, true);
    } catch (err: any) {
      return createServiceResponse<Course | null>(null, err.message || 'Error loading course from database', true);
    }
  },

  async getEnrolledCourses(studentCourseIds: string[]): Promise<ServiceResponse<Course[]>> {
    if (isMockMode) {
      await new Promise((res) => setTimeout(res, 150));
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
      const { data: coursesData, error: coursesError } = await supabase
        .from('courses')
        .select(`
          *,
          modules (
            *,
            lessons (*)
          )
        `)
        .in('id', ids);

      if (coursesError) {
        return createServiceResponse<Course[]>([], coursesError.message, true);
      }

      return createServiceResponse((coursesData || []).map(mapSupabaseCourseToFrontend), null, true);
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

      return createServiceResponse(true, null, true);
    } catch (err: any) {
      return createServiceResponse(false, err.message || 'Failed to enroll', true);
    }
  },
};
