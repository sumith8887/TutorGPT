import React from 'react';
import { AlertTriangle } from 'lucide-react';

export const Students: React.FC = () => {
  const students = [
    { id: '1', name: 'Alex Johnson', email: 'alex@tutorgpt.edu', coursesCount: 3, streak: 12, weakTopic: 'Probability' },
    { id: '2', name: 'Priya Sharma', email: 'priya@student.edu', coursesCount: 2, streak: 8, weakTopic: 'Normalization' },
    { id: '3', name: 'Rahul Verma', email: 'rahul@student.edu', coursesCount: 4, streak: 15, weakTopic: 'Graph BFS' },
  ];

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="space-y-1">
        <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">Student Directory & Cohort Weak Topics</h1>
        <p className="text-xs text-slate-500">Monitor student engagement, learning streaks, and automated weak topic tags.</p>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-soft-sm overflow-hidden">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase font-bold">
            <tr>
              <th className="p-4">Student Name</th>
              <th className="p-4">Email</th>
              <th className="p-4">Enrolled Courses</th>
              <th className="p-4">Streak</th>
              <th className="p-4">Identified Weak Topic</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {students.map((s) => (
              <tr key={s.id} className="hover:bg-slate-50">
                <td className="p-4 font-bold text-slate-900">{s.name}</td>
                <td className="p-4 text-slate-600">{s.email}</td>
                <td className="p-4 text-slate-600">{s.coursesCount} Courses</td>
                <td className="p-4 font-bold text-amber-600">{s.streak} Days</td>
                <td className="p-4">
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded text-[10px] font-bold bg-red-100 text-red-800">
                    <AlertTriangle className="w-3 h-3" />
                    {s.weakTopic}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
