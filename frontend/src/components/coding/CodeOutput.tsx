import React from 'react';
import { CodeExecutionResult } from '../../services/assignmentService';
import { CheckCircle2, XCircle, Terminal, AlertTriangle } from 'lucide-react';

interface CodeOutputProps {
  result: CodeExecutionResult | null;
  isRunning: boolean;
}

export const CodeOutput: React.FC<CodeOutputProps> = ({ result, isRunning }) => {
  if (isRunning) {
    return (
      <div className="p-4 bg-slate-900 rounded-xl border border-slate-800 text-xs text-slate-400 font-mono flex items-center gap-2 animate-pulse">
        <Terminal className="w-4 h-4 text-violet-400 animate-spin" />
        <span>Submitting to isolated code execution sandbox...</span>
      </div>
    );
  }

  if (!result) {
    return (
      <div className="p-4 bg-slate-900 rounded-xl border border-slate-800 text-xs text-slate-400 font-mono">
        Click &quot;Run Code&quot; to execute your solution in the configured isolated sandbox.
      </div>
    );
  }

  if (result.isConfigBlocker) {
    return (
      <div className="p-4 bg-amber-950/90 rounded-xl border border-amber-700/60 space-y-2 font-mono text-xs text-amber-200">
        <div className="flex items-center gap-2 font-bold text-amber-300">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>Code Execution Sandbox Configuration Required</span>
        </div>
        <p className="text-[11px] leading-relaxed text-amber-100">{result.stderr}</p>
      </div>
    );
  }

  return (
    <div className="p-4 bg-slate-950 rounded-xl border border-slate-800 space-y-3 font-mono text-xs">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          {result.isSuccess ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-500" />
          ) : (
            <XCircle className="w-4 h-4 text-red-500" />
          )}
          <span className={result.isSuccess ? 'text-emerald-400 font-bold' : 'text-red-400 font-bold'}>
            {result.isSuccess ? 'Accepted' : 'Execution Failed'}
          </span>
        </div>
        <span className="text-slate-500 text-[10px]">
          Passed {result.passedCount}/{result.totalCount} Test Cases
        </span>
      </div>

      {result.stdout && (
        <pre className="p-3 bg-slate-900 rounded-lg text-slate-300 overflow-x-auto text-[11px] whitespace-pre-wrap">
          {result.stdout}
        </pre>
      )}

      {result.stderr && (
        <pre className="p-3 bg-red-950/40 border border-red-800/40 rounded-lg text-red-300 text-[11px] whitespace-pre-wrap">
          {result.stderr}
        </pre>
      )}
    </div>
  );
};
