import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  X,
  BrainCircuit,
  LayoutDashboard,
  BookOpen,
  TrendingUp,
  CheckSquare,
  FileText,
  Sparkles,
  Settings,
  BookPlus,
  UploadCloud,
  Users,
  BarChart3,
} from 'lucide-react';

interface MobileNavProps {
  isOpen: boolean;
  onClose: () => void;
  isAdmin?: boolean;
}

const studentNavItems = [
  { label: 'Dashboard', path: '/dashboard', icon: LayoutDashboard },
  { label: 'Courses', path: '/courses', icon: BookOpen },
  { label: 'Progress & Analytics', path: '/progress', icon: TrendingUp },
  { label: 'Assignments', path: '/assignments', icon: CheckSquare },
  { label: 'Resources', path: '/resources', icon: FileText },
  { label: 'AI Tutor', path: '/tutor', icon: Sparkles },
  { label: 'Settings', path: '/settings', icon: Settings },
];

const adminNavItems = [
  { label: 'Admin Dashboard', path: '/admin', icon: LayoutDashboard },
  { label: 'Manage Courses', path: '/admin/courses', icon: BookPlus },
  { label: 'Import NPTEL/SWAYAM', path: '/admin/courses/import', icon: UploadCloud },
  { label: 'Student Directory', path: '/admin/students', icon: Users },
  { label: 'LMS Analytics', path: '/admin/analytics', icon: BarChart3 },
];

export const MobileNav: React.FC<MobileNavProps> = ({ isOpen, onClose, isAdmin = false }) => {
  if (!isOpen) return null;

  const items = isAdmin ? adminNavItems : studentNavItems;

  return (
    <div className="fixed inset-0 z-50 lg:hidden flex">
      {/* Backdrop */}
      <div onClick={onClose} className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm" />

      {/* Off-canvas panel */}
      <div className="relative flex flex-col w-4/5 max-w-sm bg-slate-900 text-white p-6 shadow-soft-xl z-10">
        <div className="flex items-center justify-between pb-6 border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-brand-600 flex items-center justify-center">
              <BrainCircuit className="w-5 h-5 text-white" />
            </div>
            <span className="text-base font-bold">{isAdmin ? 'TutorGPT Admin' : 'TutorGPT'}</span>
          </div>
          <button onClick={onClose} className="p-1 text-slate-400 hover:text-white" aria-label="Close navigation">
            <X className="w-6 h-6" />
          </button>
        </div>

        <nav className="flex-1 py-6 space-y-1.5 overflow-y-auto">
          {items.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.path}
                to={item.path}
                end={item.path === '/admin'}
                onClick={onClose}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-4 py-3 rounded-xl font-medium text-sm transition-colors ${
                    isActive ? 'bg-brand-600 text-white font-semibold' : 'text-slate-400 hover:text-white hover:bg-slate-800'
                  }`
                }
              >
                <Icon className="w-5 h-5" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>
      </div>
    </div>
  );
};
