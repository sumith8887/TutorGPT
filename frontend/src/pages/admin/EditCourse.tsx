import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Button } from '../../components/common/Button';
import { courseService } from '../../services/courseService';
import { Course, CourseProvider } from '../../types';
import { supabase, ragServiceUrl, isMockMode } from '../../lib/supabase';
import { AlertCircle, CheckCircle2, Plus, UploadCloud, BookOpen, Layers } from 'lucide-react';

export const EditCourse: React.FC = () => {
  const { courseId } = useParams<{ courseId: string }>();
  const navigate = useNavigate();

  const [course, setCourse] = useState<Course | null>(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [instructor, setInstructor] = useState('');
  const [provider, setProvider] = useState<CourseProvider>('NPTEL');
  const [category, setCategory] = useState('Computer Science');
  const [level, setLevel] = useState<'Beginner' | 'Intermediate' | 'Advanced'>('Beginner');
  const [durationWeeks, setDurationWeeks] = useState(8);

  // New module & lesson modal/state
  const [newModuleTitle, setNewModuleTitle] = useState('');
  const [newLessonTitle, setNewLessonTitle] = useState('');
  const [newLessonVideoUrl, setNewLessonVideoUrl] = useState('');

  // RAG Ingestion state
  const [ingestTitle, setIngestTitle] = useState('');
  const [ingestText, setIngestText] = useState('');
  const [isIngesting, setIsIngesting] = useState(false);
  const [ingestSuccess, setIngestSuccess] = useState<string | null>(null);

  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  useEffect(() => {
    async function loadCourse() {
      if (!courseId) return;
      setIsLoading(true);
      const res = await courseService.getCourseById(courseId);
      if (res.data) {
        setCourse(res.data);
        setTitle(res.data.title);
        setDescription(res.data.description);
        setInstructor(res.data.instructor);
        setProvider(res.data.provider);
        setCategory(res.data.category);
        setLevel(res.data.level as any);
        setDurationWeeks(res.data.durationWeeks);
      } else {
        setError(res.error || 'Course not found');
      }
      setIsLoading(false);
    }
    loadCourse();
  }, [courseId]);

  const handleSaveCourse = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!courseId) return;
    setIsSaving(true);
    setError(null);
    setSuccessMsg(null);

    if (isMockMode) {
      setTimeout(() => {
        setIsSaving(false);
        setSuccessMsg('Course details updated in mock store!');
      }, 400);
      return;
    }

    try {
      const { error: updateError } = await supabase
        .from('courses')
        .update({
          title,
          description,
          instructor_name: instructor,
          provider,
          category,
          level,
          duration_weeks: durationWeeks,
          updated_at: new Date().toISOString(),
        })
        .eq('id', courseId);

      if (updateError) throw updateError;

      setIsSaving(false);
      setSuccessMsg('Course successfully saved to Supabase!');
    } catch (err: any) {
      setIsSaving(false);
      setError(err.message || 'Failed to update course');
    }
  };

  const handleAddModule = async () => {
    if (!newModuleTitle.trim() || !courseId) return;
    try {
      if (!isMockMode) {
        const { data: mod } = await supabase
          .from('modules')
          .insert({
            course_id: courseId,
            title: newModuleTitle,
            order_index: (course?.modules.length || 0) + 1,
          })
          .select()
          .single();

        if (mod && newLessonTitle.trim()) {
          await supabase.from('lessons').insert({
            module_id: mod.id,
            title: newLessonTitle,
            video_url: newLessonVideoUrl || 'https://www.youtube.com/watch?v=kHwlB_j7Hkc',
            duration_minutes: 20,
            order_index: 1,
          });
        }
      }
      setNewModuleTitle('');
      setNewLessonTitle('');
      setNewLessonVideoUrl('');
      setSuccessMsg('Module and lesson added successfully!');
      // Reload
      const res = await courseService.getCourseById(courseId);
      if (res.data) setCourse(res.data);
    } catch (err: any) {
      setError(err.message || 'Failed to add module');
    }
  };

  const handleTriggerIngestion = async () => {
    if (!ingestText.trim() || !courseId) return;
    setIsIngesting(true);
    setIngestSuccess(null);
    setError(null);

    try {
      const response = await fetch(`${ragServiceUrl}/api/ingestion/documents`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: ingestTitle || `${title} - Ingested Lecture Notes`,
          course_id: courseId,
          provider,
          content_text: ingestText,
        }),
      });

      if (!response.ok) {
        throw new Error(`Ingestion service returned status ${response.status}`);
      }

      const jobData = await response.json();
      setIngestSuccess(`Ingestion succeeded! Created ${jobData.chunks_created} vector chunks for RAG search.`);
      setIngestText('');
      setIngestTitle('');
    } catch (err: any) {
      setError(`RAG Ingestion error: ${err.message}. Make sure Python RAG service is running on port 8000.`);
    } finally {
      setIsIngesting(false);
    }
  };

  if (isLoading) {
    return (
      <div className="p-8 text-center text-xs text-slate-500 animate-pulse">
        Loading course metadata...
      </div>
    );
  }

  return (
    <div className="space-y-8 max-w-4xl animate-fade-in">
      <div className="flex items-center justify-between">
        <div className="space-y-1">
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">Edit Course</h1>
          <p className="text-xs text-slate-500">ID: {courseId} • Manage metadata, curriculum, and RAG document ingestion.</p>
        </div>
        <Button variant="outline" size="sm" onClick={() => navigate('/admin/courses')}>
          Back to Courses
        </Button>
      </div>

      {error && (
        <div className="p-4 bg-red-50 border border-red-200 rounded-xl flex items-center gap-2 text-xs text-red-700">
          <AlertCircle className="w-4 h-4 text-red-500 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {successMsg && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl flex items-center gap-2 text-xs text-emerald-800">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {/* Main Metadata Form */}
      <form onSubmit={handleSaveCourse} className="bg-white p-6 sm:p-8 rounded-2xl border border-slate-200 shadow-soft-sm space-y-6">
        <div className="flex items-center gap-2 text-sm font-bold text-slate-900 border-b border-slate-100 pb-3">
          <BookOpen className="w-4 h-4 text-brand-600" />
          <span>Course Core Information</span>
        </div>

        <div className="space-y-4 text-xs">
          <div>
            <label className="font-bold text-slate-700 block mb-1">Course Title</label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-slate-50 rounded-xl border border-slate-200 text-xs font-medium focus:outline-none focus:border-brand-500"
            />
          </div>

          <div>
            <label className="font-bold text-slate-700 block mb-1">Description</label>
            <textarea
              rows={3}
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-slate-50 rounded-xl border border-slate-200 text-xs font-medium focus:outline-none focus:border-brand-500"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="font-bold text-slate-700 block mb-1">Instructor Name / Faculty</label>
              <input
                type="text"
                required
                value={instructor}
                onChange={(e) => setInstructor(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-slate-50 rounded-xl border border-slate-200 text-xs font-medium focus:outline-none focus:border-brand-500"
              />
            </div>
            <div>
              <label className="font-bold text-slate-700 block mb-1">Provider</label>
              <select
                value={provider}
                onChange={(e) => setProvider(e.target.value as any)}
                className="w-full px-3.5 py-2.5 bg-slate-50 rounded-xl border border-slate-200 text-xs font-medium focus:outline-none focus:border-brand-500"
              >
                <option value="NPTEL">NPTEL</option>
                <option value="SWAYAM">SWAYAM</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="font-bold text-slate-700 block mb-1">Category</label>
              <input
                type="text"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-slate-50 rounded-xl border border-slate-200 text-xs font-medium focus:outline-none focus:border-brand-500"
              />
            </div>
            <div>
              <label className="font-bold text-slate-700 block mb-1">Level</label>
              <select
                value={level}
                onChange={(e) => setLevel(e.target.value as any)}
                className="w-full px-3.5 py-2.5 bg-slate-50 rounded-xl border border-slate-200 text-xs font-medium focus:outline-none focus:border-brand-500"
              >
                <option value="Beginner">Beginner</option>
                <option value="Intermediate">Intermediate</option>
                <option value="Advanced">Advanced</option>
              </select>
            </div>
            <div>
              <label className="font-bold text-slate-700 block mb-1">Duration (Weeks)</label>
              <input
                type="number"
                min={1}
                max={52}
                value={durationWeeks}
                onChange={(e) => setDurationWeeks(Number(e.target.value))}
                className="w-full px-3.5 py-2.5 bg-slate-50 rounded-xl border border-slate-200 text-xs font-medium focus:outline-none focus:border-brand-500"
              />
            </div>
          </div>
        </div>

        <div className="flex justify-end pt-2">
          <Button type="submit" variant="primary" size="sm" isLoading={isSaving}>
            Save Course Metadata
          </Button>
        </div>
      </form>

      {/* Curriculum & Modules */}
      <div className="bg-white p-6 sm:p-8 rounded-2xl border border-slate-200 shadow-soft-sm space-y-6">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
            <Layers className="w-4 h-4 text-brand-600" />
            <span>Curriculum Modules ({course?.modules.length || 0})</span>
          </div>
        </div>

        <div className="space-y-4">
          {course?.modules.map((m, idx) => (
            <div key={m.id || idx} className="p-4 bg-slate-50 rounded-xl border border-slate-200 text-xs space-y-2">
              <div className="font-bold text-slate-900 flex justify-between">
                <span>Module {m.orderNumber}: {m.title}</span>
                <span className="text-slate-400 font-normal">{m.lessons.length} Lessons</span>
              </div>
              <ul className="pl-4 list-disc space-y-1 text-slate-600 text-[11px]">
                {m.lessons.map((les) => (
                  <li key={les.id}>
                    {les.title} ({les.duration})
                  </li>
                ))}
              </ul>
            </div>
          ))}

          {/* Add Module Box */}
          <div className="p-4 bg-brand-50/50 rounded-xl border border-brand-200 space-y-3">
            <h4 className="text-xs font-bold text-brand-900">Add New Module & Lesson</h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <input
                type="text"
                placeholder="New Module Title..."
                value={newModuleTitle}
                onChange={(e) => setNewModuleTitle(e.target.value)}
                className="px-3 py-2 bg-white rounded-lg border border-brand-200 text-xs focus:outline-none"
              />
              <input
                type="text"
                placeholder="Lesson 1 Title..."
                value={newLessonTitle}
                onChange={(e) => setNewLessonTitle(e.target.value)}
                className="px-3 py-2 bg-white rounded-lg border border-brand-200 text-xs focus:outline-none"
              />
            </div>
            <input
              type="url"
              placeholder="YouTube Video URL (e.g. https://www.youtube.com/watch?v=kHwlB_j7Hkc)..."
              value={newLessonVideoUrl}
              onChange={(e) => setNewLessonVideoUrl(e.target.value)}
              className="w-full px-3 py-2 bg-white rounded-lg border border-brand-200 text-xs focus:outline-none"
            />
            <Button variant="primary" size="sm" icon={Plus} onClick={handleAddModule}>
              Append to Syllabus
            </Button>
          </div>
        </div>
      </div>

      {/* RAG Content Ingestion Card */}
      <div className="bg-white p-6 sm:p-8 rounded-2xl border border-slate-200 shadow-soft-sm space-y-6">
        <div className="flex items-center gap-2 text-sm font-bold text-slate-900 border-b border-slate-100 pb-3">
          <UploadCloud className="w-4 h-4 text-amber-600" />
          <span>Ingest Course Material for AI Tutor RAG</span>
        </div>

        <p className="text-xs text-slate-500">
          Upload permitted lecture transcripts or notes. The Python RAG pipeline will tokenize, chunk, and index the text into the vector store.
        </p>

        {ingestSuccess && (
          <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl flex items-center gap-2 text-xs text-emerald-800">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{ingestSuccess}</span>
          </div>
        )}

        <div className="space-y-3 text-xs">
          <div>
            <label className="font-bold text-slate-700 block mb-1">Document Title</label>
            <input
              type="text"
              placeholder="e.g. Week 3 Lecture Notes & Derivations"
              value={ingestTitle}
              onChange={(e) => setIngestTitle(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-slate-50 rounded-xl border border-slate-200 text-xs font-medium focus:outline-none focus:border-amber-500"
            />
          </div>

          <div>
            <label className="font-bold text-slate-700 block mb-1">Transcript / Markdown Content</label>
            <textarea
              rows={5}
              placeholder="Paste lecture transcript or document text here to chunk and embed for vector retrieval..."
              value={ingestText}
              onChange={(e) => setIngestText(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-slate-50 rounded-xl border border-slate-200 text-xs font-medium focus:outline-none focus:border-amber-500"
            />
          </div>

          <div className="flex justify-end pt-2">
            <Button
              variant="primary"
              size="sm"
              icon={UploadCloud}
              isLoading={isIngesting}
              onClick={handleTriggerIngestion}
            >
              Chunk & Embed into Vector Index
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};
