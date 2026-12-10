import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Course } from '../../types';
import { courseService } from '../../services/courseService';
import { useTutorContext } from '../../hooks/useTutorContext';
import { useAuth } from '../../hooks/useAuth';
import { CourseHeader } from '../../components/courses/CourseHeader';
import { ModuleList } from '../../components/courses/ModuleList';
import { Loader } from '../../components/common/Loader';
import { ErrorState } from '../../components/common/ErrorState';
import { HelpCircle, ArrowRight, AlertCircle } from 'lucide-react';

export const CourseDetails: React.FC = () => {
  const { courseId } = useParams<{ courseId: string }>();
  const [course, setCourse] = useState<Course | null>(null);
  const [quizzes, setQuizzes] = useState<{ id: string; title: string; passingScore: number; timeLimitMinutes: number }[]>([]);
  const [isEnrolled, setIsEnrolled] = useState(false);
  const [isEnrolling, setIsEnrolling] = useState(false);
  const [enrollError, setEnrollError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const { setContext } = useTutorContext();
  const { refreshUser } = useAuth();

  useEffect(() => {
    async function loadCourse() {
      if (!courseId) return;
      setIsLoading(true);
      const [res, quizzesRes, enrolledFlag] = await Promise.all([
        courseService.getCourseById(courseId),
        courseService.getCourseQuizzes(courseId),
        courseService.isEnrolled(courseId),
      ]);
      if (res.data) {
        setCourse(res.data);
        setContext({
          contentType: 'general',
          courseId: res.data.id,
          courseTitle: res.data.title,
          provider: res.data.provider,
        });
      }
      if (quizzesRes.data) setQuizzes(quizzesRes.data);
      setIsEnrolled(enrolledFlag);
      setIsLoading(false);
    }
    loadCourse();
  }, [courseId, setContext]);

  const handleEnroll = async () => {
    if (!courseId) return;
    setIsEnrolling(true);
    setEnrollError(null);
    const res = await courseService.enrollInCourse(courseId);
    setIsEnrolling(false);
    if (res.data) {
      setIsEnrolled(true);
      await refreshUser();
    } else {
      setEnrollError(res.error || 'Could not enroll in course.');
    }
  };

  if (isLoading) return <Loader label="Loading course syllabus..." />;
  if (!course) return <ErrorState title="Course Not Found" message="The requested course does not exist." />;

  return (
    <div className="space-y-8 animate-fade-in">
      <CourseHeader
        course={course}
        isEnrolled={isEnrolled}
        isEnrolling={isEnrolling}
        onEnroll={handleEnroll}
      />

      {enrollError && (
        <div className="p-3 bg-red-50 border border-red-200 rounded-xl flex items-center gap-2 text-xs text-red-700">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{enrollError}</span>
        </div>
      )}

      <ModuleList modules={course.modules} courseId={course.id} />

      {/* Course Quizzes Section */}
      {quizzes.length > 0 && (
        <div className="space-y-4">
          <h2 className="text-lg font-bold text-slate-900 tracking-tight">Course Quizzes &amp; Checkpoints</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {quizzes.map((q) => (
              <Link
                key={q.id}
                to={`/quiz/${q.id}`}
                className="p-4 bg-white rounded-2xl border border-slate-200 hover:border-brand-300 shadow-soft-sm flex items-center justify-between transition-all group"
              >
                <div className="flex items-center gap-3">
                  <div className="p-2.5 rounded-xl bg-amber-50 text-amber-600">
                    <HelpCircle className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-slate-900 group-hover:text-brand-600">{q.title}</p>
                    <p className="text-[11px] text-slate-500">
                      Passing: {q.passingScore}% • Time Limit: {q.timeLimitMinutes} mins
                    </p>
                  </div>
                </div>
                <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-brand-600" />
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
