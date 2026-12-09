import React from 'react';
import { Sparkles, ArrowRight, Flame } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useTutorContext } from '../../hooks/useTutorContext';

interface WelcomeBannerProps {
  studentName: string;
  streakDays: number;
}

export const WelcomeBanner: React.FC<WelcomeBannerProps> = ({ studentName, streakDays }) => {
  const { openTutor, setContext } = useTutorContext();

  const handleQuickAsk = () => {
    setContext({
      contentType: 'general',
      topic: 'Weekly Study Strategy',
    });
    openTutor();
  };

  return (
    <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-brand-900 via-brand-800 to-indigo-900 text-white p-6 sm:p-8 shadow-soft-xl border border-brand-700/50">
      {/* Subtle Background Glow Elements */}
      <div className="absolute top-0 right-0 -mt-12 -mr-12 w-64 h-64 bg-violet-500/20 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-0 left-1/3 -mb-12 w-48 h-48 bg-brand-500/20 rounded-full blur-2xl pointer-events-none" />

      <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-2 max-w-2xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 backdrop-blur-md text-brand-200 text-xs font-medium border border-white/10">
            <Flame className="w-4 h-4 text-amber-400 fill-amber-400" />
            <span>{streakDays} Day Learning Streak Active!</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
            Welcome back, {studentName}! 👋
          </h2>
          <p className="text-sm text-brand-100/90 leading-relaxed">
            You are 68% through your <strong className="text-white">Machine Learning & Applications</strong> course.
            TutorGPT recommends reviewing <span className="text-amber-300 font-semibold underline underline-offset-2">Probability Residuals</span> today.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <Link
            to="/courses/course-ml-001/lesson/les-ml-202"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white text-brand-900 hover:bg-brand-50 font-bold text-xs shadow-soft-md hover:shadow-lg transition-all"
          >
            <span>Continue Module 2</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
          <button
            onClick={handleQuickAsk}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-violet-600/80 hover:bg-violet-600 text-white font-semibold text-xs border border-violet-400/30 backdrop-blur-md transition-all shadow-soft-sm"
          >
            <Sparkles className="w-4 h-4 text-amber-300" />
            <span>Ask Tutor Strategy</span>
          </button>
        </div>
      </div>
    </div>
  );
};
