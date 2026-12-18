import React, { useEffect, useState } from 'react';
import { adminService, AdminStudentRow } from '../../services/adminService';
import { AlertTriangle, AlertCircle } from 'lucide-react';
import { Loader } from '../../components/common/Loader';

export const Students: React.FC = () => {
  const [students, setStudents] = useState<AdminStudentRow[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function load() {
      setIsLoading(true);
      const res = await adminService.getStudentRoster();
      if (res.data) setStudents(res.data);
      if (res.error) setError(res.error);
      setIsLoading(false);
    }
    load();
  }, []);

  if (isLoading) return <Loader label="Loading student directory..." />;

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="space-y-1">
        <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">Student Directory &amp; Cohort Weak Topics</h1>
        <p className="text-xs text-slate-500">Monitor student enrollments, learning streaks, and automated weak topic flags.</p>
      </div>

      {error && (
        <div className="p-3 bg-red-50 border border-red-200 rounded-xl flex items-center gap-2 text-xs text-red-700">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="bg-white rounded-2xl border border-slate-200 shadow-soft-sm overflow-x-auto">
        {students.length === 0 ? (
          <p className="p-8 text-center text-xs text-slate-400">No student profiles found in the database yet.</p>
        ) : (
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase font-bold">
              <tr>
                <th className="p-4">Student Name</th>
                <th className="p-4">Email</th>
                <th className="p-4">Enrolled Courses</th>
                <th className="p-4">Streak</th>
                <th className="p-4">Identified Weak Topics</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {students.map((s) => (
                <tr key={s.id} className="hover:bg-slate-50">
                  <td className="p-4 font-bold text-slate-900">{s.name}</td>
                  <td className="p-4 text-slate-600">{s.email}</td>
                  <td className="p-4 text-slate-600">{s.enrolledCoursesCount} Courses</td>
                  <td className="p-4 font-bold text-amber-600">{s.streakDays} Days</td>
                  <td className="p-4">
                    {s.weakTopics.length === 0 ? (
                      <span className="text-[11px] text-emerald-700 font-semibold">On Track</span>
                    ) : (
                      <div className="flex flex-wrap gap-1">
                        {s.weakTopics.map((wt) => (
                          <span
                            key={wt}
                            className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded text-[10px] font-bold bg-red-100 text-red-800"
                          >
                            <AlertTriangle className="w-3 h-3" />
                            {wt}
                          </span>
                        ))}
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
};
