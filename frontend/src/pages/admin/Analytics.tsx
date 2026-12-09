import React from 'react';
import { StatsCard } from '../../components/dashboard/StatsCard';
import { TrendingUp, HelpCircle, Bot } from 'lucide-react';

export const Analytics: React.FC = () => {
  return (
    <div className="space-y-6 animate-fade-in">
      <div className="space-y-1">
        <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">System & AI RAG Analytics</h1>
        <p className="text-xs text-slate-500">Query frequency, vector retrieval latency, and cohort completion trends.</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatsCard title="TutorGPT Queries Solved" value="18,420" subtitle="RAG response hits" icon={Bot} colorTheme="purple" />
        <StatsCard title="Quiz Attempts Submitted" value="4,890" subtitle="Automated grading" icon={HelpCircle} colorTheme="blue" />
        <StatsCard title="Avg Vector Retrieval Latency" value="120ms" subtitle="pgvector index" icon={TrendingUp} colorTheme="emerald" />
      </div>

      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-soft-sm space-y-3">
        <h3 className="text-sm font-bold text-slate-900">Cohort Weak Topic Distribution</h3>
        <div className="space-y-2 text-xs text-slate-600">
          <div className="flex justify-between items-center">
            <span>Probability & Residual Distribution</span>
            <span className="font-bold text-slate-900">38% of students</span>
          </div>
          <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
            <div className="bg-red-500 h-full w-[38%]" />
          </div>

          <div className="flex justify-between items-center pt-2">
            <span>Database Normalization (3NF/BCNF)</span>
            <span className="font-bold text-slate-900">26% of students</span>
          </div>
          <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
            <div className="bg-amber-500 h-full w-[26%]" />
          </div>
        </div>
      </div>
    </div>
  );
};
