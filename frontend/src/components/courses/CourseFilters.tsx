import React from 'react';
import { CourseFilters as FiltersType, CourseProvider } from '../../types';
import { Filter } from 'lucide-react';

interface CourseFiltersProps {
  filters: FiltersType;
  onChange: React.Dispatch<React.SetStateAction<FiltersType>>;
}

export const CourseFilters: React.FC<CourseFiltersProps> = ({ filters, onChange }) => {
  const providers: (CourseProvider | 'All')[] = ['All', 'NPTEL', 'SWAYAM'];
  const categories = ['All', 'Machine Learning', 'Software Engineering', 'Computer Science'];
  const levels = ['All', 'Beginner', 'Intermediate', 'Advanced'];

  return (
    <div className="flex flex-wrap items-center gap-3 bg-white p-3 rounded-2xl border border-slate-200 shadow-soft-sm">
      <div className="flex items-center gap-1.5 px-2 text-xs font-semibold text-slate-500">
        <Filter className="w-3.5 h-3.5" />
        <span>Filters:</span>
      </div>

      {/* Provider Pill Select */}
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

      {/* Category Filter Dropdown */}
      <select
        value={filters.category}
        onChange={(e) => onChange((prev) => ({ ...prev, category: e.target.value as any }))}
        className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-700 focus:outline-none focus:border-brand-500"
      >
        {categories.map((c) => (
          <option key={c} value={c}>
            Category: {c}
          </option>
        ))}
      </select>

      {/* Level Filter Dropdown */}
      <select
        value={filters.level}
        onChange={(e) => onChange((prev) => ({ ...prev, level: e.target.value as any }))}
        className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-700 focus:outline-none focus:border-brand-500"
      >
        {levels.map((l) => (
          <option key={l} value={l}>
            Level: {l}
          </option>
        ))}
      </select>
    </div>
  );
};
