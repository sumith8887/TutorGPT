import React from 'react';

interface CodeEditorProps {
  code: string;
  onChange: (newCode: string) => void;
  language: string;
}

export const CodeEditor: React.FC<CodeEditorProps> = ({ code, onChange }) => {
  return (
    <div className="relative flex-1 bg-slate-950 rounded-2xl border border-slate-800 shadow-soft-xl overflow-hidden flex flex-col font-mono text-xs">
      <div className="px-4 py-2 bg-slate-900 border-b border-slate-800 flex items-center justify-between text-slate-400 text-[11px]">
        <span>solution.py</span>
        <span>Monaco Lightweight Editor</span>
      </div>
      <textarea
        value={code}
        onChange={(e) => onChange(e.target.value)}
        spellCheck={false}
        className="w-full flex-1 bg-transparent p-4 text-emerald-400 focus:outline-none resize-none leading-relaxed selection:bg-slate-800"
      />
    </div>
  );
};
