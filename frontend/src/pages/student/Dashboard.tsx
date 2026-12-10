import React, { useEffect, useState } from 'react';
import { useAuth } from '../../hooks/useAuth';
import { useProgress } from '../../hooks/useProgress';
import { useTutorContext } from '../../hooks/useTutorContext';
import { courseService } from '../../services/courseService';
import { assignmentService } from '../../services/assignmentService';
import { Course, Assignment } from '../../types';
import { WelcomeBanner } from '../../components/dashboard/WelcomeBanner';
import { StatsCard } from '../../components/dashboard/StatsCard';
import { CourseCard } from '../../components/dashboard/CourseCard';
import { RecentActivity } from '../../components/dashboard/RecentActivity';
import { UpcomingDeadlines } from '../../components/dashboard/UpcomingDeadlines';
import { WeakTopics } from '../../components/progress/WeakTopics';
import { EmptyState } from '../../components/common/EmptyState';
import { BookOpen, CheckSquare, Award, Flame, ArrowRight, Sparkles } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';

export const Dashboard: React.FC = () => {
  const { user } = useAuth();
  const { stats, courseProgress, weakTopics, recommendations, recentActivities, isLoading } = useProgress();
  const { setContext } = useTutorContext();
  const navigate = useNavigate();

  const [enrolledCourses, setEnrolledCourses] = useState<Course[]>([]);
  const [assignments, setAssignments] = useState<Assignment[]>([]);

  useEffect(() => {
    setContext({
      contentType: 'general',
      courseTitle: 'Dashboard Session',
      topic: 'Student Overview',
    });
  }, [setContext]);

  useEffect(() => {
    async function loadDashboardLists() {
      const [enrolledRes, assignRes] = await Promise.all([
        courseService.getEnrolledCourses(user?.enrolledCourseIds || []),
        assignmentService.getAssignments(),
      ]);
      if (enrolledRes.data) setEnrolledCourses(enrolledRes.data);
      if (assignRes.data) setAssignments(assignRes.data);
    }
    loadDashboardLists();
  }, [user?.enrolledCourseIds]);

  const progressMap = new Map(courseProgress.map((cp) => [cp.courseId, cp.progressPercentage]));

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Welcome Banner */}
      <WelcomeBanner
        studentName={user?.name || 'Student'}
        streakDays={stats?.learningStreakDays ?? user?.learningStreak ?? 0}
      />

      {/* Quick Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatsCard
          title="Enrolled Courses"
          value={isLoading ? '...' : stats?.enrolledCoursesCount ?? 0}
          subtitle="NPTEL & SWAYAM"
          icon={BookOpen}
          colorTheme="blue"
        />
        <StatsCard
          title="Completed Lessons"
          value={isLoading ? '...' : stats?.completedLessonsCount ?? 0}
          subtitle={`${stats?.overallProgressPercentage ?? 0}% overall completion`}
          icon={CheckSquare}
          colorTheme="emerald"
        />
        <StatsCard
          title="Average Quiz Score"
          value={isLoading ? '...' : `${stats?.averageScorePercentage ?? 0}%`}
          subtitle="Across submitted attempts"
          icon={Award}
          colorTheme="purple"
        />
        <StatsCard
          title="Learning Streak"
          value={isLoading ? '...' : `${stats?.learningStreakDays ?? 0} Days`}
          subtitle="Active study streak"
          icon={Flame}
          colorTheme="amber"
        />
      </div>

      {/* Continue Learning Section */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-slate-900 tracking-tight">Continue Learning</h2>
            <p className="text-xs text-slate-500">Pick up right where you left off</p>
          </div>
          <Link
            to="/courses"
            className="text-xs font-semibold text-brand-600 hover:text-brand-700 flex items-center gap-1"
          >
            <span>Explore Catalog</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {enrolledCourses.length === 0 ? (
          <EmptyState
            title="No courses enrolled yet"
            description="Browse the NPTEL & SWAYAM catalog and enroll in a course to start tracking lessons and quizzes."
            actionLabel="Browse Courses"
            onAction={() => navigate('/courses')}
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {enrolledCourses.slice(0, 4).map((c) => (
              <CourseCard
                key={c.id}
                course={c}
                progressPercentage={progressMap.get(c.id) ?? 0}
                compact
              />
            ))}
          </div>
        )}
      </div>

      {/* Personalized Recommendations */}
      {recommendations.length > 0 && (
        <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-soft-sm space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-violet-600" />
              <h3 className="text-base font-bold text-slate-900 tracking-tight">Recommended For You</h3>
            </div>
            <Link to="/progress" className="text-xs font-semibold text-brand-600 hover:text-brand-700">
              Full Analytics
            </Link>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {recommendations.slice(0, 3).map((rec) => (
              <Link
                key={rec.id}
                to={rec.targetUrl}
                className="p-4 rounded-xl border border-slate-100 bg-slate-50/70 hover:bg-slate-100 transition-colors space-y-1.5"
              >
                <span
                  className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold ${
                    rec.priority === 'High' ? 'bg-red-100 text-red-800' : 'bg-brand-100 text-brand-800'
                  }`}
                >
                  {rec.priority} Priority
                </span>
                <p className="text-xs font-bold text-slate-900">{rec.title}</p>
                <p className="text-[11px] text-slate-500 line-clamp-2">{rec.reason}</p>
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* Identified Weak Topics Alert */}
      {weakTopics.length > 0 && <WeakTopics weakTopics={weakTopics} />}

      {/* Recent Activity & Deadlines Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <RecentActivity activities={recentActivities} />
        <UpcomingDeadlines assignments={assignments} />
      </div>
    </div>
  );
};
