import React from 'react';
import { TestCase } from '../../types';

interface TestCasesProps {
  testCases: TestCase[];
}

export const TestCases: React.FC<TestCasesProps> = ({ testCases }) => {
  return (
    <div className="bg-slate-900 rounded-xl p-4 border border-slate-800 space-y-3 font-mono text-xs text-slate-300">
      <p className="font-bold text-slate-400 uppercase text-[10px] tracking-wider">Public Test Cases</p>
      <div className="space-y-2">
        {testCases.map((tc, idx) => (
          <div key={tc.id} className="p-3 bg-slate-950 rounded-lg border border-slate-800 space-y-1">
            <span className="text-[10px] text-brand-400 font-bold">Case {idx + 1}:</span>
            <div className="text-slate-300 truncate">Input: {tc.input}</div>
            <div className="text-emerald-400 truncate">Expected: {tc.expectedOutput}</div>
          </div>
        ))}
      </div>
    </div>
  );
};
