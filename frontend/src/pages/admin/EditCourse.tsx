import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Button } from '../../components/common/Button';
import { courseService } from '../../services/courseService';
import { adminService, AdminDocumentRecord } from '../../services/adminService';
import { Course, CourseProvider } from '../../types';
import { supabase, isMockMode } from '../../lib/supabase';
import {
  AlertCircle,
  CheckCircle2,
  Plus,
  UploadCloud,
  BookOpen,
  Layers,
  Trash2,
  FileUp,
  FileText,
} from 'lucide-react';

export const EditCourse: React.FC = () => {
  const { courseId } = useParams<{ courseId: string }>();
  const navigate = useNavigate();

  const [course, setCourse] = useState<Course | null>(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [instructor, setInstructor] = useState('');
  const [institution, setInstitution] = useState('IIT Madras');
  const [sourceUrl, setSourceUrl] = useState('https://nptel.ac.in');
  const [provider, setProvider] = useState<CourseProvider>('NPTEL');
  const [category, setCategory] = useState('Computer Science');
  const [level, setLevel] = useState<'Beginner' | 'Intermediate' | 'Advanced'>('Beginner');
  const [durationWeeks, setDurationWeeks] = useState(8);
  const [isPublished, setIsPublished] = useState(true);

  // Module & lesson management
  const [newModuleTitle, setNewModuleTitle] = useState('');
  const [selectedModuleId, setSelectedModuleId] = useState('');
  const [newLessonTitle, setNewLessonTitle] = useState('');
  const [newLessonVideoUrl, setNewLessonVideoUrl] = useState('');
  const [newLessonTranscript, setNewLessonTranscript] = useState('');

  // Resource management
  const [resTitle, setResTitle] = useState('');
  const [resUrl, setResUrl] = useState('');
  const [resType, setResType] = useState('PDF');

  // RAG Ingestion state (text + file upload)
  const [ingestTitle, setIngestTitle] = useState('');
  const [ingestText, setIngestText] = useState('');
  const [ingestFile, setIngestFile] = useState<File | null>(null);
  const [documents, setDocuments] = useState<AdminDocumentRecord[]>([]);
  const [isIngesting, setIsIngesting] = useState(false);
  const [ingestSuccess, setIngestSuccess] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const loadCourseAndDocs = useCallback(async () => {
    if (!courseId) return;
    setIsLoading(true);
    const [res, docsRes] = await Promise.all([
      courseService.getCourseById(courseId),
      adminService.listDocuments(),
    ]);
    if (res.data) {
      setCourse(res.data);
      setTitle(res.data.title);
      setDescription(res.data.description);
      setInstructor(res.data.instructor);
      setInstitution(res.data.institution);
      setSourceUrl(res.data.sourceUrl);
      setProvider(res.data.provider);
      setCategory(res.data.category);
      setLevel(res.data.level);
      setDurationWeeks(res.data.durationWeeks);
      setIsPublished(res.data.isPublished !== false);
      if (res.data.modules.length > 0 && !selectedModuleId) {
        setSelectedModuleId(res.data.modules[0].id);
      }
    } else {
      setError(res.error || 'Course not found');
    }
    if (docsRes.data) {
      setDocuments(docsRes.data.filter((d) => !d.course_id || d.course_id === courseId));
    }
    setIsLoading(false);
  }, [courseId, selectedModuleId]);

  useEffect(() => {
    loadCourseAndDocs();
  }, [loadCourseAndDocs]);

  const handleSaveCourse = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!courseId) return;
    setIsSaving(true);
    setError(null);
    setSuccessMsg(null);

    if (isMockMode) {
      setTimeout(() => {
        setIsSaving(false);
        setSuccessMsg('Course details updated in mock mode!');
      }, 300);
      return;
    }

    try {
      const { error: updateError } = await supabase
        .from('courses')
        .update({
          title,
          description,
          instructor_name: instructor,
          institution,
          source_url: sourceUrl,
          provider,
          category,
          level,
          duration_weeks: durationWeeks,
          is_published: isPublished,
          updated_at: new Date().toISOString(),
        })
        .eq('id', courseId);

      if (updateError) throw updateError;
      setSuccessMsg('Course metadata saved to Supabase!');
    } catch (err: any) {
      setError(err.message || 'Failed to update course');
    } finally {
      setIsSaving(false);
    }
  };

  const handleAddModule = async () => {
    if (!newModuleTitle.trim() || !courseId) return;
    setError(null);
    if (!isMockMode) {
      const { error: modErr } = await supabase.from('modules').insert({
        course_id: courseId,
        title: newModuleTitle.trim(),
        order_index: (course?.modules.length || 0) + 1,
      });
      if (modErr) {
        setError(modErr.message);
        return;
      }
    }
    setNewModuleTitle('');
    setSuccessMsg('Module added successfully.');
    await loadCourseAndDocs();
  };

  const handleAddLesson = async () => {
    if (!selectedModuleId || !newLessonTitle.trim()) return;
    setError(null);
    const mod = course?.modules.find((m) => m.id === selectedModuleId);
    const res = await courseService.addLessonToModule({
      moduleId: selectedModuleId,
      title: newLessonTitle.trim(),
      videoUrl: newLessonVideoUrl.trim() || undefined,
      transcriptText: newLessonTranscript.trim() || undefined,
      orderIndex: (mod?.lessons.length || 0) + 1,
    });
    if (res.data) {
      setNewLessonTitle('');
      setNewLessonVideoUrl('');
      setNewLessonTranscript('');
      setSuccessMsg('Lesson added to module.');
      await loadCourseAndDocs();
    } else {
      setError(res.error || 'Failed to add lesson.');
    }
  };

  const handleDeleteModule = async (modId: string) => {
    if (!window.confirm('Delete this module and all its lessons?')) return;
    const res = await courseService.deleteModule(modId);
    if (res.data) await loadCourseAndDocs();
    else setError(res.error || 'Failed to delete module.');
  };

  const handleDeleteLesson = async (lesId: string) => {
    const res = await courseService.deleteLesson(lesId);
    if (res.data) await loadCourseAndDocs();
    else setError(res.error || 'Failed to delete lesson.');
  };

  const handleAddResource = async () => {
    if (!courseId || !resTitle.trim() || !resUrl.trim()) return;
    setError(null);
    const res = await courseService.addCourseResource({
      courseId,
      title: resTitle.trim(),
      description: `${provider} supplementary ${resType} resource`,
      fileType: resType,
      fileUrl: resUrl.trim(),
      provider,
    });
    if (res.data) {
      setResTitle('');
      setResUrl('');
      setSuccessMsg('Learning resource added to course.');
    } else {
      setError(res.error || 'Failed to add resource.');
    }
  };

  const handleTriggerIngestion = async () => {
    if (!courseId) return;
    if (!ingestFile && !ingestText.trim()) return;

    setIsIngesting(true);
    setIngestSuccess(null);
    setError(null);

    try {
      const res = ingestFile
        ? await adminService.ingestFileUpload({
            file: ingestFile,
            title: ingestTitle.trim() || ingestFile.name,
            courseId,
            provider,
          })
        : await adminService.ingestTextDocument({
            title: ingestTitle.trim() || `${title} - Lecture Notes`,
            courseId,
            provider,
            contentText: ingestText,
          });

      if (res.data) {
        setIngestSuccess(res.data.message);
        setIngestText('');
        setIngestTitle('');
        setIngestFile(null);
        await loadCourseAndDocs();
      } else {
        setError(res.error || 'Ingestion failed.');
      }
    } catch (err: any) {
      setError(`RAG Ingestion error: ${err.message}.`);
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
          <p className="text-xs text-slate-500">ID: {courseId} • Manage metadata, curriculum, resources, and RAG ingestion.</p>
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
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
            <BookOpen className="w-4 h-4 text-brand-600" />
            <span>Course Core Information</span>
          </div>
          <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={isPublished}
              onChange={(e) => setIsPublished(e.target.checked)}
              className="rounded border-slate-300 text-brand-600"
            />
            <span>Published</span>
          </label>
        </div>

        <div className="space-y-4 text-xs">
          <div>
            <label className="font-bold text-slate-700 block mb-1">Course Title</label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-slate-50 rounded-xl border border-slate-200 text-xs font-medium"
            />
          </div>

          <div>
            <label className="font-bold text-slate-700 block mb-1">Description</label>
            <textarea
              rows={3}
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-slate-50 rounded-xl border border-slate-200 text-xs font-medium"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="font-bold text-slate-700 block mb-1">Instructor</label>
              <input
                type="text"
                required
                value={instructor}
                onChange={(e) => setInstructor(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-slate-50 rounded-xl border border-slate-200 text-xs font-medium"
              />
            </div>
            <div>
              <label className="font-bold text-slate-700 block mb-1">Institution</label>
              <input
                type="text"
                value={institution}
                onChange={(e) => setInstitution(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-slate-50 rounded-xl border border-slate-200 text-xs font-medium"
              />
            </div>
            <div>
              <label className="font-bold text-slate-700 block mb-1">Provider</label>
              <select
                value={provider}
                onChange={(e) => setProvider(e.target.value as CourseProvider)}
                className="w-full px-3.5 py-2.5 bg-slate-50 rounded-xl border border-slate-200 text-xs font-medium"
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
                className="w-full px-3.5 py-2.5 bg-slate-50 rounded-xl border border-slate-200 text-xs font-medium"
              />
            </div>
            <div>
              <label className="font-bold text-slate-700 block mb-1">Level</label>
              <select
                value={level}
                onChange={(e) => setLevel(e.target.value as 'Beginner' | 'Intermediate' | 'Advanced')}
                className="w-full px-3.5 py-2.5 bg-slate-50 rounded-xl border border-slate-200 text-xs font-medium"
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
                className="w-full px-3.5 py-2.5 bg-slate-50 rounded-xl border border-slate-200 text-xs font-medium"
              />
            </div>
          </div>

          <div>
            <label className="font-bold text-slate-700 block mb-1">Official Course Source URL</label>
            <input
              type="url"
              value={sourceUrl}
              onChange={(e) => setSourceUrl(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-slate-50 rounded-xl border border-slate-200 text-xs font-medium"
            />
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
              <div className="font-bold text-slate-900 flex justify-between items-center">
                <span>Module {m.orderNumber}: {m.title}</span>
                <button
                  type="button"
                  onClick={() => handleDeleteModule(m.id)}
                  className="text-slate-400 hover:text-red-600 p-1"
                  title="Delete module"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
              <ul className="space-y-1 text-slate-600 text-[11px]">
                {m.lessons.map((les) => (
                  <li key={les.id} className="flex items-center justify-between pl-2 py-1 rounded hover:bg-white">
                    <span>• {les.title} ({les.duration})</span>
                    <button
                      type="button"
                      onClick={() => handleDeleteLesson(les.id)}
                      className="text-slate-400 hover:text-red-600 p-0.5"
                      title="Delete lesson"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          ))}

          {/* Add Module */}
          <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-3">
            <h4 className="text-xs font-bold text-slate-900">Add New Module</h4>
            <div className="flex gap-2">
              <input
                type="text"
                placeholder="New Module Title..."
                value={newModuleTitle}
                onChange={(e) => setNewModuleTitle(e.target.value)}
                className="flex-1 px-3 py-2 bg-white rounded-lg border border-slate-200 text-xs"
              />
              <Button type="button" variant="outline" size="sm" icon={Plus} onClick={handleAddModule}>
                Add Module
              </Button>
            </div>
          </div>

          {/* Add Lesson to Module */}
          {course && course.modules.length > 0 && (
            <div className="p-4 bg-brand-50/50 rounded-xl border border-brand-200 space-y-3">
              <h4 className="text-xs font-bold text-brand-900">Add Lesson to Module</h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <select
                  value={selectedModuleId}
                  onChange={(e) => setSelectedModuleId(e.target.value)}
                  className="px-3 py-2 bg-white rounded-lg border border-brand-200 text-xs"
                >
                  {course.modules.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.title}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  placeholder="Lesson Title..."
                  value={newLessonTitle}
                  onChange={(e) => setNewLessonTitle(e.target.value)}
                  className="px-3 py-2 bg-white rounded-lg border border-brand-200 text-xs"
                />
              </div>
              <input
                type="url"
                placeholder="YouTube Video URL (optional)..."
                value={newLessonVideoUrl}
                onChange={(e) => setNewLessonVideoUrl(e.target.value)}
                className="w-full px-3 py-2 bg-white rounded-lg border border-brand-200 text-xs"
              />
              <textarea
                rows={2}
                placeholder="Lesson transcript or summary (optional)..."
                value={newLessonTranscript}
                onChange={(e) => setNewLessonTranscript(e.target.value)}
                className="w-full px-3 py-2 bg-white rounded-lg border border-brand-200 text-xs"
              />
              <Button type="button" variant="primary" size="sm" icon={Plus} onClick={handleAddLesson}>
                Add Lesson
              </Button>
            </div>
          )}
        </div>
      </div>

      {/* Learning Resources Card */}
      <div className="bg-white p-6 sm:p-8 rounded-2xl border border-slate-200 shadow-soft-sm space-y-4">
        <div className="flex items-center gap-2 text-sm font-bold text-slate-900 border-b border-slate-100 pb-3">
          <FileText className="w-4 h-4 text-brand-600" />
          <span>Attach Course Resource</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
          <input
            type="text"
            placeholder="Resource Title"
            value={resTitle}
            onChange={(e) => setResTitle(e.target.value)}
            className="px-3 py-2 bg-slate-50 rounded-lg border border-slate-200"
          />
          <input
            type="url"
            placeholder="Resource File URL (https://...)"
            value={resUrl}
            onChange={(e) => setResUrl(e.target.value)}
            className="px-3 py-2 bg-slate-50 rounded-lg border border-slate-200"
          />
          <div className="flex gap-2">
            <select
              value={resType}
              onChange={(e) => setResType(e.target.value)}
              className="px-3 py-2 bg-slate-50 rounded-lg border border-slate-200"
            >
              <option value="PDF">PDF</option>
              <option value="Slides">Slides</option>
              <option value="Notes">Notes</option>
              <option value="CheatSheet">CheatSheet</option>
              <option value="Link">Link</option>
            </select>
            <Button type="button" variant="outline" size="sm" onClick={handleAddResource}>
              Add
            </Button>
          </div>
        </div>
      </div>

      {/* RAG Content Ingestion Card (PDF/TXT/MD Upload + Text Paste) */}
      <div className="bg-white p-6 sm:p-8 rounded-2xl border border-slate-200 shadow-soft-sm space-y-6">
        <div className="flex items-center gap-2 text-sm font-bold text-slate-900 border-b border-slate-100 pb-3">
          <UploadCloud className="w-4 h-4 text-amber-600" />
          <span>Document Upload &amp; RAG Vector Ingestion</span>
        </div>

        <p className="text-xs text-slate-500">
          Upload permitted PDF, TXT, or Markdown lecture notes (or paste transcript text) to extract, chunk, embed, and store vectors in pgvector.
        </p>

        {ingestSuccess && (
          <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl flex items-center gap-2 text-xs text-emerald-800">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{ingestSuccess}</span>
          </div>
        )}

        <div className="space-y-4 text-xs">
          <div>
            <label className="font-bold text-slate-700 block mb-1">Document Title</label>
            <input
              type="text"
              placeholder="e.g. Week 3 Lecture Notes & Derivations"
              value={ingestTitle}
              onChange={(e) => setIngestTitle(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-slate-50 rounded-xl border border-slate-200 text-xs font-medium"
            />
          </div>

          <div
            onClick={() => fileInputRef.current?.click()}
            className="border-2 border-dashed border-slate-200 hover:border-amber-400 rounded-xl p-4 text-center cursor-pointer bg-slate-50/50 space-y-1"
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,.txt,.md,.markdown"
              className="hidden"
              onChange={(e) => setIngestFile(e.target.files?.[0] || null)}
            />
            <FileUp className="w-5 h-5 text-amber-600 mx-auto" />
            <p className="font-semibold text-slate-700">
              {ingestFile ? `Selected: ${ingestFile.name}` : 'Click to select PDF, TXT, or Markdown file'}
            </p>
          </div>

          <div>
            <label className="font-bold text-slate-700 block mb-1">Or Paste Transcript / Markdown Content</label>
            <textarea
              rows={4}
              placeholder="Paste lecture transcript or document text here..."
              value={ingestText}
              onChange={(e) => setIngestText(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-slate-50 rounded-xl border border-slate-200 text-xs font-medium"
            />
          </div>

          <div className="flex justify-end pt-2">
            <Button
              type="button"
              variant="primary"
              size="sm"
              icon={UploadCloud}
              isLoading={isIngesting}
              disabled={!ingestFile && !ingestText.trim()}
              onClick={handleTriggerIngestion}
            >
              Ingest &amp; Embed into Vector Index
            </Button>
          </div>
        </div>

        {documents.length > 0 && (
          <div className="pt-4 border-t border-slate-100 space-y-2">
            <h4 className="text-xs font-bold text-slate-700">Indexed Documents ({documents.length})</h4>
            <div className="space-y-1.5 max-h-48 overflow-y-auto text-xs">
              {documents.map((doc) => (
                <div key={doc.id} className="flex items-center justify-between p-2.5 rounded-lg bg-slate-50 border border-slate-100">
                  <span className="font-semibold text-slate-800 truncate">{doc.title}</span>
                  <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-emerald-100 text-emerald-800">
                    {doc.status} • {doc.ingestion_jobs?.[0]?.chunks_created ?? 0} chunks
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
