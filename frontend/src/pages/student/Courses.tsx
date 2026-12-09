import React, { useEffect } from 'react';
import { useCourses } from '../../hooks/useCourses';
import { useTutorContext } from '../../hooks/useTutorContext';
import { CourseSearch } from '../../components/courses/CourseSearch';
import { CourseFilters } from '../../components/courses/CourseFilters';
import { CourseCard } from '../../components/courses/CourseCard';
import { Loader } from '../../components/common/Loader';
import { EmptyState } from '../../components/common/EmptyState';

export const Courses: React.FC = () => {
  const { courses, isLoading, filters, setFilters } = useCourses();
  const { setContext } = useTutorContext();

  useEffect(() => {
    setContext({
      contentType: 'general',
      courseTitle: 'Course Catalog Browsing',
    });
  }, [setContext]);

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="space-y-1">
        <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">Explore Courses</h1>
        <p className="text-xs text-slate-500">
          Browse verified NPTEL and SWAYAM courses with integrated video lectures, quizzes, and RAG tutor assistance.
        </p>
      </div>

      {/* Search & Filters */}
      <div className="space-y-3">
        <CourseSearch
          value={filters.searchQuery}
          onChange={(val) => setFilters((prev) => ({ ...prev, searchQuery: val }))}
        />
        <CourseFilters filters={filters} onChange={setFilters} />
      </div>

      {/* Course Grid */}
      {isLoading ? (
        <Loader label="Loading NPTEL & SWAYAM Courses..." />
      ) : courses.length === 0 ? (
        <EmptyState
          title="No courses match your filter"
          description="Try broadening your search term or switching provider filters."
          onAction={() =>
            setFilters({ searchQuery: '', provider: 'All', category: 'All', level: 'All' })
          }
          actionLabel="Reset Filters"
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {courses.map((course) => (
            <CourseCard key={course.id} course={course} />
          ))}
        </div>
      )}
    </div>
  );
};
