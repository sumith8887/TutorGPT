import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  BookOpen,
  TrendingUp,
  FileText,
  CheckSquare,
  Sparkles,
  Settings,
  BrainCircuit,
  GraduationCap,
} from 'lucide-react';
import { useProgress } from '../../hooks/useProgress';

const studentNavItems = [
  { label: 'Dashboard', path: '/dashboard', icon: LayoutDashboard },
  { label: 'Courses', path: '/courses', icon: BookOpen },
  { label: 'Progress & Analytics', path: '/progress', icon: TrendingUp },
  { label: 'Assignments', path: '/assignments', icon: CheckSquare },
  { label: 'Resources', path: '/resources', icon: FileText },
  { label: 'AI Tutor', path: '/tutor', icon: Sparkles, badge: 'RAG' },
  { label: 'Settings', path: '/settings', icon: Settings },
];

export const Sidebar: React.FC = () => {
  const { stats } = useProgress();
  const overallProgress = stats?.overallProgressPercentage ?? 0;

  return (
    <aside className="w-64 bg-slate-900 text-slate-300 flex flex-col shrink-0 h-screen sticky top-0 shadow-soft-xl z-20">
      {/* Brand Header */}
      <div className="h-16 px-6 flex items-center justify-between border-b border-slate-800">
        <NavLink to="/dashboard" className="flex items-center gap-3 group">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-brand-600 to-violet-600 flex items-center justify-center text-white shadow-soft-md group-hover:scale-105 transition-transform">
            <BrainCircuit className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-base font-bold text-white tracking-tight leading-none">
              Tutor<span className="text-brand-400">GPT</span>
            </h1>
            <p className="text-[10px] text-slate-400 font-medium">AI-Powered RAG LMS</p>
          </div>
        </NavLink>
      </div>

      {/* Main Navigation Links */}
      <div className="flex-1 px-4 py-6 overflow-y-auto space-y-1">
        <p className="px-3 text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-2">
          Student Portal
        </p>
        {studentNavItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.path}
              to={item.path}
              className={({ isActive }) =>
                `flex items-center justify-between px-3 py-2.5 rounded-xl font-medium text-xs transition-all ${
                  isActive
                    ? 'bg-brand-600 text-white shadow-soft-sm font-semibold'
                    : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/60'
                }`
              }
            >
              <div className="flex items-center gap-3">
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </div>
              {item.badge && (
                <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-violet-500/20 text-violet-300 border border-violet-500/30">
                  {item.badge}
                </span>
              )}
            </NavLink>
          );
        })}
      </div>

      {/* Bottom Educational Banner */}
      <div className="p-4 m-4 bg-slate-800/80 rounded-xl border border-slate-700/60">
        <div className="flex items-center gap-2 mb-2">
          <GraduationCap className="w-4 h-4 text-brand-400" />
          <span className="text-xs font-semibold text-white">NPTEL &amp; SWAYAM</span>
        </div>
        <p className="text-[11px] text-slate-400 leading-relaxed mb-3">
          Access verified lecture notes, quizzes, and AI RAG tutoring for all modules.
        </p>
        <div className="w-full bg-slate-700 h-1.5 rounded-full overflow-hidden">
          <div className="bg-brand-500 h-full transition-all duration-500" style={{ width: `${overallProgress}%` }} />
        </div>
        <div className="flex justify-between items-center mt-1.5 text-[10px] text-slate-400">
          <span>Overall Progress</span>
          <span className="font-semibold text-slate-200">{overallProgress}%</span>
        </div>
      </div>
    </aside>
  );
};
