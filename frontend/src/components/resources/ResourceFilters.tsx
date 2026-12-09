import React from 'react';
import { ResourceFilters as ResourceFiltersType, CourseProvider, ResourceType } from '../../types';
import { Search } from 'lucide-react';

interface ResourceFiltersProps {
  filters: ResourceFiltersType;
  onChange: React.Dispatch<React.SetStateAction<ResourceFiltersType>>;
}

export const ResourceFilters: React.FC<ResourceFiltersProps> = ({ filters, onChange }) => {
  const providers: (CourseProvider | 'All')[] = ['All', 'NPTEL', 'SWAYAM'];
  const types: (ResourceType | 'All')[] = ['All', 'PDF', 'Notes', 'Slides', 'CheatSheet'];

  return (
    <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-soft-sm space-y-3">
      <div className="relative">
        <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
        <input
          type="text"
          value={filters.searchQuery}
          onChange={(e) => onChange((prev) => ({ ...prev, searchQuery: e.target.value }))}
          placeholder="Search PDFs, notes, slides, or cheat sheets..."
          className="w-full pl-10 pr-4 py-2 bg-slate-50 rounded-xl border border-slate-200 text-xs font-medium text-slate-800 placeholder-slate-400 focus:outline-none focus:border-brand-500"
        />
      </div>

      <div className="flex flex-wrap items-center gap-3 pt-1">
        <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl">
          {providers.map((p) => (
            <button
              key={p}
              onClick={() => onChange((prev) => ({ ...prev, provider: p }))}
              className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all ${
                filters.provider === p
                  ? 'bg-white text-brand-700 shadow-soft-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {p}
            </button>
          ))}
        </div>

        <select
          value={filters.type}
          onChange={(e) => onChange((prev) => ({ ...prev, type: e.target.value as any }))}
          className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-700 focus:outline-none"
        >
          {types.map((t) => (
            <option key={t} value={t}>
              Format: {t}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
};
