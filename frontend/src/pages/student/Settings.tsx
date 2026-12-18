import React, { useState, useRef } from 'react';
import { useAuth } from '../../hooks/useAuth';
import { Button } from '../../components/common/Button';
import { activeDataSource, setDataSourceMode, isSupabaseConfigured } from '../../lib/supabase';
import { CheckCircle2, AlertCircle, Upload, Database } from 'lucide-react';

export const Settings: React.FC = () => {
  const { user, updateProfile, authError, clearError } = useAuth();
  const [name, setName] = useState(user?.name || '');
  const [bio, setBio] = useState(user?.bio || '');
  const [autoHints, setAutoHints] = useState(user?.learningPreferences?.autoHints !== false);
  const [revisionReminders, setRevisionReminders] = useState(
    user?.learningPreferences?.revisionReminders !== false
  );
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    clearError();
    setSavedMsg(null);
    setIsSaving(true);

    const ok = await updateProfile({
      name: name || user?.name || 'Student',
      bio,
      avatarFile,
      learningPreferences: { autoHints, revisionReminders },
    });

    setIsSaving(false);
    if (ok) {
      setAvatarFile(null);
      setSavedMsg('Profile and preferences saved successfully.');
    }
  };

  return (
    <div className="space-y-6 max-w-4xl animate-fade-in">
      <div className="space-y-1">
        <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">Account Settings</h1>
        <p className="text-xs text-slate-500">Manage profile details, avatar, and AI Tutor learning preferences.</p>
      </div>

      {authError && (
        <div className="p-3 bg-red-50 border border-red-200 rounded-xl flex items-center gap-2 text-xs text-red-700">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{authError}</span>
        </div>
      )}

      {savedMsg && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl flex items-center gap-2 text-xs text-emerald-800">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{savedMsg}</span>
        </div>
      )}

      <form onSubmit={handleSave} className="bg-white p-6 rounded-2xl border border-slate-200 shadow-soft-sm space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-100">
          <div className="flex items-center gap-4">
            <img
              src={
                user?.avatarUrl ||
                'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=256&q=80'
              }
              alt={user?.name || 'User'}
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

          <div>
            <input
              ref={fileRef}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              className="hidden"
              onChange={(e) => setAvatarFile(e.target.files?.[0] || null)}
            />
            <Button type="button" variant="outline" size="sm" icon={Upload} onClick={() => fileRef.current?.click()}>
              {avatarFile ? avatarFile.name : 'Change Avatar'}
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          <div className="space-y-1">
            <label className="font-bold text-slate-700">Full Name</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-brand-500"
            />
          </div>
          <div className="space-y-1">
            <label className="font-bold text-slate-700">Email (Read-Only)</label>
            <input
              type="email"
              disabled
              value={user?.email || ''}
              className="w-full px-3.5 py-2.5 bg-slate-100 border border-slate-200 rounded-xl text-slate-500"
            />
          </div>
        </div>

        <div className="space-y-1 text-xs">
          <label className="font-bold text-slate-700">Learning Bio / Goals</label>
          <textarea
            rows={2}
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            placeholder="Share your study goals or target courses..."
            className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-brand-500"
          />
        </div>

        <div className="space-y-4">
          <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider">Preferences</h4>
          <div className="space-y-3 text-xs text-slate-700">
            <label className="flex items-center justify-between p-3 rounded-xl border border-slate-100 bg-slate-50 cursor-pointer">
              <span>Enable AI RAG Auto-Hinting during Quizzes</span>
              <input
                type="checkbox"
                checked={autoHints}
                onChange={(e) => setAutoHints(e.target.checked)}
                className="rounded border-slate-300 text-brand-600 focus:ring-brand-500"
              />
            </label>
            <label className="flex items-center justify-between p-3 rounded-xl border border-slate-100 bg-slate-50 cursor-pointer">
              <span>Daily Weak-Topic Revision Reminders</span>
              <input
                type="checkbox"
                checked={revisionReminders}
                onChange={(e) => setRevisionReminders(e.target.checked)}
                className="rounded border-slate-300 text-brand-600 focus:ring-brand-500"
              />
            </label>
          </div>
        </div>

        <div className="pt-2">
          <Button type="submit" variant="primary" size="sm" isLoading={isSaving}>
            Save Profile &amp; Preferences
          </Button>
        </div>
      </form>

      {/* Development Data Source Diagnostics */}
      {import.meta.env.DEV && (
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-soft-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs">
          <div className="flex items-center gap-3">
            <Database className="w-5 h-5 text-brand-600" />
            <div>
              <p className="font-bold text-slate-900">
                Active Data Source: <span className="uppercase text-brand-600">{activeDataSource}</span>
              </p>
              <p className="text-[11px] text-slate-500">
                {isSupabaseConfigured
                  ? 'Supabase environment variables are configured.'
                  : 'Supabase credentials missing; mock mode enforced.'}
              </p>
            </div>
          </div>
          {isSupabaseConfigured && (
            <div className="flex gap-2">
              <Button
                type="button"
                size="sm"
                variant={activeDataSource === 'supabase' ? 'primary' : 'outline'}
                onClick={() => setDataSourceMode('supabase')}
              >
                Use Supabase
              </Button>
              <Button
                type="button"
                size="sm"
                variant={activeDataSource === 'mock' ? 'primary' : 'outline'}
                onClick={() => setDataSourceMode('mock')}
              >
                Use Mock Data
              </Button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
