import React from 'react';

interface VideoPlayerProps {
  youtubeId: string;
  title: string;
  onEnded?: () => void;
}

export const VideoPlayer: React.FC<VideoPlayerProps> = ({ youtubeId, title }) => {
  return (
    <div className="relative w-full aspect-video rounded-2xl overflow-hidden bg-slate-950 border border-slate-800 shadow-soft-xl">
      <iframe
        className="w-full h-full"
        src={`https://www.youtube-nocookie.com/embed/${youtubeId}?rel=0&autoplay=0&enablejsapi=1`}
        title={title}
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
        allowFullScreen
      ></iframe>
    </div>
  );
};
