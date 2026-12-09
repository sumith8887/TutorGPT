import React from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight, Home } from 'lucide-react';

interface CourseNavigationProps {
  courseTitle: string;
  courseId: string;
  lessonTitle?: string;
}

export const CourseNavigation: React.FC<CourseNavigationProps> = ({
  courseTitle,
  courseId,
  lessonTitle,
}) => {
  return (
    <nav className="flex items-center gap-2 text-xs font-medium text-slate-500 overflow-x-auto py-1">
      <Link to="/courses" className="hover:text-brand-600 flex items-center gap-1">
        <Home className="w-3.5 h-3.5" />
        <span>Courses</span>
      </Link>
      <ChevronRight className="w-3.5 h-3.5 text-slate-300" />
      <Link to={`/courses/${courseId}`} className="hover:text-brand-600 font-semibold text-slate-700 truncate max-w-xs">
        {courseTitle}
      </Link>
      {lessonTitle && (
        <>
          <ChevronRight className="w-3.5 h-3.5 text-slate-300" />
          <span className="text-slate-900 font-bold truncate max-w-xs">{lessonTitle}</span>
        </>
      )}
    </nav>
  );
};
