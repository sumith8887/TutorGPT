import React from 'react';

interface VideoProgressProps {
  progressPercentage: number;
}

export const VideoProgress: React.FC<VideoProgressProps> = ({ progressPercentage }) => {
  return (
    <div className="w-full bg-slate-200 h-1.5 rounded-full overflow-hidden">
      <div
        className="bg-brand-600 h-full transition-all duration-300"
        style={{ width: `${progressPercentage}%` }}
      />
    </div>
  );
};
