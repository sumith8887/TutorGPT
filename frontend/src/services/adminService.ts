import { createServiceResponse, ServiceResponse } from './api';
import { supabase, ragServiceUrl, isMockMode } from '../lib/supabase';

export interface AdminDashboardMetrics {
  totalStudents: number;
  totalCourses: number;
  totalChunks: number;
  avgCompletionRate: number;
  totalQuizAttempts: number;
  totalTutorMessages: number;
}

export interface AdminStudentRow {
  id: string;
  name: string;
  email: string;
  enrolledCoursesCount: number;
  streakDays: number;
  weakTopics: string[];
}

export interface AdminWeakTopicStat {
  topic: string;
  studentCount: number;
  avgAccuracy: number;
}

export interface AdminDocumentRecord {
  id: string;
  title: string;
  course_id?: string;
  provider: string;
  file_type: string;
  status: string;
  created_at: string;
  ingestion_jobs?: { id: string; status: string; chunks_created: number; error_message?: string }[];
}

export interface IngestResultPayload {
  job_id: string;
  document_id: string;
  chunks_created: number;
  status: string;
  message: string;
}

export const adminService = {
  async getDashboardMetrics(): Promise<ServiceResponse<AdminDashboardMetrics>> {
    if (isMockMode) {
      return createServiceResponse({
        totalStudents: 3,
        totalCourses: 3,
        totalChunks: 12,
        avgCompletionRate: 68,
        totalQuizAttempts: 5,
        totalTutorMessages: 14,
      });
    }

    try {
      const [
        { count: studentCount },
        { count: courseCount },
        { count: chunkCount },
        { data: enrollments },
        { count: attemptCount },
        { count: tutorCount },
      ] = await Promise.all([
        supabase.from('profiles').select('*', { count: 'exact', head: true }).eq('role', 'student'),
        supabase.from('courses').select('*', { count: 'exact', head: true }),
        supabase.from('document_chunks').select('*', { count: 'exact', head: true }),
        supabase.from('enrollments').select('progress_percentage'),
        supabase.from('quiz_attempts').select('*', { count: 'exact', head: true }),
        supabase.from('tutor_messages').select('*', { count: 'exact', head: true }).eq('sender', 'tutor'),
      ]);

      const enrollList = enrollments || [];
      const avgCompletion =
        enrollList.length > 0
          ? Math.round(
              enrollList.reduce((sum, e: any) => sum + (Number(e.progress_percentage) || 0), 0) / enrollList.length
            )
          : 0;

      return createServiceResponse(
        {
          totalStudents: studentCount || 0,
          totalCourses: courseCount || 0,
          totalChunks: chunkCount || 0,
          avgCompletionRate: avgCompletion,
          totalQuizAttempts: attemptCount || 0,
          totalTutorMessages: tutorCount || 0,
        },
        null,
        true
      );
    } catch (err: any) {
      return createServiceResponse<AdminDashboardMetrics>(null, err.message || 'Failed to load admin metrics', true);
    }
  },

  async getStudentRoster(): Promise<ServiceResponse<AdminStudentRow[]>> {
    if (isMockMode) {
      return createServiceResponse([
        {
          id: 'mock-1',
          name: 'Alex Johnson (Mock)',
          email: 'alex.dev@tutorgpt.edu',
          enrolledCoursesCount: 3,
          streakDays: 12,
          weakTopics: ['Probability & Residuals'],
        },
      ]);
    }

    try {
      const [{ data: profiles, error }, { data: enrollments }, { data: weakTopics }] = await Promise.all([
        supabase.from('profiles').select('id, full_name, email, streak_days, role').order('created_at', { ascending: false }),
        supabase.from('enrollments').select('user_id, course_id'),
        supabase.from('student_topic_performance').select('user_id, topic_tag, accuracy_percentage').lt('accuracy_percentage', 65),
      ]);

      if (error) return createServiceResponse([], error.message, true);

      const enrollCountMap = new Map<string, number>();
      (enrollments || []).forEach((e: any) => {
        enrollCountMap.set(e.user_id, (enrollCountMap.get(e.user_id) || 0) + 1);
      });

      const weakMap = new Map<string, string[]>();
      (weakTopics || []).forEach((w: any) => {
        const list = weakMap.get(w.user_id) || [];
        list.push(`${w.topic_tag} (${w.accuracy_percentage}%)`);
        weakMap.set(w.user_id, list);
      });

      const rows: AdminStudentRow[] = (profiles || []).map((p: any) => ({
        id: p.id,
        name: p.full_name || p.email.split('@')[0],
        email: p.email,
        enrolledCoursesCount: enrollCountMap.get(p.id) || 0,
        streakDays: p.streak_days || 0,
        weakTopics: weakMap.get(p.id) || [],
      }));

      return createServiceResponse(rows, null, true);
    } catch (err: any) {
      return createServiceResponse([], err.message, true);
    }
  },

  async getCohortWeakTopics(): Promise<ServiceResponse<AdminWeakTopicStat[]>> {
    if (isMockMode) {
      return createServiceResponse([
        { topic: 'Probability & Residuals', studentCount: 1, avgAccuracy: 52 },
      ]);
    }
    try {
      const { data, error } = await supabase
        .from('student_topic_performance')
        .select('topic_tag, accuracy_percentage')
        .lt('accuracy_percentage', 65);

      if (error) return createServiceResponse([], error.message, true);
      const grouped = new Map<string, { count: number; totalAcc: number }>();
      (data || []).forEach((row: any) => {
        const cur = grouped.get(row.topic_tag) || { count: 0, totalAcc: 0 };
        cur.count += 1;
        cur.totalAcc += Number(row.accuracy_percentage) || 0;
        grouped.set(row.topic_tag, cur);
      });

      const stats: AdminWeakTopicStat[] = Array.from(grouped.entries()).map(([topic, g]) => ({
        topic,
        studentCount: g.count,
        avgAccuracy: Math.round(g.totalAcc / g.count),
      }));
      stats.sort((a, b) => b.studentCount - a.studentCount);
      return createServiceResponse(stats, null, true);
    } catch (err: any) {
      return createServiceResponse([], err.message, true);
    }
  },

  async ingestTextDocument(input: {
    title: string;
    courseId: string;
    moduleId?: string;
    lessonId?: string;
    provider: string;
    contentText: string;
  }): Promise<ServiceResponse<IngestResultPayload>> {
    const { data: sessionData } = await supabase.auth.getSession();
    const token = sessionData?.session?.access_token;
    if (!token && !isMockMode) {
      return createServiceResponse<IngestResultPayload>(null, 'Admin authentication required.', true);
    }

    const res = await fetch(`${ragServiceUrl}/api/ingestion/documents`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify({
        title: input.title,
        course_id: input.courseId,
        module_id: input.moduleId || null,
        lesson_id: input.lessonId || null,
        provider: input.provider,
        content_text: input.contentText,
      }),
    });

    const body = await res.json().catch(() => ({}));
    if (!res.ok) {
      return createServiceResponse<IngestResultPayload>(null, body?.detail || `Ingestion failed (HTTP ${res.status})`, true);
    }
    return createServiceResponse<IngestResultPayload>(body, null, true);
  },

  async ingestFileUpload(input: {
    file: File;
    title: string;
    courseId: string;
    moduleId?: string;
    lessonId?: string;
    provider: string;
  }): Promise<ServiceResponse<IngestResultPayload>> {
    const { data: sessionData } = await supabase.auth.getSession();
    const token = sessionData?.session?.access_token;
    if (!token && !isMockMode) {
      return createServiceResponse<IngestResultPayload>(null, 'Admin authentication required.', true);
    }

    const form = new FormData();
    form.append('file', input.file);
    form.append('title', input.title);
    form.append('course_id', input.courseId);
    if (input.moduleId) form.append('module_id', input.moduleId);
    if (input.lessonId) form.append('lesson_id', input.lessonId);
    form.append('provider', input.provider);

    const res = await fetch(`${ragServiceUrl}/api/ingestion/upload`, {
      method: 'POST',
      headers: {
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: form,
    });

    const body = await res.json().catch(() => ({}));
    if (!res.ok) {
      return createServiceResponse<IngestResultPayload>(null, body?.detail || `File upload ingestion failed (HTTP ${res.status})`, true);
    }
    return createServiceResponse<IngestResultPayload>(body, null, true);
  },

  async listDocuments(): Promise<ServiceResponse<AdminDocumentRecord[]>> {
    if (isMockMode) return createServiceResponse([]);
    try {
      const { data, error } = await supabase
        .from('documents')
        .select('*, ingestion_jobs(*)')
        .order('created_at', { ascending: false })
        .limit(30);
      if (error) return createServiceResponse([], error.message, true);
      return createServiceResponse((data || []) as AdminDocumentRecord[], null, true);
    } catch (err: any) {
      return createServiceResponse([], err.message, true);
    }
  },
};
