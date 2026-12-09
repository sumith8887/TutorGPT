import React from 'react';
import { Course } from '../../types';
import { Link } from 'react-router-dom';
import { Award, Star, Clock, ArrowRight } from 'lucide-react';

interface CourseCardProps {
  course: Course;
  progressPercentage?: number;
  compact?: boolean;
}

export const CourseCard: React.FC<CourseCardProps> = ({
  course,
  progressPercentage = 68,
  compact = false,
}) => {
  return (
    <div className="bg-white rounded-2xl border border-slate-200/80 shadow-soft-sm hover:shadow-soft-md transition-all duration-200 overflow-hidden flex flex-col group">
      {/* Course Thumbnail & Provider Badge */}
      <div className="relative h-40 w-full overflow-hidden bg-slate-100">
        <img
          src={course.thumbnailUrl}
          alt={course.title}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
        />
        <div className="absolute top-3 left-3 flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[10px] font-bold bg-slate-900/80 text-white backdrop-blur-md border border-white/20">
          <Award className="w-3.5 h-3.5 text-amber-400" />
          <span>{course.provider}</span>
        </div>
        <div className="absolute bottom-3 right-3 px-2 py-0.5 rounded text-[10px] font-semibold bg-white/90 text-slate-800 backdrop-blur-sm">
          {course.level}
        </div>
      </div>

      {/* Content */}
      <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span className="font-semibold text-brand-600">{course.institution}</span>
            <div className="flex items-center gap-1 text-amber-500 font-bold">
              <Star className="w-3.5 h-3.5 fill-amber-400" />
              <span>{course.rating}</span>
            </div>
          </div>

          <h3 className="text-base font-bold text-slate-900 group-hover:text-brand-600 transition-colors line-clamp-1">
            {course.title}
          </h3>

          <p className="text-xs text-slate-500 line-clamp-2 leading-relaxed">
            {course.description}
          </p>
        </div>

        {/* Progress Bar (if enrolled) */}
        <div className="space-y-1.5 pt-2 border-t border-slate-100">
          <div className="flex items-center justify-between text-xs">
            <span className="text-slate-500 font-medium">Course Progress</span>
            <span className="font-bold text-slate-800">{progressPercentage}%</span>
          </div>
          <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
            <div
              className="bg-brand-600 h-full rounded-full transition-all duration-500"
              style={{ width: `${progressPercentage}%` }}
            />
          </div>
        </div>

        {/* Card Footer Action */}
        <div className="flex items-center justify-between pt-1">
          <span className="text-xs text-slate-400 flex items-center gap-1">
            <Clock className="w-3.5 h-3.5" />
            {course.durationWeeks} Weeks
          </span>
          <Link
            to={`/courses/${course.id}`}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-brand-600 hover:text-brand-700 group-hover:translate-x-0.5 transition-transform"
          >
            <span>{compact ? 'Continue' : 'View Course'}</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>
    </div>
  );
};
