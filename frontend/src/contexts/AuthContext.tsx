import React, { createContext, useContext, useState, useEffect } from 'react';
import { Student, LoginCredentials, RegisterData } from '../types';
import { authService, UpdateProfileInput } from '../services/authService';
import { supabase, isMockMode } from '../lib/supabase';

interface AuthContextType {
  user: Student | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  authError: string | null;
  login: (credentials: LoginCredentials) => Promise<boolean>;
  register: (data: RegisterData) => Promise<{ success: boolean; confirmationRequired?: boolean }>;
  forgotPassword: (email: string) => Promise<boolean>;
  updatePassword: (newPassword: string) => Promise<boolean>;
  updateProfile: (input: UpdateProfileInput) => Promise<boolean>;
  logout: () => Promise<void>;
  switchRole: (role: 'student' | 'admin') => void;
  clearError: () => void;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<Student | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [authError, setAuthError] = useState<string | null>(null);

  const refreshUser = async () => {
    setIsLoading(true);
    setAuthError(null);
    const res = await authService.getCurrentUser();
    if (res.data) {
      setUser(res.data);
    } else if (!isMockMode) {
      setUser(null);
    }
    setIsLoading(false);
  };

  useEffect(() => {
    refreshUser();

    if (!isMockMode) {
      const {
        data: { subscription },
      } = supabase.auth.onAuthStateChange(async (event) => {
        if (event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED' || event === 'USER_UPDATED') {
          const res = await authService.getCurrentUser();
          if (res.data) setUser(res.data);
        } else if (event === 'SIGNED_OUT') {
          setUser(null);
        }
      });

      return () => {
        subscription.unsubscribe();
      };
    }
  }, []);

  const login = async (credentials: LoginCredentials): Promise<boolean> => {
    setIsLoading(true);
    setAuthError(null);
    const res = await authService.login(credentials);
    setIsLoading(false);
    if (res.data) {
      setUser(res.data);
      return true;
    } else {
      setAuthError(res.error || 'Login failed. Please check your credentials.');
      return false;
    }
  };

  const register = async (
    data: RegisterData
  ): Promise<{ success: boolean; confirmationRequired?: boolean }> => {
    setIsLoading(true);
    setAuthError(null);
    const res = await authService.register(data);
    setIsLoading(false);
    if (res.error) {
      setAuthError(res.error);
      return { success: false };
    }
    if (res.data?.user) {
      setUser(res.data.user);
      return { success: true, confirmationRequired: false };
    }
    if (res.data?.confirmationRequired) {
      return { success: true, confirmationRequired: true };
    }
    setAuthError('Registration could not be completed.');
    return { success: false };
  };

  const forgotPassword = async (email: string): Promise<boolean> => {
    setIsLoading(true);
    setAuthError(null);
    const res = await authService.forgotPassword(email);
    setIsLoading(false);
    if (res.error) {
      setAuthError(res.error);
      return false;
    }
    return true;
  };

  const updatePassword = async (newPassword: string): Promise<boolean> => {
    setIsLoading(true);
    setAuthError(null);
    const res = await authService.updatePassword(newPassword);
    setIsLoading(false);
    if (res.error) {
      setAuthError(res.error);
      return false;
    }
    return true;
  };

  const updateProfile = async (input: UpdateProfileInput): Promise<boolean> => {
    setAuthError(null);
    const res = await authService.updateProfile(input);
    if (res.data) {
      setUser(res.data);
      return true;
    }
    setAuthError(res.error || 'Failed to update profile');
    return false;
  };

  const logout = async () => {
    setIsLoading(true);
    await authService.logout();
    setUser(null);
    setIsLoading(false);
  };

  const switchRole = (role: 'student' | 'admin') => {
    // Security: role switching is strictly restricted to mock development mode
    if (!isMockMode) return;
    if (user) {
      setUser({ ...user, role });
    }
  };

  const clearError = () => setAuthError(null);

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: Boolean(user),
        isLoading,
        authError,
        login,
        register,
        forgotPassword,
        updatePassword,
        updateProfile,
        logout,
        switchRole,
        clearError,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
