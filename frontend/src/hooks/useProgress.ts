import { useState, useEffect } from 'react';
import { CourseProgress, TopicPerformance, WeakTopic, Recommendation, ActivityDay } from '../types';
import { progressService, StudentDashboardStats } from '../services/progressService';

export function useProgress() {
  const [stats, setStats] = useState<StudentDashboardStats | null>(null);
  const [courseProgress, setCourseProgress] = useState<CourseProgress[]>([]);
  const [topics, setTopics] = useState<TopicPerformance[]>([]);
  const [weakTopics, setWeakTopics] = useState<WeakTopic[]>([]);
  const [recommendations, setRecommendations] = useState<Recommendation[]>([]);
  const [activity, setActivity] = useState<ActivityDay[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  useEffect(() => {
    async function loadProgressData() {
      setIsLoading(true);
      const [statsRes, progressRes, topicsRes, weakRes, recRes, actRes] = await Promise.all([
        progressService.getDashboardStats(),
        progressService.getCourseProgresses(),
        progressService.getTopicPerformances(),
        progressService.getWeakTopics(),
        progressService.getRecommendations(),
        progressService.getActivityHistory(),
      ]);

      if (statsRes.data) setStats(statsRes.data);
      if (progressRes.data) setCourseProgress(progressRes.data);
      if (topicsRes.data) setTopics(topicsRes.data);
      if (weakRes.data) setWeakTopics(weakRes.data);
      if (recRes.data) setRecommendations(recRes.data);
      if (actRes.data) setActivity(actRes.data);
      setIsLoading(false);
    }

    loadProgressData();
  }, []);

  return {
    stats,
    courseProgress,
    topics,
    weakTopics,
    recommendations,
    activity,
    isLoading,
  };
}
