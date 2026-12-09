import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Course } from '../../types';
import { courseService } from '../../services/courseService';
import { useTutorContext } from '../../hooks/useTutorContext';
import { CourseHeader } from '../../components/courses/CourseHeader';
import { ModuleList } from '../../components/courses/ModuleList';
import { Loader } from '../../components/common/Loader';
import { ErrorState } from '../../components/common/ErrorState';

export const CourseDetails: React.FC = () => {
  const { courseId } = useParams<{ courseId: string }>();
  const [course, setCourse] = useState<Course | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const { setContext } = useTutorContext();

  useEffect(() => {
    async function loadCourse() {
      if (!courseId) return;
      setIsLoading(true);
      const res = await courseService.getCourseById(courseId);
      if (res.data) {
        setCourse(res.data);
        setContext({
          contentType: 'general',
          courseId: res.data.id,
          courseTitle: res.data.title,
          provider: res.data.provider,
        });
      }
      setIsLoading(false);
    }
    loadCourse();
  }, [courseId, setContext]);

  if (isLoading) return <Loader label="Loading course syllabus..." />;
  if (!course) return <ErrorState title="Course Not Found" message="The requested course does not exist." />;

  return (
    <div className="space-y-8 animate-fade-in">
      <CourseHeader course={course} />
      <ModuleList modules={course.modules} courseId={course.id} />
    </div>
  );
};
