import React, { useEffect, useState } from 'react';
import { StatsCard } from '../../components/dashboard/StatsCard';
import { adminService, AdminDashboardMetrics } from '../../services/adminService';
import { Users, BookOpen, UploadCloud, TrendingUp, ArrowRight, AlertCircle } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Loader } from '../../components/common/Loader';

export const Dashboard: React.FC = () => {
  const [metrics, setMetrics] = useState<AdminDashboardMetrics | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function load() {
      setIsLoading(true);
      const res = await adminService.getDashboardMetrics();
      if (res.data) setMetrics(res.data);
      else setError(res.error);
      setIsLoading(false);
    }
    load();
  }, []);

  if (isLoading) return <Loader label="Loading admin dashboard metrics..." />;

  return (
    <div className="space-y-8 animate-fade-in">
      <div className="space-y-1">
        <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">Admin &amp; Instructor Dashboard</h1>
        <p className="text-xs text-slate-500">Manage NPTEL/SWAYAM courses, RAG ingestion, student enrollments, and quiz analytics.</p>
      </div>

      {error && (
        <div className="p-3 bg-red-50 border border-red-200 rounded-xl flex items-center gap-2 text-xs text-red-700">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatsCard
          title="Total Registered Students"
          value={metrics?.totalStudents ?? 0}
          subtitle="Active learner profiles"
          icon={Users}
          colorTheme="blue"
        />
        <StatsCard
          title="Courses in Catalog"
          value={metrics?.totalCourses ?? 0}
          subtitle="NPTEL & SWAYAM"
          icon={BookOpen}
          colorTheme="purple"
        />
        <StatsCard
          title="RAG Vector Chunks"
          value={metrics?.totalChunks ?? 0}
          subtitle="Indexed in pgvector"
          icon={UploadCloud}
          colorTheme="amber"
        />
        <StatsCard
          title="Avg Enrollment Progress"
          value={`${metrics?.avgCompletionRate ?? 0}%`}
          subtitle={`${metrics?.totalQuizAttempts ?? 0} quiz attempts`}
          icon={TrendingUp}
          colorTheme="emerald"
        />
      </div>

      {/* Quick Action Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-soft-sm space-y-3">
          <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center font-bold">
            <UploadCloud className="w-5 h-5" />
          </div>
          <h3 className="text-base font-bold text-slate-900">Import NPTEL / SWAYAM Course</h3>
          <p className="text-xs text-slate-500">Add official NPTEL/SWAYAM course metadata and optionally index transcripts.</p>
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
          <p className="text-xs text-slate-500">Build custom modules, video lessons, resources, and RAG document indices.</p>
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
          <p className="text-xs text-slate-500">Monitor weak topics and enrollment counts across student cohorts.</p>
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
