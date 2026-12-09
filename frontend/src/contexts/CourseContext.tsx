import React, { createContext, useContext, useState, useEffect } from 'react';
import { Course, CourseFilters } from '../types';
import { courseService } from '../services/courseService';

interface CourseContextType {
  courses: Course[];
  isLoading: boolean;
  filters: CourseFilters;
  setFilters: React.Dispatch<React.SetStateAction<CourseFilters>>;
  fetchCourses: () => Promise<void>;
  getCourse: (id: string) => Course | undefined;
}

const defaultFilters: CourseFilters = {
  searchQuery: '',
  provider: 'All',
  category: 'All',
  level: 'All',
};

const CourseContext = createContext<CourseContextType | undefined>(undefined);

export const CourseProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [courses, setCourses] = useState<Course[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [filters, setFilters] = useState<CourseFilters>(defaultFilters);

  const fetchCourses = async () => {
    setIsLoading(true);
    const res = await courseService.getCourses(filters);
    if (res.data) {
      setCourses(res.data);
    }
    setIsLoading(false);
  };

  useEffect(() => {
    fetchCourses();
  }, [filters]);

  const getCourse = (id: string) => {
    return courses.find((c) => c.id === id || c.slug === id);
  };

  return (
    <CourseContext.Provider
      value={{
        courses,
        isLoading,
        filters,
        setFilters,
        fetchCourses,
        getCourse,
      }}
    >
      {children}
    </CourseContext.Provider>
  );
};

export const useCourses = (): CourseContextType => {
  const context = useContext(CourseContext);
  if (!context) {
    throw new Error('useCourses must be used within a CourseProvider');
  }
  return context;
};
