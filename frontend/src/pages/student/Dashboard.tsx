import React, { useEffect } from 'react';
import { useAuth } from '../../hooks/useAuth';
import { useCourses } from '../../hooks/useCourses';
import { useProgress } from '../../hooks/useProgress';
import { useTutorContext } from '../../hooks/useTutorContext';
import { WelcomeBanner } from '../../components/dashboard/WelcomeBanner';
import { StatsCard } from '../../components/dashboard/StatsCard';
import { CourseCard } from '../../components/dashboard/CourseCard';
import { RecentActivity } from '../../components/dashboard/RecentActivity';
import { UpcomingDeadlines } from '../../components/dashboard/UpcomingDeadlines';
import { WeakTopics } from '../../components/progress/WeakTopics';
import { BookOpen, CheckSquare, Award, Flame, ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';

export const Dashboard: React.FC = () => {
  const { user } = useAuth();
  const { courses } = useCourses();
  const { stats, weakTopics } = useProgress();
  const { setContext } = useTutorContext();

  useEffect(() => {
    setContext({
      contentType: 'general',
      courseTitle: 'Dashboard Session',
      topic: 'Student Overview',
    });
  }, [setContext]);

  const enrolledCourses = courses.slice(0, 2);

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Welcome Banner */}
      <WelcomeBanner
        studentName={user?.name || 'Alex Johnson'}
        streakDays={user?.learningStreak || 12}
      />

      {/* Quick Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatsCard
          title="Enrolled Courses"
          value={stats?.enrolledCoursesCount || 3}
          subtitle="NPTEL & SWAYAM"
          icon={BookOpen}
          colorTheme="blue"
        />
        <StatsCard
          title="Completed Lessons"
          value={stats?.completedLessonsCount || 23}
          subtitle="Across all modules"
          icon={CheckSquare}
          trend="+5 this week"
          colorTheme="emerald"
        />
        <StatsCard
          title="Average Quiz Score"
          value={`${stats?.averageScorePercentage || 78}%`}
          subtitle="High proficiency"
          icon={Award}
          colorTheme="purple"
        />
        <StatsCard
          title="Learning Streak"
          value={`${user?.learningStreak || 12} Days`}
          subtitle="Active daily study"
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
            <span>View All Courses</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {enrolledCourses.map((c) => (
            <CourseCard key={c.id} course={c} progressPercentage={c.id.includes('ml') ? 68 : 55} compact />
          ))}
        </div>
      </div>

      {/* Identified Weak Topics Alert */}
      {weakTopics.length > 0 && <WeakTopics weakTopics={weakTopics} />}

      {/* Recent Activity & Deadlines Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <RecentActivity />
        <UpcomingDeadlines />
      </div>
    </div>
  );
};
