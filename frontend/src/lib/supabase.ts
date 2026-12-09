import { createClient } from '@supabase/supabase-js';

// Environment Configuration with Safe Fallbacks
export const DATA_SOURCE = (import.meta.env.VITE_DATA_SOURCE || 'mock').toLowerCase();

export const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || 'https://mghyplmegrmpkuslxyqw.supabase.co';
export const supabaseKey =
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
  import.meta.env.VITE_SUPABASE_ANON_KEY ||
  '';

export const ragServiceUrl = import.meta.env.VITE_RAG_SERVICE_URL || 'http://localhost:8000';

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseKey);

export const getInitialMockMode = (): boolean => {
  if (typeof window !== 'undefined') {
    const stored = localStorage.getItem('tutorgpt_data_source');
    if (stored === 'mock') return true;
    if (stored === 'supabase') return false;
  }
  return DATA_SOURCE === 'mock' || !isSupabaseConfigured;
};

export let isMockMode = getInitialMockMode();

export const setDataSourceMode = (mode: 'mock' | 'supabase') => {
  if (typeof window !== 'undefined') {
    localStorage.setItem('tutorgpt_data_source', mode);
    window.location.reload();
  }
};

// Initialize Supabase client
export const supabase = createClient(
  supabaseUrl || 'https://mghyplmegrmpkuslxyqw.supabase.co',
  supabaseKey || 'placeholder-anon-key',
  {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
    },
  }
);
