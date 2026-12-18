import React, { useState } from 'react';
import { Outlet, NavLink } from 'react-router-dom';
import { Header } from './Header';
import { MobileNav } from './MobileNav';
import { LayoutDashboard, BookPlus, Users, BarChart3, UploadCloud, ShieldCheck } from 'lucide-react';

const adminNavItems = [
  { label: 'Admin Dashboard', path: '/admin', icon: LayoutDashboard },
  { label: 'Manage Courses', path: '/admin/courses', icon: BookPlus },
  { label: 'Import NPTEL/SWAYAM', path: '/admin/courses/import', icon: UploadCloud },
  { label: 'Student Directory', path: '/admin/students', icon: Users },
  { label: 'LMS Analytics', path: '/admin/analytics', icon: BarChart3 },
];

export const AdminLayout: React.FC = () => {
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  return (
    <div className="flex h-screen w-screen bg-slate-100 text-slate-900 overflow-hidden">
      {/* Admin Sidebar */}
      <aside className="hidden lg:flex flex-col w-64 bg-slate-950 text-slate-200 h-full shrink-0 border-r border-slate-800">
        <div className="h-16 px-6 flex items-center gap-3 border-b border-slate-800 bg-slate-900/50">
          <div className="w-8 h-8 rounded-lg bg-amber-500 text-slate-950 flex items-center justify-center font-bold">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-sm font-bold tracking-tight text-white">TutorGPT Admin</h1>
            <p className="text-[10px] text-amber-400 font-medium">Instructor & Admin Portal</p>
          </div>
        </div>

        <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
          {adminNavItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.path}
                to={item.path}
                end={item.path === '/admin'}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-semibold transition-all ${
                    isActive
                      ? 'bg-amber-500 text-slate-950 shadow-soft-sm'
                      : 'text-slate-400 hover:text-white hover:bg-slate-800'
                  }`
                }
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>
      </aside>

      <MobileNav isOpen={mobileNavOpen} onClose={() => setMobileNavOpen(false)} isAdmin />

      <div className="flex-1 flex flex-col min-w-0 h-full overflow-hidden">
        <Header onToggleMobileNav={() => setMobileNavOpen(true)} />
        <main className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8">
          <div className="max-w-7xl mx-auto space-y-6">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
};
