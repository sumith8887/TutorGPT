import React, { useEffect } from 'react';
import { useProgress } from '../../hooks/useProgress';
import { useTutorContext } from '../../hooks/useTutorContext';
import { OverallProgress } from '../../components/progress/OverallProgress';
import { CourseProgress } from '../../components/progress/CourseProgress';
import { TopicPerformance } from '../../components/progress/TopicPerformance';
import { WeakTopics } from '../../components/progress/WeakTopics';
import { ActivityChart } from '../../components/progress/ActivityChart';
import { Loader } from '../../components/common/Loader';
import { Sparkles, ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';

export const Progress: React.FC = () => {
  const { stats, courseProgress, topics, weakTopics, recommendations, activity, isLoading } = useProgress();
  const { setContext } = useTutorContext();

  useEffect(() => {
    setContext({
      contentType: 'progress',
      weakTopics: weakTopics.map((w) => w.topic),
      overallProgress: stats?.overallProgressPercentage ?? 0,
    });
  }, [setContext, stats, weakTopics]);

  if (isLoading) return <Loader label="Computing learning analytics & weak topics..." />;

  return (
    <div className="space-y-8 animate-fade-in">
      <div className="space-y-1">
        <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">Progress &amp; Weak-Topic Analytics</h1>
        <p className="text-xs text-slate-500">
          Personalized analytics generated from your quiz attempts, lesson completions, and study activity.
        </p>
      </div>

      {/* Overall Progress Hero */}
      <OverallProgress
        overallPercentage={stats?.overallProgressPercentage ?? 0}
        learningStreakDays={stats?.learningStreakDays ?? 0}
        averageScorePercentage={stats?.averageScorePercentage ?? 0}
      />

      {/* Identified Weak Topics Alert */}
      {weakTopics.length > 0 && <WeakTopics weakTopics={weakTopics} />}

      {/* Recommendations Card Grid */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-soft-sm space-y-4">
        <div className="flex items-center gap-2">
          <Sparkles className="w-5 h-5 text-violet-600" />
          <h3 className="text-base font-bold text-slate-900 tracking-tight">AI Recommended Actions</h3>
        </div>
        {recommendations.length === 0 ? (
          <p className="text-xs text-slate-400">
            Complete a lesson or quiz to unlock personalized study recommendations.
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {recommendations.map((rec) => (
              <div
                key={rec.id}
                className="p-4 rounded-xl border border-slate-100 bg-slate-50/50 flex flex-col justify-between space-y-3"
              >
                <div className="space-y-1">
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                      rec.priority === 'High' ? 'bg-red-100 text-red-800' : 'bg-brand-100 text-brand-800'
                    }`}
                  >
                    {rec.priority} Priority
                  </span>
                  <h4 className="text-xs font-bold text-slate-800 leading-snug">{rec.title}</h4>
                  <p className="text-[11px] text-slate-500">{rec.reason}</p>
                </div>

                <Link
                  to={rec.targetUrl}
                  className="inline-flex items-center gap-1 text-xs font-bold text-brand-600 hover:text-brand-700"
                >
                  <span>Start Review</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Activity Chart & Course Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <ActivityChart activity={activity} />
        <CourseProgress courses={courseProgress} />
      </div>

      {/* Topic Performance Grid */}
      <TopicPerformance topics={topics} />
    </div>
  );
};
