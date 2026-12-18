import React from 'react';
import { Resource } from '../../types';
import { FileText, Download, Presentation, FileCode, Layers, Eye } from 'lucide-react';

interface ResourceCardProps {
  resource: Resource;
  onPreview?: (resource: Resource) => void;
}

export const ResourceCard: React.FC<ResourceCardProps> = ({ resource, onPreview }) => {
  const getTypeIcon = () => {
    switch (resource.type) {
      case 'PDF':
        return <FileText className="w-5 h-5 text-red-500" />;
      case 'Slides':
        return <Presentation className="w-5 h-5 text-amber-500" />;
      case 'CheatSheet':
        return <FileCode className="w-5 h-5 text-emerald-500" />;
      case 'Notes':
      default:
        return <Layers className="w-5 h-5 text-brand-500" />;
    }
  };

  return (
    <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-soft-sm hover:shadow-soft-md transition-all flex flex-col justify-between space-y-4">
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-xl bg-slate-50 border border-slate-100">{getTypeIcon()}</div>
            <span className="text-[10px] font-bold uppercase text-brand-600 tracking-wider">
              {resource.provider} • {resource.type}
            </span>
          </div>
          {resource.fileSize && (
            <span className="text-[10px] font-semibold text-slate-400">{resource.fileSize}</span>
          )}
        </div>

        <h3 className="text-sm font-bold text-slate-900 leading-snug">{resource.title}</h3>
        <p className="text-xs text-slate-500 line-clamp-2 leading-relaxed">{resource.description}</p>
      </div>

      <div className="flex items-center justify-between pt-3 border-t border-slate-100 text-xs gap-2">
        <span className="text-slate-400 font-medium truncate">{resource.courseTitle}</span>
        <div className="flex items-center gap-1.5 shrink-0">
          {onPreview && (
            <button
              type="button"
              onClick={() => onPreview(resource)}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-100 text-slate-700 hover:bg-slate-200 font-semibold transition-colors"
            >
              <Eye className="w-3.5 h-3.5" />
              <span>Preview</span>
            </button>
          )}
          <a
            href={resource.downloadUrl}
            target="_blank"
            rel="noopener noreferrer"
            download
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-brand-50 text-brand-700 hover:bg-brand-100 font-bold transition-colors"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Open</span>
          </a>
        </div>
      </div>
    </div>
  );
};
