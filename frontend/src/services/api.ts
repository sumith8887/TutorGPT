import { isSupabaseConfigured, supabase } from '../lib/supabase';

/**
 * Base service response wrapper for uniform handling of mock data and future Supabase calls.
 */
export interface ServiceResponse<T> {
  data: T | null;
  error: string | null;
  fromSupabase: boolean;
}

export const createServiceResponse = <T>(
  data: T | null,
  error: string | null = null,
  fromSupabase: boolean = false
): ServiceResponse<T> => ({
  data,
  error,
  fromSupabase,
});

export { supabase, isSupabaseConfigured };
