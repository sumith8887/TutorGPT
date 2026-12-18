import { Student, LoginCredentials, RegisterData, LearningPreferences } from '../types';
import { mockStudent } from '../data/mockStudent';
import { createServiceResponse, ServiceResponse } from './api';
import { supabase, isMockMode } from '../lib/supabase';

export interface UpdateProfileInput {
  name: string;
  bio?: string;
  avatarFile?: File | null;
  learningPreferences?: LearningPreferences;
}

export const authService = {
  async getCurrentUser(): Promise<ServiceResponse<Student>> {
    if (isMockMode) {
      await new Promise((res) => setTimeout(res, 120));
      return createServiceResponse(mockStudent);
    }

    try {
      const { data: { session }, error: sessionError } = await supabase.auth.getSession();
      if (sessionError || !session?.user) {
        return createServiceResponse<Student>(null, sessionError?.message || 'No active session', true);
      }

      const authUser = session.user;
      const { data: profile, error: profileError } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', authUser.id)
        .maybeSingle();

      if (profileError || !profile) {
        // Security: never trust user_metadata.role for privilege elevation
        const fallbackStudent: Student = {
          id: authUser.id,
          email: authUser.email || '',
          name: authUser.user_metadata?.full_name || authUser.email?.split('@')[0] || 'Student',
          role: 'student',
          avatarUrl: authUser.user_metadata?.avatar_url,
          enrolledCourseIds: [],
          learningStreak: 0,
          totalHoursLearned: 0,
          points: 0,
          learningPreferences: { autoHints: true, revisionReminders: true },
          createdAt: authUser.created_at || new Date().toISOString(),
        };
        return createServiceResponse(fallbackStudent, null, true);
      }

      const [{ data: enrollments }, { data: activities }] = await Promise.all([
        supabase.from('enrollments').select('course_id').eq('user_id', authUser.id),
        supabase.from('student_activity').select('duration_minutes').eq('user_id', authUser.id),
      ]);

      const enrolledCourseIds = enrollments ? enrollments.map((e) => e.course_id) : [];
      const totalMinutes = (activities || []).reduce((sum, a) => sum + (Number(a.duration_minutes) || 0), 0);
      const prefs = profile.learning_preferences || {};

      const student: Student = {
        id: profile.id,
        email: profile.email,
        name: profile.full_name || profile.email.split('@')[0],
        avatarUrl: profile.avatar_url,
        bio: profile.bio || '',
        role: profile.role === 'admin' ? 'admin' : 'student',
        enrolledCourseIds,
        learningStreak: profile.streak_days || 0,
        totalHoursLearned: Math.round((totalMinutes / 60) * 10) / 10,
        points: profile.points || 0,
        learningPreferences: {
          autoHints: prefs.auto_hints !== false,
          revisionReminders: prefs.revision_reminders !== false,
        },
        createdAt: profile.created_at,
      };

      return createServiceResponse(student, null, true);
    } catch (err: any) {
      return createServiceResponse<Student>(null, err.message || 'Authentication error', true);
    }
  },

  async login(credentials: LoginCredentials): Promise<ServiceResponse<Student>> {
    if (isMockMode) {
      await new Promise((res) => setTimeout(res, 200));
      const user: Student = {
        ...mockStudent,
        email: credentials.email || mockStudent.email,
        role: credentials.email.toLowerCase().includes('admin') ? 'admin' : 'student',
      };
      return createServiceResponse(user);
    }

    try {
      const { error } = await supabase.auth.signInWithPassword({
        email: credentials.email.trim(),
        password: credentials.password || '',
      });

      if (error) {
        return createServiceResponse<Student>(null, error.message, true);
      }

      return await this.getCurrentUser();
    } catch (err: any) {
      return createServiceResponse<Student>(null, err.message || 'Login failed', true);
    }
  },

  async register(data: RegisterData): Promise<ServiceResponse<{ user: Student | null; confirmationRequired: boolean }>> {
    if (isMockMode) {
      await new Promise((res) => setTimeout(res, 250));
      const newUser: Student = {
        id: `student-${Date.now()}`,
        email: data.email,
        name: data.name,
        role: 'student',
        enrolledCourseIds: [],
        learningStreak: 1,
        totalHoursLearned: 0,
        points: 0,
        learningPreferences: { autoHints: true, revisionReminders: true },
        createdAt: new Date().toISOString(),
      };
      return createServiceResponse({ user: newUser, confirmationRequired: false });
    }

    try {
      const { data: authData, error } = await supabase.auth.signUp({
        email: data.email.trim(),
        password: data.password || '',
        options: {
          emailRedirectTo: `${window.location.origin}/login`,
          data: {
            full_name: data.name.trim(),
          },
        },
      });

      if (error) {
        return createServiceResponse<{ user: Student | null; confirmationRequired: boolean }>(null, error.message, true);
      }

      if (authData.session && authData.user) {
        const userRes = await this.getCurrentUser();
        return createServiceResponse({ user: userRes.data, confirmationRequired: false }, userRes.error, true);
      }

      return createServiceResponse({ user: null, confirmationRequired: true }, null, true);
    } catch (err: any) {
      return createServiceResponse<{ user: Student | null; confirmationRequired: boolean }>(
        null,
        err.message || 'Registration failed',
        true
      );
    }
  },

  async forgotPassword(email: string): Promise<ServiceResponse<boolean>> {
    if (isMockMode) {
      await new Promise((res) => setTimeout(res, 200));
      return createServiceResponse(true);
    }

    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
        redirectTo: `${window.location.origin}/reset-password`,
      });
      if (error) {
        return createServiceResponse(false, error.message, true);
      }
      return createServiceResponse(true, null, true);
    } catch (err: any) {
      return createServiceResponse(false, err.message || 'Password reset request failed', true);
    }
  },

  async updatePassword(newPassword: string): Promise<ServiceResponse<boolean>> {
    if (isMockMode) {
      await new Promise((res) => setTimeout(res, 200));
      return createServiceResponse(true);
    }

    try {
      const { error } = await supabase.auth.updateUser({ password: newPassword });
      if (error) {
        return createServiceResponse(false, error.message, true);
      }
      return createServiceResponse(true, null, true);
    } catch (err: any) {
      return createServiceResponse(false, err.message || 'Failed to update password', true);
    }
  },

  async updateProfile(input: UpdateProfileInput): Promise<ServiceResponse<Student>> {
    if (isMockMode) {
      await new Promise((res) => setTimeout(res, 200));
      const updated: Student = {
        ...mockStudent,
        name: input.name,
        bio: input.bio,
        learningPreferences: input.learningPreferences || mockStudent.learningPreferences,
      };
      return createServiceResponse(updated);
    }

    try {
      const { data: authData } = await supabase.auth.getUser();
      const userId = authData?.user?.id;
      if (!userId) {
        return createServiceResponse<Student>(null, 'Not authenticated', true);
      }

      let avatarUrl: string | undefined;
      if (input.avatarFile) {
        const ext = input.avatarFile.name.split('.').pop()?.toLowerCase() || 'png';
        const filePath = `${userId}/avatar-${Date.now()}.${ext}`;
        const { error: uploadError } = await supabase.storage
          .from('avatars')
          .upload(filePath, input.avatarFile, { upsert: true });

        if (uploadError) {
          return createServiceResponse<Student>(null, `Avatar upload failed: ${uploadError.message}`, true);
        }
        const { data: pubData } = supabase.storage.from('avatars').getPublicUrl(filePath);
        avatarUrl = pubData.publicUrl;
      }

      const updatePayload: Record<string, any> = {
        full_name: input.name.trim(),
        bio: input.bio ?? '',
        updated_at: new Date().toISOString(),
      };
      if (avatarUrl) {
        updatePayload.avatar_url = avatarUrl;
      }
      if (input.learningPreferences) {
        updatePayload.learning_preferences = {
          auto_hints: input.learningPreferences.autoHints,
          revision_reminders: input.learningPreferences.revisionReminders,
        };
      }

      const { error } = await supabase
        .from('profiles')
        .update(updatePayload)
        .eq('id', userId);

      if (error) {
        return createServiceResponse<Student>(null, error.message, true);
      }

      return await this.getCurrentUser();
    } catch (err: any) {
      return createServiceResponse<Student>(null, err.message || 'Failed to update profile', true);
    }
  },

  async logout(): Promise<ServiceResponse<boolean>> {
    if (isMockMode) {
      await new Promise((res) => setTimeout(res, 100));
      return createServiceResponse(true);
    }

    try {
      await supabase.auth.signOut();
      return createServiceResponse(true, null, true);
    } catch (err: any) {
      return createServiceResponse(false, err.message || 'Logout failed', true);
    }
  },
};
