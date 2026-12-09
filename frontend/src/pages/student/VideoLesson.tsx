import React, { useEffect, useState } from 'react';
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
import { FileText, Play, MessageSquareCode } from 'lucide-react';

export const VideoLesson: React.FC = () => {
  const { courseId, lessonId } = useParams<{ courseId: string; lessonId: string }>();
  const navigate = useNavigate();

  const [lesson, setLesson] = useState<Lesson | null>(null);
  const [course, setCourse] = useState<Course | null>(null);
  const [activeTab, setActiveTab] = useState<'video' | 'notes' | 'transcript'>('video');
  const [isCompleted, setIsCompleted] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  const { setContext } = useTutorContext();

  useEffect(() => {
    async function loadData() {
      if (!lessonId) return;
      setIsLoading(true);
      const [lRes, cRes] = await Promise.all([
        lessonService.getLessonById(lessonId),
        courseId ? courseService.getCourseById(courseId) : Promise.resolve({ data: null }),
      ]);

      if (lRes.data) {
        setLesson(lRes.data);
        setIsCompleted(Boolean(lRes.data.completed));
        setContext({
          contentType: 'video',
          courseId: courseId || lRes.data.courseId,
          courseTitle: cRes.data?.title || 'Machine Learning',
          provider: cRes.data?.provider || 'NPTEL',
          moduleId: lRes.data.moduleId,
          moduleTitle: 'Module 2',
          lessonId: lRes.data.id,
          lessonTitle: lRes.data.title,
          topic: lRes.data.title,
        });
      }
      if (cRes.data) setCourse(cRes.data);
      setIsLoading(false);
    }

    loadData();
  }, [courseId, lessonId, setContext]);

  const handleMarkComplete = async () => {
    if (!lessonId) return;
    await lessonService.markLessonComplete(lessonId);
    setIsCompleted(true);
  };

  if (isLoading) return <Loader label="Loading lecture video & materials..." />;

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Breadcrumb Navigation */}
      <CourseNavigation
        courseTitle={course?.title || 'Machine Learning'}
        courseId={courseId || 'course-ml-001'}
        lessonTitle={lesson?.title}
      />

      {/* Main Video & Lesson Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: Player & Tab Content */}
        <div className="lg:col-span-2 space-y-4">
          <VideoPlayer
            youtubeId={lesson?.video?.youtubeId || 'aircAruvnKk'}
            title={lesson?.title || 'Lecture Video'}
          />

          <VideoProgress progressPercentage={isCompleted ? 100 : 45} />

          {/* Tab Navigation */}
          <div className="flex items-center gap-2 border-b border-slate-200 bg-white p-2 rounded-xl">
            <button
              onClick={() => setActiveTab('video')}
              className={`flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold transition-all ${
                activeTab === 'video' ? 'bg-brand-600 text-white shadow-soft-sm' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <Play className="w-3.5 h-3.5" />
              <span>Overview</span>
            </button>
            <button
              onClick={() => setActiveTab('notes')}
              className={`flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold transition-all ${
                activeTab === 'notes' ? 'bg-brand-600 text-white shadow-soft-sm' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <FileText className="w-3.5 h-3.5" />
              <span>Lecture Notes</span>
            </button>
            <button
              onClick={() => setActiveTab('transcript')}
              className={`flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold transition-all ${
                activeTab === 'transcript' ? 'bg-brand-600 text-white shadow-soft-sm' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <MessageSquareCode className="w-3.5 h-3.5" />
              <span>Transcript</span>
            </button>
          </div>

          {/* Active Tab Panels */}
          {activeTab === 'video' && (
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-soft-sm space-y-2">
              <h2 className="text-lg font-bold text-slate-900">{lesson?.title}</h2>
              <p className="text-xs text-slate-600 leading-relaxed">{lesson?.description}</p>
            </div>
          )}

          {activeTab === 'notes' && <NotesViewer note={lesson?.note} />}

          {activeTab === 'transcript' && <TranscriptViewer transcript={lesson?.transcript} />}
        </div>

        {/* Right Sidebar Column: Navigation & Lesson Controls */}
        <div className="space-y-4">
          <LessonNavigation
            onPrevious={() => navigate(`/courses/${courseId}/lesson/les-ml-101`)}
            onNext={() => navigate(`/quiz/quiz-ml-204`)}
            onMarkComplete={handleMarkComplete}
            isCompleted={isCompleted}
          />
        </div>
      </div>
    </div>
  );
};
