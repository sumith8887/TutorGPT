import React from 'react';
import { StatsCard } from '../../components/dashboard/StatsCard';
import { Users, BookOpen, UploadCloud, TrendingUp, ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';

export const Dashboard: React.FC = () => {
  return (
    <div className="space-y-8 animate-fade-in">
      <div className="space-y-1">
        <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">Admin & Instructor Dashboard</h1>
        <p className="text-xs text-slate-500">Manage NPTEL/SWAYAM course imports, student enrollments, and quiz analytics.</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatsCard title="Total Active Students" value="1,480" subtitle="Enrolled across courses" icon={Users} colorTheme="blue" trend="+12% this month" />
        <StatsCard title="Imported Courses" value="24" subtitle="NPTEL & SWAYAM" icon={BookOpen} colorTheme="purple" />
        <StatsCard title="RAG Vectors Indexed" value="142,500" subtitle="Document chunks" icon={UploadCloud} colorTheme="amber" />
        <StatsCard title="Avg Completion Rate" value="74%" subtitle="Module finish rate" icon={TrendingUp} colorTheme="emerald" />
      </div>

      {/* Quick Action Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-soft-sm space-y-3">
          <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center font-bold">
            <UploadCloud className="w-5 h-5" />
          </div>
          <h3 className="text-base font-bold text-slate-900">Import NPTEL / SWAYAM Course</h3>
          <p className="text-xs text-slate-500">Paste course URL to auto-extract modules, transcripts, and vector chunks.</p>
          <Link
            to="/admin/courses/import"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-800 hover:underline pt-2"
          >
            <span>Launch Importer</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-soft-sm space-y-3">
          <div className="w-10 h-10 rounded-xl bg-brand-50 text-brand-700 flex items-center justify-center font-bold">
            <BookOpen className="w-5 h-5" />
          </div>
          <h3 className="text-base font-bold text-slate-900">Create New Course</h3>
          <p className="text-xs text-slate-500">Manually build custom modules, quizzes, and coding exercises.</p>
          <Link
            to="/admin/courses/create"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-brand-600 hover:underline pt-2"
          >
            <span>Create Course</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-soft-sm space-y-3">
          <div className="w-10 h-10 rounded-xl bg-violet-50 text-violet-700 flex items-center justify-center font-bold">
            <Users className="w-5 h-5" />
          </div>
          <h3 className="text-base font-bold text-slate-900">Student Progress Directory</h3>
          <p className="text-xs text-slate-500">Monitor weak topics and quiz accuracy across student cohorts.</p>
          <Link
            to="/admin/students"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-violet-700 hover:underline pt-2"
          >
            <span>View Directory</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>
    </div>
  );
};
