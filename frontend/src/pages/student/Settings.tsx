import React from 'react';
import { useAuth } from '../../hooks/useAuth';
import { Button } from '../../components/common/Button';

export const Settings: React.FC = () => {
  const { user } = useAuth();

  return (
    <div className="space-y-6 max-w-4xl animate-fade-in">
      <div className="space-y-1">
        <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">Account Settings</h1>
        <p className="text-xs text-slate-500">Manage profile details, notification preferences, and learning targets.</p>
      </div>

      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-soft-sm space-y-6">
        <div className="flex items-center gap-4 pb-6 border-b border-slate-100">
          <img
            src={user?.avatarUrl || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=256&q=80'}
            alt="User"
            className="w-16 h-16 rounded-full object-cover ring-4 ring-brand-100"
          />
          <div>
            <h3 className="text-lg font-bold text-slate-900">{user?.name}</h3>
            <p className="text-xs text-slate-500">{user?.email}</p>
            <span className="inline-block mt-1 px-2.5 py-0.5 rounded text-[10px] font-bold bg-brand-50 text-brand-700 uppercase">
              Role: {user?.role}
            </span>
          </div>
        </div>

        <div className="space-y-4">
          <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider">Preferences</h4>
          <div className="space-y-3 text-xs text-slate-700">
            <label className="flex items-center justify-between p-3 rounded-xl border border-slate-100 bg-slate-50">
              <span>Enable AI RAG Auto-Hinting during Quizzes</span>
              <input type="checkbox" defaultChecked className="rounded border-slate-300 text-brand-600 focus:ring-brand-500" />
            </label>
            <label className="flex items-center justify-between p-3 rounded-xl border border-slate-100 bg-slate-50">
              <span>Daily Weak-Topic Revision Reminders</span>
              <input type="checkbox" defaultChecked className="rounded border-slate-300 text-brand-600 focus:ring-brand-500" />
            </label>
          </div>
        </div>

        <div className="pt-2">
          <Button variant="primary" size="sm">
            Save Preferences
          </Button>
        </div>
      </div>
    </div>
  );
};
