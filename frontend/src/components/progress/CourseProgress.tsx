import React from 'react';
import { CourseProgress as CourseProgressType } from '../../types';

interface CourseProgressProps {
  courses: CourseProgressType[];
}

export const CourseProgress: React.FC<CourseProgressProps> = ({ courses }) => {
  return (
    <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-soft-sm space-y-4">
      <h3 className="text-base font-bold text-slate-900 tracking-tight">Course Breakdown</h3>
      {courses.length === 0 ? (
        <p className="text-xs text-slate-400 py-8 text-center">Enroll in a course to track module and lesson progress.</p>
      ) : (
        <div className="space-y-4">
          {courses.map((course) => (
            <div key={course.courseId} className="space-y-2 p-3 rounded-xl border border-slate-100 bg-slate-50/50">
              <div className="flex items-center justify-between text-xs font-semibold">
                <span className="text-slate-800 truncate">{course.courseTitle}</span>
                <span className="text-brand-600 font-bold">{course.progressPercentage}%</span>
              </div>
              <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden">
                <div
                  className="bg-brand-600 h-full rounded-full transition-all duration-300"
                  style={{ width: `${course.progressPercentage}%` }}
                />
              </div>
              <div className="flex justify-between items-center text-[10px] text-slate-400 font-medium">
                <span>Provider: {course.provider}</span>
                <span>{course.completedLessons} / {course.totalLessons} Lessons Completed</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
