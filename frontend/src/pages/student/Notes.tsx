import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Lesson } from '../../types';
import { lessonService } from '../../services/lessonService';
import { useTutorContext } from '../../hooks/useTutorContext';
import { NotesViewer } from '../../components/learning/NotesViewer';
import { TranscriptViewer } from '../../components/learning/TranscriptViewer';
import { CourseNavigation } from '../../components/learning/CourseNavigation';
import { Loader } from '../../components/common/Loader';

export const Notes: React.FC = () => {
  const { lessonId } = useParams<{ lessonId: string }>();
  const [lesson, setLesson] = useState<Lesson | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const { setContext } = useTutorContext();

  useEffect(() => {
    async function loadNotes() {
      if (!lessonId) return;
      setIsLoading(true);
      const res = await lessonService.getLessonById(lessonId);
      if (res.data) {
        setLesson(res.data);
        setContext({
          contentType: 'notes',
          lessonId: res.data.id,
          lessonTitle: res.data.title,
          topic: res.data.title,
        });
      }
      setIsLoading(false);
    }
    loadNotes();
  }, [lessonId, setContext]);

  if (isLoading) return <Loader label="Loading reading notes..." />;

  return (
    <div className="space-y-6 animate-fade-in">
      <CourseNavigation
        courseTitle="Machine Learning & Applications"
        courseId="course-ml-001"
        lessonTitle={`${lesson?.title || 'Lesson'} - Reading Notes`}
      />

      <div className="space-y-2">
        <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">
          {lesson?.title} (Lecture Notes)
        </h1>
        <p className="text-xs text-slate-500">
          Reading time: {lesson?.note?.readingTimeMinutes || 8} mins • Verified NPTEL Curriculum
        </p>
      </div>

      <NotesViewer note={lesson?.note} />

      <TranscriptViewer transcript={lesson?.transcript} />
    </div>
  );
};
