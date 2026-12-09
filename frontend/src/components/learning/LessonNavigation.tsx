import React from 'react';
import { ArrowLeft, ArrowRight, CheckCircle2 } from 'lucide-react';
import { Button } from '../common/Button';

interface LessonNavigationProps {
  onPrevious?: () => void;
  onNext?: () => void;
  onMarkComplete?: () => void;
  isCompleted?: boolean;
}

export const LessonNavigation: React.FC<LessonNavigationProps> = ({
  onPrevious,
  onNext,
  onMarkComplete,
  isCompleted = false,
}) => {
  return (
    <div className="flex flex-wrap items-center justify-between gap-4 p-4 bg-white rounded-2xl border border-slate-200 shadow-soft-sm">
      <Button onClick={onPrevious} variant="outline" size="sm" icon={ArrowLeft}>
        Previous Lesson
      </Button>

      <Button
        onClick={onMarkComplete}
        variant={isCompleted ? 'secondary' : 'primary'}
        size="sm"
        icon={CheckCircle2}
      >
        {isCompleted ? 'Completed' : 'Mark as Complete'}
      </Button>

      <Button onClick={onNext} variant="outline" size="sm" icon={ArrowRight} iconPosition="right">
        Next Lesson
      </Button>
    </div>
  );
};
