import { Resource, ResourceFilters } from '../types';
import { mockResources } from '../data/mockResources';
import { createServiceResponse, ServiceResponse } from './api';
import { supabase, isMockMode } from '../lib/supabase';

export const resourceService = {
  async getResources(filters?: Partial<ResourceFilters>): Promise<ServiceResponse<Resource[]>> {
    if (isMockMode) {
      await new Promise((res) => setTimeout(res, 120));
      let result = [...mockResources];

      if (filters) {
        if (filters.searchQuery) {
          const q = filters.searchQuery.toLowerCase();
          result = result.filter(
            (r) =>
              r.title.toLowerCase().includes(q) ||
              r.description.toLowerCase().includes(q) ||
              r.courseTitle.toLowerCase().includes(q)
          );
        }
        if (filters.provider && filters.provider !== 'All') {
          result = result.filter((r) => r.provider === filters.provider);
        }
        if (filters.courseId && filters.courseId !== 'All') {
          result = result.filter((r) => r.courseId === filters.courseId);
        }
        if (filters.type && filters.type !== 'All') {
          result = result.filter((r) => r.type === filters.type);
        }
      }

      return createServiceResponse(result);
    }

    try {
      let query = supabase
        .from('resources')
        .select(`
          *,
          courses (
            id,
            title
          )
        `)
        .order('created_at', { ascending: false });

      if (filters?.provider && filters.provider !== 'All') {
        query = query.eq('provider', filters.provider);
      }
      if (filters?.courseId && filters.courseId !== 'All') {
        query = query.eq('course_id', filters.courseId);
      }
      if (filters?.type && filters.type !== 'All') {
        query = query.eq('file_type', filters.type);
      }
      if (filters?.searchQuery) {
        query = query.or(`title.ilike.%${filters.searchQuery}%,description.ilike.%${filters.searchQuery}%`);
      }

      const { data, error } = await query;

      if (error) {
        return createServiceResponse<Resource[]>([], error.message, true);
      }

      const resources: Resource[] = (data || []).map((r: any) => ({
        id: r.id,
        courseId: r.course_id,
        courseTitle: r.courses?.title || 'Course Resource',
        title: r.title,
        description: r.description || '',
        type: (r.file_type as Resource['type']) || 'PDF',
        fileSize: r.file_size || '2.0 MB',
        downloadUrl: r.file_url || '#',
        provider: (r.provider as Resource['provider']) || 'NPTEL',
        uploadedAt: r.created_at,
      }));

      return createServiceResponse(resources, null, true);
    } catch (err: any) {
      return createServiceResponse<Resource[]>([], err.message || 'Error fetching resources from database', true);
    }
  },
};
