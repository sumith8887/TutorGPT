import React, { useState, useRef } from 'react';
import { UploadCloud, CheckCircle2, FileText, X, Award, AlertCircle } from 'lucide-react';
import { Button } from '../common/Button';
import { AssignmentSubmission } from '../../types';

interface SubmissionFormProps {
  onSubmit: (textContent: string, file?: File | null) => Promise<void>;
  isSubmitted?: boolean;
  submission?: AssignmentSubmission;
  maxPoints?: number;
  submitError?: string | null;
}

export const SubmissionForm: React.FC<SubmissionFormProps> = ({
  onSubmit,
  isSubmitted = false,
  submission,
  maxPoints = 100,
  submitError,
}) => {
  const [content, setContent] = useState(submission?.textContent || '');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if ((!content.trim() && !selectedFile) || isLoading) return;
    setIsLoading(true);
    await onSubmit(content, selectedFile);
    setIsLoading(false);
  };

  if (isSubmitted && submission) {
    return (
      <div className="bg-white border border-slate-200 p-6 rounded-2xl shadow-soft-sm space-y-4">
        <div className="bg-emerald-50 border border-emerald-200 p-4 rounded-xl text-center space-y-1.5">
          <CheckCircle2 className="w-7 h-7 text-emerald-600 mx-auto" />
          <h3 className="text-sm font-bold text-emerald-900">
            {submission.gradePoints !== undefined ? 'Assignment Graded' : 'Assignment Submitted'}
          </h3>
          <p className="text-[11px] text-emerald-700">
            Submitted on {new Date(submission.submittedAt).toLocaleString()}
          </p>
        </div>

        {submission.gradePoints !== undefined && (
          <div className="p-4 rounded-xl bg-brand-50 border border-brand-200 space-y-1">
            <div className="flex items-center justify-between text-xs font-bold text-brand-900">
              <span className="flex items-center gap-1.5">
                <Award className="w-4 h-4 text-brand-600" />
                Grade Awarded
              </span>
              <span>
                {submission.gradePoints} / {maxPoints}
              </span>
            </div>
            {submission.feedback && (
              <p className="text-xs text-slate-700 pt-1">
                <strong>Instructor Feedback:</strong> {submission.feedback}
              </p>
            )}
          </div>
        )}

        {submission.textContent && (
          <div className="space-y-1">
            <span className="text-[11px] font-bold text-slate-500 uppercase">Your Submission</span>
            <pre className="p-3 bg-slate-50 border border-slate-200 rounded-xl text-[11px] text-slate-700 whitespace-pre-wrap font-mono max-h-44 overflow-y-auto">
              {submission.textContent}
            </pre>
          </div>
        )}

        {submission.fileUrl && (
          <div className="flex items-center gap-2 p-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-700">
            <FileText className="w-4 h-4 text-brand-600 shrink-0" />
            <span className="truncate font-medium">Attached file: {submission.fileUrl}</span>
          </div>
        )}
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="bg-white p-6 rounded-2xl border border-slate-200 shadow-soft-sm space-y-4">
      <h3 className="text-sm font-bold text-slate-900">Submit Solution</h3>

      {submitError && (
        <div className="p-3 bg-red-50 border border-red-200 rounded-xl flex items-start gap-2 text-xs text-red-700">
          <AlertCircle className="w-4 h-4 text-red-500 shrink-0 mt-0.5" />
          <span>{submitError}</span>
        </div>
      )}

      <div className="space-y-1">
        <label className="text-xs font-semibold text-slate-600">Text Response / Solution Code / Notes</label>
        <textarea
          rows={5}
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder="Paste code snippet, derivation notes, or explanation..."
          className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:border-brand-500 font-mono"
        />
      </div>

      <div
        onClick={() => fileInputRef.current?.click()}
        className="border-2 border-dashed border-slate-200 hover:border-brand-400 rounded-xl p-5 text-center space-y-2 bg-slate-50/50 cursor-pointer transition-colors"
      >
        <input
          ref={fileInputRef}
          type="file"
          accept=".pdf,.zip,.txt,.py"
          className="hidden"
          onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
        />
        <UploadCloud className="w-6 h-6 text-slate-400 mx-auto" />
        {selectedFile ? (
          <div className="flex items-center justify-center gap-2 text-xs font-semibold text-brand-700">
            <FileText className="w-4 h-4" />
            <span className="truncate max-w-[200px]">{selectedFile.name}</span>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setSelectedFile(null);
              }}
              className="text-slate-400 hover:text-red-600"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <>
            <p className="text-xs text-slate-600 font-medium">Click to attach optional PDF, ZIP, TXT, or .py file</p>
            <span className="text-[10px] text-slate-400">(Max 20 MB file limit)</span>
          </>
        )}
      </div>

      <Button
        type="submit"
        isLoading={isLoading}
        disabled={!content.trim() && !selectedFile}
        variant="primary"
        className="w-full"
      >
        Submit Assignment
      </Button>
    </form>
  );
};
