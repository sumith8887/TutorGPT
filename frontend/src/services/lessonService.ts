import { Lesson } from '../types';
import { mockLessons } from '../data/mockLessons';
import { createServiceResponse, ServiceResponse } from './api';
import { supabase, isMockMode } from '../lib/supabase';

export const lessonService = {
  async getLessonById(lessonId: string): Promise<ServiceResponse<Lesson>> {
    if (isMockMode) {
      await new Promise((res) => setTimeout(res, 150));
      const lesson = mockLessons[lessonId] || mockLessons['les-ml-201'];
      return createServiceResponse(lesson);
    }

    try {
      const { data, error } = await supabase
        .from('lessons')
        .select(`
          *,
          modules (
            id,
            title,
            course_id,
            courses (
              id,
              title
            )
          )
        `)
        .eq('id', lessonId)
        .single();

      if (error || !data) {
        return createServiceResponse<Lesson>(null as any, error?.message || 'Lesson not found in database', true);
      }

      // Check real user completion status in lesson_progress
      let isCompleted = false;
      const { data: authData } = await supabase.auth.getUser();
      if (authData?.user) {
        const { data: prog } = await supabase
          .from('lesson_progress')
          .select('is_completed')
          .eq('user_id', authData.user.id)
          .eq('lesson_id', lessonId)
          .maybeSingle();
        if (prog?.is_completed) isCompleted = true;
      }

      const youtubeIdMatch = data.video_url?.match(/(?:v=|\/embed\/|\/watch\?v=|\/)([\w-]{11})/);
      const youtubeId = youtubeIdMatch ? youtubeIdMatch[1] : 'aircAruvnKk';

      const lesson: Lesson = {
        id: data.id,
        courseId: data.modules?.course_id || data.modules?.courses?.id || 'course-ml-001',
        moduleId: data.module_id,
        title: data.title,
        description: data.description || '',
        orderNumber: data.order_index || 1,
        type: 'video',
        completed: isCompleted,
        video: {
          youtubeId,
          durationSeconds: (data.duration_minutes || 15) * 60,
          videoUrl: data.video_url || 'https://www.youtube.com/watch?v=kHwlB_j7Hkc',
        },
        note: {
          contentMarkdown: data.notes_markdown || data.transcript_text || '# Lesson Notes\n\nNotes content loading...',
          keyConcepts: [data.title, 'NPTEL Core Concept', 'Lecture Transcript'],
          readingTimeMinutes: Math.ceil((data.duration_minutes || 15) / 3),
        },
      };

      return createServiceResponse(lesson, null, true);
    } catch (err: any) {
      return createServiceResponse<Lesson>(null as any, err.message || 'Error retrieving lesson from database', true);
    }
  },

  async markLessonComplete(lessonId: string): Promise<ServiceResponse<boolean>> {
    if (isMockMode) {
      await new Promise((res) => setTimeout(res, 150));
      if (mockLessons[lessonId]) {
        mockLessons[lessonId].completed = true;
      }
      return createServiceResponse(true);
    }

    try {
      const { data: authData } = await supabase.auth.getUser();
      if (!authData?.user) {
        return createServiceResponse(false, 'User not authenticated', true);
      }

      const { error } = await supabase
        .from('lesson_progress')
        .upsert(
          {
            user_id: authData.user.id,
            lesson_id: lessonId,
            is_completed: true,
            completed_at: new Date().toISOString(),
          },
          { onConflict: 'user_id,lesson_id' }
        );

      if (error) {
        return createServiceResponse(false, error.message, true);
      }

      return createServiceResponse(true, null, true);
    } catch (err: any) {
      return createServiceResponse(false, err.message || 'Failed to update lesson progress', true);
    }
  },
};
