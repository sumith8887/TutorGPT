import { Student, LoginCredentials, RegisterData } from '../types';
import { mockStudent } from '../data/mockStudent';
import { createServiceResponse, ServiceResponse } from './api';
import { supabase, isMockMode } from '../lib/supabase';

export const authService = {
  async getCurrentUser(): Promise<ServiceResponse<Student>> {
    if (isMockMode) {
      await new Promise((res) => setTimeout(res, 150));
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
        .single();

      if (profileError || !profile) {
        // Fallback to auth user metadata if profile trigger is delayed
        const fallbackStudent: Student = {
          id: authUser.id,
          email: authUser.email || '',
          name: authUser.user_metadata?.full_name || authUser.email?.split('@')[0] || 'Student',
          role: authUser.user_metadata?.role || 'student',
          avatarUrl: authUser.user_metadata?.avatar_url,
          enrolledCourseIds: [],
          learningStreak: 1,
          totalHoursLearned: 0,
          createdAt: authUser.created_at || new Date().toISOString(),
        };
        return createServiceResponse(fallbackStudent, null, true);
      }

      // Fetch enrolled course IDs from DB
      const { data: enrollments } = await supabase
        .from('enrollments')
        .select('course_id')
        .eq('user_id', authUser.id);

      const enrolledCourseIds = enrollments ? enrollments.map((e) => e.course_id) : [];

      const student: Student = {
        id: profile.id,
        email: profile.email,
        name: profile.full_name || profile.email.split('@')[0],
        avatarUrl: profile.avatar_url,
        role: profile.role || 'student',
        enrolledCourseIds,
        learningStreak: profile.streak_days || 1,
        totalHoursLearned: profile.points || 0,
        createdAt: profile.created_at,
      };

      return createServiceResponse(student, null, true);
    } catch (err: any) {
      return createServiceResponse<Student>(null, err.message || 'Authentication error', true);
    }
  },

  async login(credentials: LoginCredentials): Promise<ServiceResponse<Student>> {
    if (isMockMode) {
      await new Promise((res) => setTimeout(res, 250));
      const user: Student = {
        ...mockStudent,
        email: credentials.email || mockStudent.email,
        role: credentials.email.includes('admin') ? 'admin' : 'student',
      };
      return createServiceResponse(user);
    }

    try {
      const { error } = await supabase.auth.signInWithPassword({
        email: credentials.email,
        password: credentials.password || 'password123',
      });

      if (error) {
        return createServiceResponse<Student>(null, error.message, true);
      }

      return await this.getCurrentUser();
    } catch (err: any) {
      return createServiceResponse<Student>(null, err.message || 'Login failed', true);
    }
  },

  async register(data: RegisterData): Promise<ServiceResponse<Student>> {
    if (isMockMode) {
      await new Promise((res) => setTimeout(res, 300));
      const newUser: Student = {
        id: `student-${Date.now()}`,
        email: data.email,
        name: data.name,
        role: data.role || 'student',
        enrolledCourseIds: [],
        learningStreak: 1,
        totalHoursLearned: 0,
        createdAt: new Date().toISOString(),
      };
      return createServiceResponse(newUser);
    }

    try {
      const { data: authData, error } = await supabase.auth.signUp({
        email: data.email,
        password: data.password || 'password123',
        options: {
          data: {
            full_name: data.name,
            role: 'student', // Security requirement: self-registration is always student
          },
        },
      });

      if (error) {
        return createServiceResponse<Student>(null, error.message, true);
      }

      if (authData.user) {
        return await this.getCurrentUser();
      }

      return createServiceResponse<Student>(null, 'Registration pending email confirmation', true);
    } catch (err: any) {
      return createServiceResponse<Student>(null, err.message || 'Registration failed', true);
    }
  },

  async forgotPassword(email: string): Promise<ServiceResponse<boolean>> {
    if (isMockMode) {
      await new Promise((res) => setTimeout(res, 200));
      return createServiceResponse(true);
    }

    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/login`,
      });
      if (error) {
        return createServiceResponse(false, error.message, true);
      }
      return createServiceResponse(true, null, true);
    } catch (err: any) {
      return createServiceResponse(false, err.message || 'Password reset request failed', true);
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
