import { Resource, ResourceFilters } from '../types';
import { mockResources } from '../data/mockResources';
import { createServiceResponse, ServiceResponse } from './api';
import { supabase, isMockMode } from '../lib/supabase';

export const resourceService = {
  async getResources(filters?: Partial<ResourceFilters>): Promise<ServiceResponse<Resource[]>> {
    if (isMockMode) {
      await new Promise((res) => setTimeout(res, 150));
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
        `);

      if (filters?.provider && filters.provider !== 'All') {
        query = query.eq('provider', filters.provider);
      }
      if (filters?.searchQuery) {
        query = query.ilike('title', `%${filters.searchQuery}%`);
      }

      const { data, error } = await query;

      if (error) {
        return createServiceResponse<Resource[]>([], error.message, true);
      }

      if (!data || data.length === 0) {
        return createServiceResponse<Resource[]>([], null, true);
      }

      const resources: Resource[] = data.map((r: any) => ({
        id: r.id,
        courseId: r.course_id,
        courseTitle: r.courses?.title || 'NPTEL Course',
        title: r.title,
        description: r.description || '',
        type: (r.file_type as any) || 'PDF',
        fileSize: '2.4 MB',
        downloadUrl: r.file_url || 'https://nptel.ac.in',
        provider: (r.provider as any) || 'NPTEL',
        uploadedAt: r.created_at,
      }));

      return createServiceResponse(resources, null, true);
    } catch (err: any) {
      return createServiceResponse<Resource[]>([], err.message || 'Error fetching resources from database', true);
    }
  },
};
