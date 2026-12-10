import { createClient } from '@supabase/supabase-js';

// Explicit Environment Configuration
export const DATA_SOURCE = (import.meta.env.VITE_DATA_SOURCE || 'mock').toLowerCase();

export const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || '';
export const supabaseKey =
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
  import.meta.env.VITE_SUPABASE_ANON_KEY ||
  '';

export const ragServiceUrl = (import.meta.env.VITE_RAG_SERVICE_URL || 'http://localhost:8000').replace(/\/+$/, '');

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseKey);

export const getInitialMockMode = (): boolean => {
  if (typeof window !== 'undefined' && import.meta.env.DEV) {
    const stored = localStorage.getItem('tutorgpt_data_source');
    if (stored === 'mock') return true;
    if (stored === 'supabase' && isSupabaseConfigured) return false;
  }
  if (DATA_SOURCE === 'mock') return true;
  if (DATA_SOURCE === 'supabase') return !isSupabaseConfigured;
  return true;
};

export const isMockMode = getInitialMockMode();
export const activeDataSource: 'mock' | 'supabase' = isMockMode ? 'mock' : 'supabase';

export const setDataSourceMode = (mode: 'mock' | 'supabase') => {
  if (typeof window !== 'undefined' && import.meta.env.DEV) {
    localStorage.setItem('tutorgpt_data_source', mode);
    window.location.reload();
  }
};

// Initialize Supabase client
export const supabase = createClient(
  supabaseUrl || 'https://placeholder.supabase.co',
  supabaseKey || 'placeholder-publishable-key',
  {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
    },
  }
);
