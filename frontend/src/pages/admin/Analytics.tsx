import React, { useEffect, useState } from 'react';
import { StatsCard } from '../../components/dashboard/StatsCard';
import { adminService, AdminDashboardMetrics, AdminWeakTopicStat } from '../../services/adminService';
import { TrendingUp, HelpCircle, Bot, AlertCircle } from 'lucide-react';
import { Loader } from '../../components/common/Loader';

export const Analytics: React.FC = () => {
  const [metrics, setMetrics] = useState<AdminDashboardMetrics | null>(null);
  const [weakStats, setWeakStats] = useState<AdminWeakTopicStat[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function load() {
      setIsLoading(true);
      const [mRes, wRes] = await Promise.all([
        adminService.getDashboardMetrics(),
        adminService.getCohortWeakTopics(),
      ]);
      if (mRes.data) setMetrics(mRes.data);
      if (wRes.data) setWeakStats(wRes.data);
      if (mRes.error || wRes.error) setError(mRes.error || wRes.error);
      setIsLoading(false);
    }
    load();
  }, []);

  if (isLoading) return <Loader label="Loading LMS analytics..." />;

  const totalStudents = Math.max(1, metrics?.totalStudents || 1);

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="space-y-1">
        <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">System &amp; AI RAG Analytics</h1>
        <p className="text-xs text-slate-500">Live platform activity, quiz submissions, and cohort weak-topic distribution.</p>
      </div>

      {error && (
        <div className="p-3 bg-red-50 border border-red-200 rounded-xl flex items-center gap-2 text-xs text-red-700">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatsCard
          title="TutorGPT Responses Sent"
          value={metrics?.totalTutorMessages ?? 0}
          subtitle="Persisted tutor replies"
          icon={Bot}
          colorTheme="purple"
        />
        <StatsCard
          title="Quiz Attempts Submitted"
          value={metrics?.totalQuizAttempts ?? 0}
          subtitle="Automated grading"
          icon={HelpCircle}
          colorTheme="blue"
        />
        <StatsCard
          title="Indexed RAG Chunks"
          value={metrics?.totalChunks ?? 0}
          subtitle="pgvector document chunks"
          icon={TrendingUp}
          colorTheme="emerald"
        />
      </div>

      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-soft-sm space-y-4">
        <h3 className="text-sm font-bold text-slate-900">Cohort Weak Topic Distribution</h3>
        {weakStats.length === 0 ? (
          <p className="text-xs text-slate-400">No weak topic flags recorded across students yet.</p>
        ) : (
          <div className="space-y-3 text-xs text-slate-600">
            {weakStats.map((wt) => {
              const pct = Math.min(100, Math.round((wt.studentCount / totalStudents) * 100));
              return (
                <div key={wt.topic} className="space-y-1">
                  <div className="flex justify-between items-center">
                    <span className="font-semibold text-slate-800">{wt.topic}</span>
                    <span className="font-bold text-slate-900">
                      {wt.studentCount} student(s) • Avg {wt.avgAccuracy}%
                    </span>
                  </div>
                  <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                    <div className="bg-red-500 h-full transition-all" style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
