import { Lesson, TranscriptSegment } from '../types';
import { mockLessons } from '../data/mockLessons';
import { createServiceResponse, ServiceResponse } from './api';
import { supabase, isMockMode } from '../lib/supabase';

function buildTranscriptSegments(lessonId: string, transcriptText?: string | null, durationMinutes = 15): TranscriptSegment[] {
  if (!transcriptText || !transcriptText.trim()) return [];
  const sentences = transcriptText
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);
  if (sentences.length === 0) return [];
  const totalSec = Math.max(60, durationMinutes * 60);
  const step = Math.max(10, Math.floor(totalSec / sentences.length));
  return sentences.map((text, idx) => ({
    startTime: idx * step,
    endTime: (idx + 1) * step,
    text,
  }));
}

export const lessonService = {
  async getLessonById(lessonId: string): Promise<ServiceResponse<Lesson>> {
    if (isMockMode) {
      await new Promise((res) => setTimeout(res, 120));
      const lesson = mockLessons[lessonId] || mockLessons['les-ml-201'];
      return createServiceResponse(lesson);
    }

    try {
      const { data, error } = await supabase
        .from('lessons')
        .select(`
          *,
          videos (*),
          modules (
            id,
            title,
            course_id,
            courses (
              id,
              title,
              provider
            )
          )
        `)
        .eq('id', lessonId)
        .single();

      if (error || !data) {
        return createServiceResponse<Lesson>(null as any, error?.message || 'Lesson not found in database', true);
      }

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

      const videoRecord = Array.isArray(data.videos) ? data.videos[0] : data.videos;
      const rawVideoUrl = videoRecord?.video_url || data.video_url || '';
      const youtubeIdMatch = rawVideoUrl.match(/(?:v=|\/embed\/|\/watch\?v=|youtu\.be\/)([\w-]{11})/);
      const youtubeId = videoRecord?.youtube_id || (youtubeIdMatch ? youtubeIdMatch[1] : '');

      const courseId = data.modules?.course_id || data.modules?.courses?.id || '';
      const { data: linkedQuiz } = await supabase
        .from('quizzes')
        .select('id')
        .eq('lesson_id', lessonId)
        .maybeSingle();

      const segments = buildTranscriptSegments(data.id, data.transcript_text, data.duration_minutes || 15);

      const lesson: Lesson = {
        id: data.id,
        courseId,
        moduleId: data.module_id,
        title: data.title,
        description: data.description || '',
        orderNumber: data.order_index || 1,
        type: (data.lesson_type || 'video') as Lesson['type'],
        completed: isCompleted,
        quizId: linkedQuiz?.id,
        video: youtubeId
          ? {
              youtubeId,
              durationSeconds: videoRecord?.duration_seconds || (data.duration_minutes || 15) * 60,
              videoUrl: rawVideoUrl,
            }
          : undefined,
        note: {
          contentMarkdown: data.notes_markdown || data.transcript_text || 'No lecture notes have been added to this lesson yet.',
          keyConcepts: Array.isArray(data.key_concepts) && data.key_concepts.length > 0
            ? data.key_concepts
            : [data.title],
          readingTimeMinutes: Math.max(2, Math.ceil((data.duration_minutes || 15) / 3)),
        },
        transcript: segments.length > 0
          ? {
              lessonId: data.id,
              language: 'en',
              segments,
            }
          : undefined,
      };

      return createServiceResponse(lesson, null, true);
    } catch (err: any) {
      return createServiceResponse<Lesson>(null as any, err.message || 'Error retrieving lesson from database', true);
    }
  },

  async markLessonComplete(lessonId: string): Promise<ServiceResponse<boolean>> {
    if (isMockMode) {
      await new Promise((res) => setTimeout(res, 120));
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

      const userId = authData.user.id;
      const nowIso = new Date().toISOString();

      const { error } = await supabase
        .from('lesson_progress')
        .upsert(
          {
            user_id: userId,
            lesson_id: lessonId,
            is_completed: true,
            completed_at: nowIso,
          },
          { onConflict: 'user_id,lesson_id' }
        );

      if (error) {
        return createServiceResponse(false, error.message, true);
      }

      // Fetch lesson -> course_id to recalculate enrollment progress_percentage & log activity
      const { data: lessonRow } = await supabase
        .from('lessons')
        .select('id, title, duration_minutes, modules(course_id)')
        .eq('id', lessonId)
        .single();

      const modObj = Array.isArray(lessonRow?.modules) ? lessonRow?.modules[0] : lessonRow?.modules;
      const courseId = (modObj as any)?.course_id;

      if (courseId) {
        // Count total lessons in course
        const { data: courseModules } = await supabase
          .from('modules')
          .select('lessons(id)')
          .eq('course_id', courseId);

        const courseLessonIds: string[] = (courseModules || []).flatMap((m: any) =>
          (m.lessons || []).map((l: any) => l.id)
        );
        const totalInCourse = courseLessonIds.length;

        if (totalInCourse > 0) {
          const { count: completedCount } = await supabase
            .from('lesson_progress')
            .select('*', { count: 'exact', head: true })
            .eq('user_id', userId)
            .eq('is_completed', true)
            .in('lesson_id', courseLessonIds);

          const pct = Math.min(100, Math.round(((completedCount || 0) / totalInCourse) * 100));
          await supabase
            .from('enrollments')
            .upsert(
              {
                user_id: userId,
                course_id: courseId,
                progress_percentage: pct,
                status: pct >= 100 ? 'completed' : 'active',
                last_accessed_lesson_id: lessonId,
                updated_at: nowIso,
              },
              { onConflict: 'user_id,course_id' }
            );
        }

        await supabase.from('student_activity').insert({
          user_id: userId,
          course_id: courseId,
          lesson_id: lessonId,
          activity_type: 'lesson_completed',
          title: `Completed: ${lessonRow?.title || 'Lesson'}`,
          duration_minutes: lessonRow?.duration_minutes || 20,
        });
      }

      return createServiceResponse(true, null, true);
    } catch (err: any) {
      return createServiceResponse(false, err.message || 'Failed to update lesson progress', true);
    }
  },
};
