import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { CodingProblem } from '../../types';
import { assignmentService, CodeExecutionResult } from '../../services/assignmentService';
import { useTutorContext } from '../../hooks/useTutorContext';
import { ProblemStatement } from '../../components/coding/ProblemStatement';
import { CodeEditor } from '../../components/coding/CodeEditor';
import { LanguageSelector } from '../../components/coding/LanguageSelector';
import { TestCases } from '../../components/coding/TestCases';
import { CodeOutput } from '../../components/coding/CodeOutput';
import { Button } from '../../components/common/Button';
import { Loader } from '../../components/common/Loader';
import { Play, RotateCcw } from 'lucide-react';

export const CodingPractice: React.FC = () => {
  const { problemId } = useParams<{ problemId: string }>();
  const activeProblemId = problemId || 'problem-gd-01';

  const [problem, setProblem] = useState<CodingProblem | null>(null);
  const [language, setLanguage] = useState<string>('python');
  const [userCode, setUserCode] = useState<string>('');
  const [executionResult, setExecutionResult] = useState<CodeExecutionResult | null>(null);
  const [isRunning, setIsRunning] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  const { setContext } = useTutorContext();

  useEffect(() => {
    async function loadProblem() {
      setIsLoading(true);
      const res = await assignmentService.getCodingProblemById(activeProblemId);
      if (res.data) {
        setProblem(res.data);
        setUserCode(res.data.starterCode['python'] || '');
        setContext({
          contentType: 'coding',
          problemId: res.data.id,
          problemTitle: res.data.title,
          language: 'python',
          userCode: res.data.starterCode['python'],
        });
      }
      setIsLoading(false);
    }

    loadProblem();
  }, [activeProblemId, setContext]);

  const handleLanguageChange = (newLang: string) => {
    setLanguage(newLang);
    if (problem && problem.starterCode[newLang]) {
      setUserCode(problem.starterCode[newLang]);
    }
  };

  const handleRunCode = async () => {
    if (!problem) return;
    setIsRunning(true);
    const res = await assignmentService.runCode(problem.id, language, userCode);
    if (res.data) {
      setExecutionResult(res.data);
    }
    setIsRunning(false);
  };

  if (isLoading || !problem) return <Loader label="Loading coding problem sandbox..." />;

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 h-[calc(100vh-140px)] min-h-[600px]">
        {/* Left Pane: Problem Description */}
        <ProblemStatement problem={problem} />

        {/* Right Pane: Code Editor & Console Output */}
        <div className="flex flex-col space-y-4">
          <div className="flex items-center justify-between bg-white p-3 rounded-xl border border-slate-200 shadow-soft-sm">
            <LanguageSelector language={language} onChange={handleLanguageChange} />
            <div className="flex items-center gap-2">
              <Button
                onClick={() => setUserCode(problem.starterCode[language] || '')}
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

          <CodeEditor code={userCode} onChange={setUserCode} language={language} />

          <TestCases testCases={problem.testCases} />

          <CodeOutput result={executionResult} isRunning={isRunning} />
        </div>
      </div>
    </div>
  );
};
