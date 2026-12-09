import React, { useState } from 'react';
import { UploadCloud, CheckCircle2 } from 'lucide-react';
import { Button } from '../common/Button';

interface SubmissionFormProps {
  onSubmit: (textContent: string) => Promise<void>;
  isSubmitted?: boolean;
}

export const SubmissionForm: React.FC<SubmissionFormProps> = ({ onSubmit, isSubmitted = false }) => {
  const [content, setContent] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!content.trim() || isLoading) return;
    setIsLoading(true);
    await onSubmit(content);
    setIsLoading(false);
  };

  if (isSubmitted) {
    return (
      <div className="bg-emerald-50 border border-emerald-200 p-6 rounded-2xl text-center space-y-2">
        <CheckCircle2 className="w-8 h-8 text-emerald-600 mx-auto" />
        <h3 className="text-base font-bold text-emerald-900">Assignment Submitted!</h3>
        <p className="text-xs text-emerald-700">Your work has been safely received and queued for grading.</p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="bg-white p-6 rounded-2xl border border-slate-200 shadow-soft-sm space-y-4">
      <h3 className="text-sm font-bold text-slate-900">Submit Solution</h3>
      
      <div className="space-y-1">
        <label className="text-xs font-semibold text-slate-600">Text Response / Solution Code / Links</label>
        <textarea
          rows={5}
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder="Paste code snippet, derivation notes, or link to repository/notebook..."
          className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:border-brand-500 font-mono"
        />
      </div>

      <div className="border-2 border-dashed border-slate-200 rounded-xl p-6 text-center space-y-2 bg-slate-50/50">
        <UploadCloud className="w-6 h-6 text-slate-400 mx-auto" />
        <p className="text-xs text-slate-600 font-medium">Drag & drop optional PDF/ZIP notebook files here</p>
        <span className="text-[10px] text-slate-400">(Max 25 MB file limit)</span>
      </div>

      <Button type="submit" isLoading={isLoading} disabled={!content.trim()} variant="primary" className="w-full">
        Submit Assignment
      </Button>
    </form>
  );
};
