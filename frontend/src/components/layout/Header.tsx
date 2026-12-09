import React from 'react';
import { useAuth } from '../../hooks/useAuth';
import { useTutorContext } from '../../hooks/useTutorContext';
import { Bell, Sparkles, User, Shield, Menu, LogOut } from 'lucide-react';
import { Link } from 'react-router-dom';

interface HeaderProps {
  onToggleMobileNav: () => void;
}

export const Header: React.FC<HeaderProps> = ({ onToggleMobileNav }) => {
  const { user, logout, switchRole } = useAuth();
  const { openTutor, activeContext } = useTutorContext();

  return (
    <header className="sticky top-0 z-30 h-16 bg-white/90 backdrop-blur-md border-b border-slate-200/80 px-4 lg:px-8 flex items-center justify-between shadow-soft-sm">
      {/* Left: Mobile Nav Toggle & Search/Title */}
      <div className="flex items-center gap-3">
        <button
          onClick={onToggleMobileNav}
          className="lg:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100 focus:outline-none"
        >
          <Menu className="w-5 h-5" />
        </button>
        <div className="hidden sm:flex items-center gap-2">
          <span className="inline-flex items-center px-2.5 py-1 rounded-md text-xs font-semibold bg-brand-50 text-brand-700 border border-brand-200">
            {activeContext.provider || 'NPTEL / SWAYAM LMS'}
          </span>
          <span className="text-xs text-slate-400 font-medium">|</span>
          <span className="text-xs text-slate-600 font-medium truncate max-w-xs">
            {activeContext.courseTitle || 'TutorGPT Platform'}
          </span>
        </div>
      </div>

      {/* Right Actions: AI Tutor Quick Trigger, Role Switcher, Profile */}
      <div className="flex items-center gap-3">
        {/* Quick Tutor Trigger Button */}
        <button
          onClick={openTutor}
          className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-full bg-violet-50 text-violet-700 border border-violet-200 hover:bg-violet-100 text-xs font-semibold transition-all shadow-soft-sm"
        >
          <Sparkles className="w-3.5 h-3.5 text-violet-600" />
          <span>Ask Tutor</span>
        </button>

        {/* Role Switcher for Testing (Student <-> Admin) */}
        {user && (
          <button
            onClick={() => switchRole(user.role === 'student' ? 'admin' : 'student')}
            className={`hidden md:flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium border transition-colors ${
              user.role === 'admin'
                ? 'bg-amber-50 text-amber-800 border-amber-300 hover:bg-amber-100'
                : 'bg-slate-100 text-slate-700 border-slate-200 hover:bg-slate-200'
            }`}
            title="Switch between Student and Admin layout mode"
          >
            <Shield className="w-3.5 h-3.5" />
            <span>{user.role === 'admin' ? 'Admin Mode' : 'Switch to Admin'}</span>
          </button>
        )}

        {/* Notifications */}
        <button className="p-2 text-slate-500 hover:text-slate-700 hover:bg-slate-100 rounded-lg relative transition-colors">
          <Bell className="w-5 h-5" />
          <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-brand-600 ring-2 ring-white"></span>
        </button>

        {/* User Profile Dropdown / Avatar */}
        <div className="flex items-center gap-3 pl-2 border-l border-slate-200">
          <Link to="/settings" className="flex items-center gap-2 group">
            {user?.avatarUrl ? (
              <img
                src={user.avatarUrl}
                alt={user.name}
                className="w-8 h-8 rounded-full object-cover ring-2 ring-brand-500/20 group-hover:ring-brand-500 transition-all"
              />
            ) : (
              <div className="w-8 h-8 rounded-full bg-brand-100 text-brand-700 flex items-center justify-center font-semibold text-xs">
                <User className="w-4 h-4" />
              </div>
            )}
            <div className="hidden md:block text-left">
              <p className="text-xs font-semibold text-slate-800 group-hover:text-brand-600 transition-colors leading-tight">
                {user?.name || 'Alex Johnson'}
              </p>
              <p className="text-[10px] text-slate-400 font-medium capitalize">
                {user?.role || 'Student'}
              </p>
            </div>
          </Link>
          <button
            onClick={logout}
            className="p-1.5 text-slate-400 hover:text-red-600 rounded-lg hover:bg-red-50 transition-colors"
            title="Log out"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </header>
  );
};
