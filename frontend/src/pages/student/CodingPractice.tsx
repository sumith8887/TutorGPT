import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { CodingProblem, CodingSubmission } from '../../types';
import { assignmentService, CodeExecutionResult } from '../../services/assignmentService';
import { useTutorContext } from '../../hooks/useTutorContext';
import { ProblemStatement } from '../../components/coding/ProblemStatement';
import { CodeEditor } from '../../components/coding/CodeEditor';
import { LanguageSelector } from '../../components/coding/LanguageSelector';
import { TestCases } from '../../components/coding/TestCases';
import { CodeOutput } from '../../components/coding/CodeOutput';
import { Button } from '../../components/common/Button';
import { Loader } from '../../components/common/Loader';
import { ErrorState } from '../../components/common/ErrorState';
import { Play, RotateCcw, History, CheckCircle2, XCircle } from 'lucide-react';

export const CodingPractice: React.FC = () => {
  const { problemId } = useParams<{ problemId: string }>();
  const activeProblemId = problemId || 'problem-gd-01';
  const navigate = useNavigate();

  const [problems, setProblems] = useState<CodingProblem[]>([]);
  const [problem, setProblem] = useState<CodingProblem | null>(null);
  const [submissions, setSubmissions] = useState<CodingSubmission[]>([]);
  const [language, setLanguage] = useState<string>('python');
  const [userCode, setUserCode] = useState<string>('');
  const [executionResult, setExecutionResult] = useState<CodeExecutionResult | null>(null);
  const [isRunning, setIsRunning] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const { setContext } = useTutorContext();

  useEffect(() => {
    async function loadProblem() {
      setIsLoading(true);
      setLoadError(null);
      const [listRes, res] = await Promise.all([
        assignmentService.getCodingProblems(),
        assignmentService.getCodingProblemById(activeProblemId),
      ]);
      if (listRes.data) setProblems(listRes.data);

      if (res.data) {
        setProblem(res.data);
        setLanguage('python');
        const defaultCode = res.data.starterCode['python'] || '';
        setUserCode(defaultCode);
        setContext({
          contentType: 'coding',
          courseId: res.data.courseId,
          problemId: res.data.id,
          problemTitle: res.data.title,
          language: 'python',
          userCode: defaultCode,
        });
        const subRes = await assignmentService.getCodingSubmissions(res.data.id);
        if (subRes.data) setSubmissions(subRes.data);
      } else {
        setLoadError(res.error || 'Coding problem could not be loaded.');
      }
      setIsLoading(false);
    }

    loadProblem();
  }, [activeProblemId, setContext]);

  const handleLanguageChange = (newLang: string) => {
    setLanguage(newLang);
    const starter = problem?.starterCode[newLang] || '';
    setUserCode(starter);
    setContext({
      contentType: 'coding',
      problemId: problem?.id,
      problemTitle: problem?.title,
      language: newLang,
      userCode: starter,
    });
  };

  const handleCodeChange = (newCode: string) => {
    setUserCode(newCode);
    setContext({
      contentType: 'coding',
      problemId: problem?.id,
      problemTitle: problem?.title,
      language,
      userCode: newCode,
    });
  };

  const handleRunCode = async () => {
    if (!problem) return;
    setIsRunning(true);
    const res = await assignmentService.runCode(problem.id, language, userCode, problem.testCases);
    if (res.data) {
      setExecutionResult(res.data);
      if (!res.data.isConfigBlocker) {
        const subRes = await assignmentService.getCodingSubmissions(problem.id);
        if (subRes.data) setSubmissions(subRes.data);
      }
    } else if (res.error) {
      setExecutionResult({
        passedCount: 0,
        totalCount: problem.testCases.length,
        stdout: '',
        stderr: res.error,
        isSuccess: false,
        isConfigBlocker: true,
      });
    }
    setIsRunning(false);
  };

  if (isLoading) return <Loader label="Loading coding problem sandbox..." />;
  if (loadError || !problem) {
    return <ErrorState title="Coding Problem Unavailable" message={loadError || 'Problem not found.'} />;
  }

  return (
    <div className="space-y-4 animate-fade-in">
      {problems.length > 1 && (
        <div className="flex items-center gap-3 bg-white p-3 rounded-xl border border-slate-200 shadow-soft-sm text-xs">
          <span className="font-bold text-slate-600">Select Problem:</span>
          <select
            value={problem.id}
            onChange={(e) => navigate(`/coding/${e.target.value}`)}
            className="bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 font-semibold text-slate-800"
          >
            {problems.map((p) => (
              <option key={p.id} value={p.id}>
                {p.title} ({p.difficulty})
              </option>
            ))}
          </select>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 min-h-[600px]">
        {/* Left Pane: Problem Description & Submission History */}
        <div className="space-y-4">
          <ProblemStatement problem={problem} />

          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-soft-sm space-y-3">
            <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
              <History className="w-4 h-4 text-brand-600" />
              <span>Submission History</span>
            </h3>
            {submissions.length === 0 ? (
              <p className="text-xs text-slate-400">No code submissions recorded for this problem yet.</p>
            ) : (
              <div className="space-y-2 max-h-48 overflow-y-auto">
                {submissions.map((sub) => (
                  <div
                    key={sub.id}
                    className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 border border-slate-100 text-xs"
                  >
                    <div className="flex items-center gap-2">
                      {sub.isSuccess ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                      ) : (
                        <XCircle className="w-4 h-4 text-red-500" />
                      )}
                      <span className="font-bold uppercase text-slate-700">{sub.language}</span>
                      <span className="text-slate-500">
                        {sub.passedCount}/{sub.totalCount} passed
                      </span>
                    </div>
                    <span className="text-[10px] text-slate-400">
                      {new Date(sub.createdAt).toLocaleString()}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right Pane: Code Editor & Console Output */}
        <div className="flex flex-col space-y-4">
          <div className="flex items-center justify-between bg-white p-3 rounded-xl border border-slate-200 shadow-soft-sm">
            <LanguageSelector language={language} onChange={handleLanguageChange} />
            <div className="flex items-center gap-2">
              <Button
                onClick={() => handleCodeChange(problem.starterCode[language] || '')}
                variant="ghost"
                size="sm"
                icon={RotateCcw}
              >
                Reset
              </Button>
              <Button
                onClick={handleRunCode}
                isLoading={isRunning}
                variant="primary"
                size="sm"
                icon={Play}
              >
                Run Code
              </Button>
            </div>
          </div>

          <CodeEditor code={userCode} onChange={handleCodeChange} language={language} />

          <TestCases testCases={problem.testCases} />

          <CodeOutput result={executionResult} isRunning={isRunning} />
        </div>
      </div>
    </div>
  );
};
