import React, { useEffect, useState, useCallback } from 'react';
import { courseService } from '../../services/courseService';
import { Course } from '../../types';
import { Link } from 'react-router-dom';
import { Plus, Edit3, Trash2, Eye, EyeOff, AlertCircle } from 'lucide-react';
import { Button } from '../../components/common/Button';
import { Loader } from '../../components/common/Loader';

export const Courses: React.FC = () => {
  const [courses, setCourses] = useState<Course[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadCourses = useCallback(async () => {
    setIsLoading(true);
    const res = await courseService.getCourses(undefined, true);
    if (res.data) setCourses(res.data);
    if (res.error) setError(res.error);
    setIsLoading(false);
  }, []);

  useEffect(() => {
    loadCourses();
  }, [loadCourses]);

  const handleTogglePublish = async (course: Course) => {
    setError(null);
    const nextPublished = !(course.isPublished !== false);
    const res = await courseService.toggleCoursePublish(course.id, nextPublished);
    if (res.data) {
      await loadCourses();
    } else {
      setError(res.error || 'Failed to update publish status.');
    }
  };

  const handleDeleteCourse = async (course: Course) => {
    if (!window.confirm(`Delete "${course.title}" and all its modules, lessons, and enrollments? This cannot be undone.`)) {
      return;
    }
    setError(null);
    const res = await courseService.deleteCourse(course.id);
    if (res.data) {
      await loadCourses();
    } else {
      setError(res.error || 'Failed to delete course.');
    }
  };

  if (isLoading) return <Loader label="Loading course management table..." />;

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">Course Management</h1>
          <p className="text-xs text-slate-500">Create, publish, edit, and manage NPTEL and SWAYAM courses.</p>
        </div>
        <div className="flex gap-3">
          <Link to="/admin/courses/import">
            <Button variant="outline" size="sm">Import Course</Button>
          </Link>
          <Link to="/admin/courses/create">
            <Button variant="primary" size="sm" icon={Plus}>Create Course</Button>
          </Link>
        </div>
      </div>

      {error && (
        <div className="p-3 bg-red-50 border border-red-200 rounded-xl flex items-center gap-2 text-xs text-red-700">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="bg-white rounded-2xl border border-slate-200 shadow-soft-sm overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase font-bold tracking-wider">
            <tr>
              <th className="p-4">Course Title</th>
              <th className="p-4">Provider</th>
              <th className="p-4">Instructor</th>
              <th className="p-4">Status</th>
              <th className="p-4">Duration</th>
              <th className="p-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {courses.map((c) => {
              const published = c.isPublished !== false;
              return (
                <tr key={c.id} className="hover:bg-slate-50 transition-colors">
                  <td className="p-4 font-bold text-slate-900">{c.title}</td>
                  <td className="p-4">
                    <span className="px-2 py-0.5 rounded font-bold text-[10px] bg-slate-100 text-slate-700">
                      {c.provider}
                    </span>
                  </td>
                  <td className="p-4 text-slate-600">{c.instructor}</td>
                  <td className="p-4">
                    <span
                      className={`px-2 py-0.5 rounded font-bold text-[10px] ${
                        published ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-700'
                      }`}
                    >
                      {published ? 'Published' : 'Draft'}
                    </span>
                  </td>
                  <td className="p-4 text-slate-600">{c.durationWeeks} Weeks</td>
                  <td className="p-4 text-right flex items-center justify-end gap-2">
                    <button
                      onClick={() => handleTogglePublish(c)}
                      className="p-1.5 text-slate-400 hover:text-amber-600"
                      title={published ? 'Unpublish course' : 'Publish course'}
                    >
                      {published ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                    <Link
                      to={`/admin/courses/${c.id}/edit`}
                      className="p-1.5 text-slate-400 hover:text-brand-600"
                      title="Edit course"
                    >
                      <Edit3 className="w-4 h-4" />
                    </Link>
                    <button
                      onClick={() => handleDeleteCourse(c)}
                      className="p-1.5 text-slate-400 hover:text-red-600"
                      title="Delete course"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};
