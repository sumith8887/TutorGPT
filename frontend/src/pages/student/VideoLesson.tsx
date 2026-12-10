import React, { useEffect, useMemo, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Lesson, Course } from '../../types';
import { lessonService } from '../../services/lessonService';
import { courseService } from '../../services/courseService';
import { useTutorContext } from '../../hooks/useTutorContext';
import { VideoPlayer } from '../../components/learning/VideoPlayer';
import { VideoProgress } from '../../components/learning/VideoProgress';
import { NotesViewer } from '../../components/learning/NotesViewer';
import { TranscriptViewer } from '../../components/learning/TranscriptViewer';
import { LessonNavigation } from '../../components/learning/LessonNavigation';
import { CourseNavigation } from '../../components/learning/CourseNavigation';
import { Loader } from '../../components/common/Loader';
import { ErrorState } from '../../components/common/ErrorState';
import { FileText, Play, MessageSquareCode, AlertCircle } from 'lucide-react';

export const VideoLesson: React.FC = () => {
  const { courseId, lessonId } = useParams<{ courseId: string; lessonId: string }>();
  const navigate = useNavigate();

  const [lesson, setLesson] = useState<Lesson | null>(null);
  const [course, setCourse] = useState<Course | null>(null);
  const [activeTab, setActiveTab] = useState<'video' | 'notes' | 'transcript'>('video');
  const [isCompleted, setIsCompleted] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const { setContext } = useTutorContext();

  useEffect(() => {
    async function loadData() {
      if (!lessonId) return;
      setIsLoading(true);
      setLoadError(null);
      setSaveError(null);

      const lRes = await lessonService.getLessonById(lessonId);
      const resolvedCourseId = courseId || lRes.data?.courseId;
      const cRes = resolvedCourseId
        ? await courseService.getCourseById(resolvedCourseId)
        : { data: null, error: null, fromSupabase: false };

      if (lRes.data) {
        setLesson(lRes.data);
        setIsCompleted(Boolean(lRes.data.completed));
        const modTitle = cRes.data?.modules.find((m) => m.id === lRes.data?.moduleId)?.title;
        setContext({
          contentType: 'video',
          courseId: resolvedCourseId || lRes.data.courseId,
          courseTitle: cRes.data?.title || 'Course Lesson',
          provider: cRes.data?.provider || 'NPTEL',
          moduleId: lRes.data.moduleId,
          moduleTitle: modTitle,
          lessonId: lRes.data.id,
          lessonTitle: lRes.data.title,
          topic: lRes.data.title,
        });
      } else {
        setLoadError(lRes.error || 'Lesson could not be loaded.');
      }

      if (cRes.data) setCourse(cRes.data);
      setIsLoading(false);
    }

    loadData();
  }, [courseId, lessonId, setContext]);

  const { prevLessonId, nextLessonId } = useMemo(() => {
    if (!course || !lessonId) return { prevLessonId: null, nextLessonId: null };
    const ordered = course.modules.flatMap((m) => m.lessons);
    const idx = ordered.findIndex((l) => l.id === lessonId);
    return {
      prevLessonId: idx > 0 ? ordered[idx - 1].id : null,
      nextLessonId: idx >= 0 && idx < ordered.length - 1 ? ordered[idx + 1].id : null,
    };
  }, [course, lessonId]);

  const handleMarkComplete = async () => {
    if (!lessonId) return;
    setSaveError(null);
    const res = await lessonService.markLessonComplete(lessonId);
    if (res.data) {
      setIsCompleted(true);
    } else {
      setSaveError(res.error || 'Failed to persist lesson completion.');
    }
  };

  if (isLoading) return <Loader label="Loading lecture video & materials..." />;
  if (loadError || !lesson) {
    return <ErrorState title="Lesson Unavailable" message={loadError || 'Lesson not found.'} />;
  }

  const effectiveCourseId = course?.id || courseId || lesson.courseId;

  return (
    <div className="space-y-6 animate-fade-in">
      <CourseNavigation
        courseTitle={course?.title || 'Course'}
        courseId={effectiveCourseId}
        lessonTitle={lesson.title}
      />

      {saveError && (
        <div className="p-3 bg-red-50 border border-red-200 rounded-xl flex items-center gap-2 text-xs text-red-700">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{saveError}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-4">
          {lesson.video?.youtubeId ? (
            <VideoPlayer youtubeId={lesson.video.youtubeId} title={lesson.title} />
          ) : (
            <div className="p-8 bg-slate-900 text-slate-300 rounded-2xl text-xs text-center">
              No embedded video configured for this lesson. Review the lecture notes and transcript tabs below.
            </div>
          )}

          <VideoProgress progressPercentage={isCompleted ? 100 : 0} />

          <div className="flex items-center gap-2 border-b border-slate-200 bg-white p-2 rounded-xl">
            <button
              onClick={() => {
                setActiveTab('video');
                setContext({ contentType: 'video' });
              }}
              className={`flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold transition-all ${
                activeTab === 'video' ? 'bg-brand-600 text-white shadow-soft-sm' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <Play className="w-3.5 h-3.5" />
              <span>Overview</span>
            </button>
            <button
              onClick={() => {
                setActiveTab('notes');
                setContext({ contentType: 'notes' });
              }}
              className={`flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold transition-all ${
                activeTab === 'notes' ? 'bg-brand-600 text-white shadow-soft-sm' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <FileText className="w-3.5 h-3.5" />
              <span>Lecture Notes</span>
            </button>
            <button
              onClick={() => {
                setActiveTab('transcript');
                setContext({ contentType: 'notes' });
              }}
              className={`flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold transition-all ${
                activeTab === 'transcript' ? 'bg-brand-600 text-white shadow-soft-sm' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <MessageSquareCode className="w-3.5 h-3.5" />
              <span>Transcript</span>
            </button>
          </div>

          {activeTab === 'video' && (
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-soft-sm space-y-2">
              <h2 className="text-lg font-bold text-slate-900">{lesson.title}</h2>
              <p className="text-xs text-slate-600 leading-relaxed">{lesson.description}</p>
            </div>
          )}

          {activeTab === 'notes' && <NotesViewer note={lesson.note} />}

          {activeTab === 'transcript' && <TranscriptViewer transcript={lesson.transcript} />}
        </div>

        <div className="space-y-4">
          <LessonNavigation
            onPrevious={
              prevLessonId
                ? () => navigate(`/courses/${effectiveCourseId}/lesson/${prevLessonId}`)
                : () => navigate(`/courses/${effectiveCourseId}`)
            }
            onNext={
              nextLessonId
                ? () => navigate(`/courses/${effectiveCourseId}/lesson/${nextLessonId}`)
                : lesson.quizId
                ? () => navigate(`/quiz/${lesson.quizId}`)
                : () => navigate(`/courses/${effectiveCourseId}`)
            }
            onMarkComplete={handleMarkComplete}
            isCompleted={isCompleted}
          />
        </div>
      </div>
    </div>
  );
};
