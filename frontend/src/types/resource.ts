import { CourseProvider } from './course';

export type ResourceType = 'PDF' | 'Notes' | 'Slides' | 'CheatSheet' | 'External';

export interface Resource {
  id: string;
  courseId: string;
  courseTitle: string;
  provider: CourseProvider;
  title: string;
  description: string;
  type: ResourceType;
  fileSize?: string;
  downloadUrl: string;
  uploadedAt: string;
}

export interface ResourceFilters {
  searchQuery: string;
  courseId: string | 'All';
  provider: CourseProvider | 'All';
  type: ResourceType | 'All';
}
