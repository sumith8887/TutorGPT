import React, { useEffect, useState } from 'react';
import { Resource, ResourceFilters as ResourceFiltersType } from '../../types';
import { resourceService } from '../../services/resourceService';
import { useTutorContext } from '../../hooks/useTutorContext';
import { ResourceCard } from '../../components/resources/ResourceCard';
import { ResourceFilters } from '../../components/resources/ResourceFilters';
import { ResourceViewer } from '../../components/resources/ResourceViewer';
import { Loader } from '../../components/common/Loader';
import { EmptyState } from '../../components/common/EmptyState';

const defaultFilters: ResourceFiltersType = {
  searchQuery: '',
  courseId: 'All',
  provider: 'All',
  type: 'All',
};

export const Resources: React.FC = () => {
  const [resources, setResources] = useState<Resource[]>([]);
  const [filters, setFilters] = useState<ResourceFiltersType>(defaultFilters);
  const [selectedResource, setSelectedResource] = useState<Resource | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const { setContext } = useTutorContext();

  useEffect(() => {
    async function loadResources() {
      setIsLoading(true);
      const res = await resourceService.getResources(filters);
      if (res.data) {
        setResources(res.data);
      }
      setIsLoading(false);
    }
    loadResources();
  }, [filters]);

  useEffect(() => {
    setContext({
      contentType: 'general',
      courseTitle: 'Resource Library',
    });
  }, [setContext]);

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="space-y-1">
        <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">Course Resources</h1>
        <p className="text-xs text-slate-500">
          Download PDF notes, lecture slides, cheat sheets, and supplementary textbook chapters.
        </p>
      </div>

      <ResourceFilters filters={filters} onChange={setFilters} />

      {isLoading ? (
        <Loader label="Loading course documents..." />
      ) : resources.length === 0 ? (
        <EmptyState title="No resources found" description="Try clearing your search query or format filter." />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {resources.map((res) => (
            <ResourceCard key={res.id} resource={res} onPreview={setSelectedResource} />
          ))}
        </div>
      )}

      <ResourceViewer
        resource={selectedResource}
        isOpen={Boolean(selectedResource)}
        onClose={() => setSelectedResource(null)}
      />
    </div>
  );
};
