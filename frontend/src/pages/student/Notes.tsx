import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Lesson } from '../../types';
import { lessonService } from '../../services/lessonService';
import { courseService } from '../../services/courseService';
import { useTutorContext } from '../../hooks/useTutorContext';
import { NotesViewer } from '../../components/learning/NotesViewer';
import { TranscriptViewer } from '../../components/learning/TranscriptViewer';
import { CourseNavigation } from '../../components/learning/CourseNavigation';
import { Loader } from '../../components/common/Loader';
import { ErrorState } from '../../components/common/ErrorState';

export const Notes: React.FC = () => {
  const { lessonId } = useParams<{ lessonId: string }>();
  const [lesson, setLesson] = useState<Lesson | null>(null);
  const [courseTitle, setCourseTitle] = useState('Course Notes');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { setContext } = useTutorContext();

  useEffect(() => {
    async function loadNotes() {
      if (!lessonId) return;
      setIsLoading(true);
      setError(null);
      const res = await lessonService.getLessonById(lessonId);
      if (res.data) {
        setLesson(res.data);
        const courseRes = res.data.courseId ? await courseService.getCourseById(res.data.courseId) : null;
        if (courseRes?.data?.title) setCourseTitle(courseRes.data.title);
        setContext({
          contentType: 'notes',
          courseId: res.data.courseId,
          courseTitle: courseRes?.data?.title || 'Course Notes',
          lessonId: res.data.id,
          lessonTitle: res.data.title,
          topic: res.data.title,
        });
      } else {
        setError(res.error || 'Notes not found.');
      }
      setIsLoading(false);
    }
    loadNotes();
  }, [lessonId, setContext]);

  if (isLoading) return <Loader label="Loading reading notes..." />;
  if (error || !lesson) return <ErrorState title="Notes Unavailable" message={error || 'Lesson not found.'} />;

  return (
    <div className="space-y-6 animate-fade-in">
      <CourseNavigation
        courseTitle={courseTitle}
        courseId={lesson.courseId}
        lessonTitle={`${lesson.title} - Reading Notes`}
      />

      <div className="space-y-2">
        <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">
          {lesson.title} (Lecture Notes)
        </h1>
        <p className="text-xs text-slate-500">
          Reading time: {lesson.note?.readingTimeMinutes || 5} mins • Verified Course Curriculum
        </p>
      </div>

      <NotesViewer note={lesson.note} />

      <TranscriptViewer transcript={lesson.transcript} />
    </div>
  );
};
