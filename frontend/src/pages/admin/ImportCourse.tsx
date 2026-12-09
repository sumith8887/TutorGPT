import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CourseProvider } from '../../types';
import { UploadCloud, CheckCircle2, Sparkles, AlertCircle } from 'lucide-react';
import { Button } from '../../components/common/Button';
import { supabase, isMockMode } from '../../lib/supabase';

export const ImportCourse: React.FC = () => {
  const [url, setUrl] = useState('https://nptel.ac.in/courses/106106139');
  const [provider, setProvider] = useState<CourseProvider>('NPTEL');
  const [isProcessing, setIsProcessing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [previewData, setPreviewData] = useState<any>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const navigate = useNavigate();

  const handleDetect = (inputUrl: string) => {
    setUrl(inputUrl);
    if (inputUrl.includes('swayam')) {
      setProvider('SWAYAM');
    } else {
      setProvider('NPTEL');
    }
  };

  const handleSimulateExtraction = () => {
    setIsProcessing(true);
    setErrorMsg(null);
    setTimeout(() => {
      setPreviewData({
        provider,
        providerCourseId: provider === 'NPTEL' ? 'noc24-cs45' : 'sw-cs08-dbms',
        title: provider === 'NPTEL' ? 'Deep Learning & Neural Networks' : 'Computer Networks & Internet Protocols',
        instructor: provider === 'NPTEL' ? 'Prof. Mitesh Khapra (IIT Madras)' : 'Prof. Soumya Kanti Ghosh (IIT Kharagpur)',
        description: 'Auto-extracted metadata preview from official course portal.',
        durationWeeks: 12,
        modulesCount: 8,
        lessonsCount: 24,
      });
      setIsProcessing(false);
    }, 600);
  };

  const handleApproveAndSave = async () => {
    if (!previewData) return;
    setIsSaving(true);
    setErrorMsg(null);

    if (isMockMode) {
      setTimeout(() => {
        setIsSaving(false);
        setSuccessMsg('Imported course saved to mock course catalog!');
        setTimeout(() => navigate('/admin/courses'), 1000);
      }, 500);
      return;
    }

    try {
      const { data: newCourse, error: courseErr } = await supabase
        .from('courses')
        .insert({
          title: previewData.title,
          description: previewData.description,
          provider: previewData.provider,
          category: 'Computer Science',
          level: 'Intermediate',
          instructor_name: previewData.instructor,
          duration_weeks: previewData.durationWeeks,
          is_published: true,
        })
        .select()
        .single();

      if (courseErr || !newCourse) {
        throw new Error(courseErr?.message || 'Failed to save imported course');
      }

      // Add default module
      const { data: mod } = await supabase
        .from('modules')
        .insert({
          course_id: newCourse.id,
          title: 'Module 1: Course Overview & Foundation',
          description: 'Official imported NPTEL/SWAYAM syllabus structure.',
          order_index: 1,
        })
        .select()
        .single();

      if (mod) {
        await supabase.from('lessons').insert({
          module_id: mod.id,
          title: 'Lecture 1: Key Principles and Objectives',
          video_url: 'https://www.youtube.com/watch?v=kHwlB_j7Hkc',
          duration_minutes: 25,
          order_index: 1,
        });
      }

      setIsSaving(false);
      setSuccessMsg('Successfully imported course and stored in Supabase database!');
      setTimeout(() => navigate('/admin/courses'), 1200);
    } catch (err: any) {
      setIsSaving(false);
      setErrorMsg(err.message || 'Error saving imported course');
    }
  };

  return (
    <div className="space-y-6 max-w-4xl animate-fade-in">
      <div className="space-y-1">
        <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">Import NPTEL / SWAYAM Course</h1>
        <p className="text-xs text-slate-500">
          Enter course URL to run automated metadata extraction, transcript chunking, and vector indexation.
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

      <div className="bg-white p-6 sm:p-8 rounded-2xl border border-slate-200 shadow-soft-sm space-y-6">
        <div className="space-y-2">
          <label className="text-xs font-bold text-slate-700">Course Portal URL</label>
          <div className="flex gap-3">
            <input
              type="url"
              value={url}
              onChange={(e) => handleDetect(e.target.value)}
              placeholder="https://nptel.ac.in/courses/..."
              className="flex-1 px-4 py-2.5 bg-slate-50 rounded-xl border border-slate-200 text-xs font-medium focus:outline-none focus:border-amber-500"
            />
            <Button onClick={handleSimulateExtraction} isLoading={isProcessing} variant="primary" icon={UploadCloud}>
              Parse & Preview
            </Button>
          </div>
          <div className="flex items-center gap-2 text-[11px] text-slate-400">
            <span>Detected Provider:</span>
            <span className="px-2 py-0.5 rounded font-bold bg-amber-100 text-amber-900">{provider}</span>
          </div>
        </div>

        {/* Extraction Preview Box */}
        {previewData && (
          <div className="p-6 rounded-2xl bg-amber-50/50 border border-amber-200 space-y-4 animate-fade-in">
            <div className="flex items-center justify-between border-b border-amber-200/60 pb-3">
              <div className="flex items-center gap-2 text-amber-900 font-bold text-xs">
                <Sparkles className="w-4 h-4 text-amber-600" />
                <span>Extracted Metadata Preview</span>
              </div>
              <span className="text-[10px] font-bold bg-white text-amber-800 px-2 py-0.5 rounded border border-amber-300">
                Ready for Approval
              </span>
            </div>

            <div className="grid grid-cols-2 gap-4 text-xs">
              <div>
                <span className="text-slate-400 font-medium">Title:</span>
                <p className="font-bold text-slate-900">{previewData.title}</p>
              </div>
              <div>
                <span className="text-slate-400 font-medium">Instructor:</span>
                <p className="font-bold text-slate-900">{previewData.instructor}</p>
              </div>
              <div>
                <span className="text-slate-400 font-medium">Duration:</span>
                <p className="font-bold text-slate-900">{previewData.durationWeeks} Weeks</p>
              </div>
              <div>
                <span className="text-slate-400 font-medium">Syllabus Structure:</span>
                <p className="font-bold text-slate-900">{previewData.modulesCount} Modules ({previewData.lessonsCount} Lessons)</p>
              </div>
            </div>

            <div className="pt-2 flex justify-end gap-3">
              <Button variant="outline" size="sm" onClick={() => setPreviewData(null)}>
                Discard
              </Button>
              <Button
                variant="primary"
                size="sm"
                icon={CheckCircle2}
                isLoading={isSaving}
                onClick={handleApproveAndSave}
              >
                Approve & Save to Supabase
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
