import React from 'react';
import { CodeExecutionResult } from '../../services/assignmentService';
import { CheckCircle2, XCircle, Terminal } from 'lucide-react';

interface CodeOutputProps {
  result: CodeExecutionResult | null;
  isRunning: boolean;
}

export const CodeOutput: React.FC<CodeOutputProps> = ({ result, isRunning }) => {
  if (isRunning) {
    return (
      <div className="p-4 bg-slate-900 rounded-xl border border-slate-800 text-xs text-slate-400 font-mono flex items-center gap-2 animate-pulse">
        <Terminal className="w-4 h-4 text-violet-400 animate-spin" />
        <span>Compiling & Running Test Cases...</span>
      </div>
    );
  }

  if (!result) {
    return (
      <div className="p-4 bg-slate-900 rounded-xl border border-slate-800 text-xs text-slate-500 font-mono">
        Click "Run Code" to execute test cases against mock sandbox runner.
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
            {result.isSuccess ? 'Accepted' : 'Runtime Error'}
          </span>
        </div>
        <span className="text-slate-500 text-[10px]">
          Passed {result.passedCount}/{result.totalCount} Test Cases
        </span>
      </div>

      <pre className="p-3 bg-slate-900 rounded-lg text-slate-300 overflow-x-auto text-[11px] whitespace-pre-wrap">
        {result.stdout}
      </pre>

      {result.stderr && (
        <pre className="p-3 bg-red-950/40 border border-red-800/40 rounded-lg text-red-300 text-[11px] whitespace-pre-wrap">
          {result.stderr}
        </pre>
      )}
    </div>
  );
};
