import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CourseProvider } from '../../types';
import { UploadCloud, CheckCircle2, AlertCircle } from 'lucide-react';
import { Button } from '../../components/common/Button';
import { supabase, isMockMode } from '../../lib/supabase';
import { adminService } from '../../services/adminService';

export const ImportCourse: React.FC = () => {
  const [url, setUrl] = useState('https://nptel.ac.in/courses/106106139');
  const [provider, setProvider] = useState<CourseProvider>('NPTEL');
  const [title, setTitle] = useState('');
  const [instructor, setInstructor] = useState('');
  const [institution, setInstitution] = useState('IIT Madras');
  const [description, setDescription] = useState('');
  const [durationWeeks, setDurationWeeks] = useState(12);
  const [initialTranscript, setInitialTranscript] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const navigate = useNavigate();

  const handleDetectUrl = (inputUrl: string) => {
    setUrl(inputUrl);
    if (inputUrl.toLowerCase().includes('swayam')) {
      setProvider('SWAYAM');
    } else {
      setProvider('NPTEL');
    }
  };

  const extractProviderCode = (rawUrl: string): string => {
    const parts = rawUrl.split('/').filter(Boolean);
    return parts[parts.length - 1] || `${provider.toLowerCase()}-course`;
  };

  const handleImportSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    setErrorMsg(null);
    setSuccessMsg(null);

    if (isMockMode) {
      setTimeout(() => {
        setIsSaving(false);
        setSuccessMsg('Imported course metadata saved in mock mode!');
        setTimeout(() => navigate('/admin/courses'), 1000);
      }, 400);
      return;
    }

    try {
      const providerCourseId = extractProviderCode(url);
      const { data: newCourse, error: courseErr } = await supabase
        .from('courses')
        .insert({
          title: title.trim(),
          description: description.trim(),
          provider,
          provider_course_id: providerCourseId,
          source_url: url.trim(),
          institution: institution.trim() || 'IIT Madras',
          category: 'Computer Science',
          level: 'Intermediate',
          instructor_name: instructor.trim(),
          duration_weeks: durationWeeks,
          is_published: true,
        })
        .select()
        .single();

      if (courseErr || !newCourse) {
        throw new Error(courseErr?.message || 'Failed to save imported course');
      }

      const { data: mod } = await supabase
        .from('modules')
        .insert({
          course_id: newCourse.id,
          title: 'Module 1: Course Overview & Foundations',
          description: `Imported syllabus metadata from ${provider}.`,
          order_index: 1,
        })
        .select()
        .single();

      if (mod) {
        await supabase.from('lessons').insert({
          module_id: mod.id,
          title: 'Lecture 1: Introduction',
          duration_minutes: 25,
          transcript_text: initialTranscript.trim() || null,
          order_index: 1,
        });
      }

      if (initialTranscript.trim()) {
        await adminService.ingestTextDocument({
          title: `${title.trim()} - Initial Transcript`,
          courseId: newCourse.id,
          provider,
          contentText: initialTranscript.trim(),
        });
      }

      setSuccessMsg('Course metadata saved to Supabase! Redirecting to course editor...');
      setTimeout(() => navigate(`/admin/courses/${newCourse.id}/edit`), 1200);
    } catch (err: any) {
      setErrorMsg(err.message || 'Error saving imported course');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl animate-fade-in">
      <div className="space-y-1">
        <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">Import NPTEL / SWAYAM Course</h1>
        <p className="text-xs text-slate-500">
          Register official NPTEL or SWAYAM course metadata, source link, and optional lecture transcript for RAG indexing.
        </p>
      </div>

      {errorMsg && (
        <div className="p-4 bg-red-50 border border-red-200 rounded-xl flex items-center gap-2 text-xs text-red-700">
          <AlertCircle className="w-4 h-4 text-red-500 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {successMsg && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl flex items-center gap-2 text-xs text-emerald-800">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      <form onSubmit={handleImportSubmit} className="bg-white p-6 sm:p-8 rounded-2xl border border-slate-200 shadow-soft-sm space-y-5 text-xs">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="sm:col-span-2 space-y-1">
            <label className="font-bold text-slate-700">Official Course Portal URL</label>
            <input
              type="url"
              required
              value={url}
              onChange={(e) => handleDetectUrl(e.target.value)}
              placeholder="https://nptel.ac.in/courses/106106139"
              className="w-full px-3.5 py-2.5 bg-slate-50 rounded-xl border border-slate-200 font-medium"
            />
          </div>
          <div className="space-y-1">
            <label className="font-bold text-slate-700">Provider</label>
            <select
              value={provider}
              onChange={(e) => setProvider(e.target.value as CourseProvider)}
              className="w-full px-3.5 py-2.5 bg-slate-50 rounded-xl border border-slate-200 font-medium"
            >
              <option value="NPTEL">NPTEL</option>
              <option value="SWAYAM">SWAYAM</option>
            </select>
          </div>
        </div>

        <div className="space-y-1">
          <label className="font-bold text-slate-700">Course Title</label>
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Deep Learning (IIT Madras)"
            className="w-full px-3.5 py-2.5 bg-slate-50 rounded-xl border border-slate-200 font-medium"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="space-y-1">
            <label className="font-bold text-slate-700">Instructor</label>
            <input
              type="text"
              required
              value={instructor}
              onChange={(e) => setInstructor(e.target.value)}
              placeholder="Prof. Mitesh Khapra"
              className="w-full px-3.5 py-2.5 bg-slate-50 rounded-xl border border-slate-200 font-medium"
            />
          </div>
          <div className="space-y-1">
            <label className="font-bold text-slate-700">Institution</label>
            <input
              type="text"
              value={institution}
              onChange={(e) => setInstitution(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-slate-50 rounded-xl border border-slate-200 font-medium"
            />
          </div>
          <div className="space-y-1">
            <label className="font-bold text-slate-700">Duration (Weeks)</label>
            <input
              type="number"
              min={1}
              max={52}
              value={durationWeeks}
              onChange={(e) => setDurationWeeks(Number(e.target.value))}
              className="w-full px-3.5 py-2.5 bg-slate-50 rounded-xl border border-slate-200 font-medium"
            />
          </div>
        </div>

        <div className="space-y-1">
          <label className="font-bold text-slate-700">Course Description / Syllabus Summary</label>
          <textarea
            rows={3}
            required
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Official syllabus overview..."
            className="w-full px-3.5 py-2.5 bg-slate-50 rounded-xl border border-slate-200 font-medium"
          />
        </div>

        <div className="space-y-1">
          <label className="font-bold text-slate-700">Initial Permitted Transcript / Notes (Optional for RAG)</label>
          <textarea
            rows={4}
            value={initialTranscript}
            onChange={(e) => setInitialTranscript(e.target.value)}
            placeholder="Paste introductory lecture transcript or syllabus notes to index immediately..."
            className="w-full px-3.5 py-2.5 bg-slate-50 rounded-xl border border-slate-200 font-medium"
          />
        </div>

        <div className="pt-2 flex justify-end gap-3">
          <Button type="button" variant="outline" onClick={() => navigate('/admin/courses')}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" icon={UploadCloud} isLoading={isSaving}>
            Import &amp; Save Course
          </Button>
        </div>
      </form>
    </div>
  );
};
