import React from 'react';
import { Course } from '../../types';
import { User, Building, Clock, Star, ExternalLink, CheckCircle2, BookPlus } from 'lucide-react';
import { Button } from '../common/Button';

interface CourseHeaderProps {
  course: Course;
  isEnrolled?: boolean;
  isEnrolling?: boolean;
  onEnroll?: () => void;
}

export const CourseHeader: React.FC<CourseHeaderProps> = ({
  course,
  isEnrolled = false,
  isEnrolling = false,
  onEnroll,
}) => {
  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-soft-sm space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-6">
        <div className="space-y-3 max-w-3xl">
          <div className="flex flex-wrap items-center gap-2">
            <span className="px-3 py-1 rounded-full text-xs font-bold bg-brand-50 text-brand-700 border border-brand-200">
              {course.provider} Verified Course
            </span>
            <span className="px-3 py-1 rounded-full text-xs font-semibold bg-slate-100 text-slate-700">
              {course.level}
            </span>
            <span className="px-3 py-1 rounded-full text-xs font-semibold bg-violet-50 text-violet-700">
              {course.category}
            </span>
          </div>

          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            {course.title}
          </h1>

          <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">{course.description}</p>

          <div className="flex flex-wrap items-center gap-6 pt-2 text-xs text-slate-600">
            <div className="flex items-center gap-1.5 font-semibold text-slate-800">
              <User className="w-4 h-4 text-brand-600" />
              <span>Instructor: {course.instructor}</span>
            </div>
            <div className="flex items-center gap-1.5 text-slate-600">
              <Building className="w-4 h-4 text-slate-400" />
              <span>{course.institution}</span>
            </div>
            <div className="flex items-center gap-1.5 text-slate-600">
              <Clock className="w-4 h-4 text-slate-400" />
              <span>{course.durationWeeks} Weeks ({course.totalLessons} Lessons)</span>
            </div>
            <div className="flex items-center gap-1 text-amber-500 font-bold">
              <Star className="w-4 h-4 fill-amber-400" />
              <span>{course.rating}</span>
            </div>
          </div>
        </div>

        {/* Enroll & Source Action */}
        <div className="shrink-0 flex flex-col gap-3">
          {onEnroll && (
            isEnrolled ? (
              <span className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-bold">
                <CheckCircle2 className="w-4 h-4" />
                <span>Enrolled</span>
              </span>
            ) : (
              <Button variant="primary" size="sm" icon={BookPlus} isLoading={isEnrolling} onClick={onEnroll}>
                Enroll in Course
              </Button>
            )
          )}
          <a
            href={course.sourceUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold transition-colors"
          >
            <span>View Source on {course.provider}</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>
      </div>
    </div>
  );
};
