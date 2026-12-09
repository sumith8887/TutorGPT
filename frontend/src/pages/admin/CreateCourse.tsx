import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '../../components/common/Button';
import { supabase, isMockMode } from '../../lib/supabase';
import { AlertCircle, CheckCircle2 } from 'lucide-react';

export const CreateCourse: React.FC = () => {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [instructor, setInstructor] = useState('');
  const [provider, setProvider] = useState<'NPTEL' | 'SWAYAM'>('NPTEL');
  const [category, setCategory] = useState('Computer Science');
  const [level, setLevel] = useState<'Beginner' | 'Intermediate' | 'Advanced'>('Beginner');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);
    setSuccessMsg(null);

    if (isMockMode) {
      setTimeout(() => {
        setIsLoading(false);
        setSuccessMsg('Course created in mock memory successfully!');
        setTimeout(() => navigate('/admin/courses'), 1000);
      }, 500);
      return;
    }

    try {
      // 1. Insert course row into Supabase
      const { data: courseData, error: courseError } = await supabase
        .from('courses')
        .insert({
          title,
          description: description || 'NPTEL/SWAYAM Course',
          provider,
          category,
          level,
          instructor_name: instructor,
          is_published: true,
        })
        .select()
        .single();

      if (courseError || !courseData) {
        throw new Error(courseError?.message || 'Failed to create course');
      }

      // 2. Insert initial module
      const { data: moduleData } = await supabase
        .from('modules')
        .insert({
          course_id: courseData.id,
          title: 'Module 1: Introduction & Fundamentals',
          description: 'Foundational concepts and principles.',
          order_index: 1,
        })
        .select()
        .single();

      if (moduleData) {
        // 3. Insert initial lesson
        await supabase.from('lessons').insert({
          module_id: moduleData.id,
          title: 'Lesson 1: Overview and Core Formulation',
          description: 'Introductory video lecture and reading materials.',
          video_url: 'https://www.youtube.com/watch?v=kHwlB_j7Hkc',
          duration_minutes: 20,
          notes_markdown: '# Course Notes\n\nWelcome to this course.',
          transcript_text: 'Welcome to this course. Today we introduce foundational concepts.',
          order_index: 1,
        });
      }

      setIsLoading(false);
      setSuccessMsg('Course created and published successfully to Supabase!');
      setTimeout(() => navigate('/admin/courses'), 1200);
    } catch (err: any) {
      setIsLoading(false);
      setError(err.message || 'An error occurred while creating course');
    }
  };

  return (
    <div className="space-y-6 max-w-3xl animate-fade-in">
      <div className="space-y-1">
        <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">Create New Course</h1>
        <p className="text-xs text-slate-500">Add a course structure directly into the TutorGPT database.</p>
      </div>

      {error && (
        <div className="p-3 bg-red-50 border border-red-200 rounded-xl flex items-center gap-2 text-xs text-red-700">
          <AlertCircle className="w-4 h-4 text-red-500 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {successMsg && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl flex items-center gap-2 text-xs text-emerald-700">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="bg-white p-6 rounded-2xl border border-slate-200 shadow-soft-sm space-y-4">
        <div className="space-y-1">
          <label className="text-xs font-bold text-slate-700">Course Title</label>
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Machine Learning & Deep Learning Fundamentals"
            className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs"
          />
        </div>

        <div className="space-y-1">
          <label className="text-xs font-bold text-slate-700">Description</label>
          <textarea
            required
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Detailed course description..."
            className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs"
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-1">
            <label className="text-xs font-bold text-slate-700">Instructor Name</label>
            <input
              type="text"
              required
              value={instructor}
              onChange={(e) => setInstructor(e.target.value)}
              placeholder="Prof. Andrew Ng / IIT Faculty"
              className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs"
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-bold text-slate-700">Provider</label>
            <select
              value={provider}
              onChange={(e) => setProvider(e.target.value as any)}
              className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs"
            >
              <option value="NPTEL">NPTEL</option>
              <option value="SWAYAM">SWAYAM</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-1">
            <label className="text-xs font-bold text-slate-700">Category</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs"
            >
              <option value="Computer Science">Computer Science</option>
              <option value="Artificial Intelligence">Artificial Intelligence</option>
              <option value="Data Science">Data Science</option>
              <option value="Software Engineering">Software Engineering</option>
              <option value="Cybersecurity">Cybersecurity</option>
            </select>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-bold text-slate-700">Level</label>
            <select
              value={level}
              onChange={(e) => setLevel(e.target.value as any)}
              className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs"
            >
              <option value="Beginner">Beginner</option>
              <option value="Intermediate">Intermediate</option>
              <option value="Advanced">Advanced</option>
            </select>
          </div>
        </div>

        <div className="pt-2 flex justify-end gap-3">
          <Button type="button" variant="outline" onClick={() => navigate('/admin/courses')}>
            Cancel
          </Button>
          <Button type="submit" isLoading={isLoading} variant="primary">
            Save & Publish Course
          </Button>
        </div>
      </form>
    </div>
  );
};
