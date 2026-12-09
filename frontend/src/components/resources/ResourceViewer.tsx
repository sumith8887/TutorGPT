import React from 'react';
import { Resource } from '../../types';
import { Modal } from '../common/Modal';

interface ResourceViewerProps {
  resource: Resource | null;
  isOpen: boolean;
  onClose: () => void;
}

export const ResourceViewer: React.FC<ResourceViewerProps> = ({ resource, isOpen, onClose }) => {
  if (!resource) return null;

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={resource.title} maxWidth="xl">
      <div className="space-y-4">
        <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 text-xs space-y-1">
          <p className="font-bold text-slate-800">Resource Summary</p>
          <p className="text-slate-600">{resource.description}</p>
        </div>

        <div className="h-64 bg-slate-900 rounded-xl flex flex-col items-center justify-center text-slate-400 text-xs space-y-2">
          <span>PDF / Document Inline Previewer</span>
          <a
            href={resource.downloadUrl}
            download
            className="px-4 py-2 rounded-lg bg-brand-600 text-white font-bold"
          >
            Download {resource.fileSize || 'File'}
          </a>
        </div>
      </div>
    </Modal>
  );
};
