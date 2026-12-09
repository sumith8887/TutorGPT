import React from 'react';
import { useCourses } from '../../hooks/useCourses';
import { Link } from 'react-router-dom';
import { Plus, Edit3, Trash2 } from 'lucide-react';
import { Button } from '../../components/common/Button';

export const Courses: React.FC = () => {
  const { courses } = useCourses();

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div className="space-y-1">
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">Course Management</h1>
          <p className="text-xs text-slate-500">Manage NPTEL and SWAYAM courses in Supabase database.</p>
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

      <div className="bg-white rounded-2xl border border-slate-200 shadow-soft-sm overflow-hidden">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase font-bold tracking-wider">
            <tr>
              <th className="p-4">Course Title</th>
              <th className="p-4">Provider</th>
              <th className="p-4">Instructor</th>
              <th className="p-4">Duration</th>
              <th className="p-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {courses.map((c) => (
              <tr key={c.id} className="hover:bg-slate-50 transition-colors">
                <td className="p-4 font-bold text-slate-900">{c.title}</td>
                <td className="p-4">
                  <span className="px-2 py-0.5 rounded font-bold text-[10px] bg-slate-100 text-slate-700">
                    {c.provider}
                  </span>
                </td>
                <td className="p-4 text-slate-600">{c.instructor}</td>
                <td className="p-4 text-slate-600">{c.durationWeeks} Weeks</td>
                <td className="p-4 text-right flex items-center justify-end gap-2">
                  <Link to={`/admin/courses/${c.id}/edit`} className="p-1.5 text-slate-400 hover:text-brand-600">
                    <Edit3 className="w-4 h-4" />
                  </Link>
                  <button className="p-1.5 text-slate-400 hover:text-red-600">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
