import React from 'react';
import { CodingProblem } from '../../types';
import { Lightbulb } from 'lucide-react';
import { useTutorContext } from '../../hooks/useTutorContext';

interface ProblemStatementProps {
  problem: CodingProblem;
}

export const ProblemStatement: React.FC<ProblemStatementProps> = ({ problem }) => {
  const { openTutor, setContext } = useTutorContext();

  const handleAskTutorApproach = () => {
    setContext({
      contentType: 'coding',
      problemId: problem.id,
      problemTitle: problem.title,
      topic: problem.topicTag,
    });
    openTutor();
  };

  return (
    <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-soft-sm space-y-6 overflow-y-auto">
      {/* Problem Header */}
      <div className="space-y-2 pb-4 border-b border-slate-100">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded text-[10px] font-bold bg-purple-50 text-purple-800 border border-purple-200">
              {problem.difficulty}
            </span>
            <span className="text-xs font-semibold text-slate-500">{problem.topicTag}</span>
          </div>

          <button
            onClick={handleAskTutorApproach}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-violet-50 text-violet-700 border border-violet-200 hover:bg-violet-100 text-xs font-semibold transition-colors"
          >
            <Lightbulb className="w-4 h-4 text-violet-600" />
            <span>Ask Tutor Approach</span>
          </button>
        </div>

        <h1 className="text-xl font-bold text-slate-900">{problem.title}</h1>
      </div>

      {/* Markdown Problem Description */}
      <div className="prose prose-slate max-w-none text-xs leading-relaxed space-y-3">
        <div className="whitespace-pre-wrap font-sans bg-slate-50 p-4 rounded-xl border border-slate-100">
          {problem.descriptionMarkdown}
        </div>
      </div>

      {/* Constraints */}
      <div className="space-y-2">
        <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider">Constraints</h4>
        <ul className="list-disc list-inside text-xs text-slate-600 space-y-1">
          {problem.constraints.map((c, i) => (
            <li key={i}>{c}</li>
          ))}
        </ul>
      </div>
    </div>
  );
};
