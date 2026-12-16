import { useEffect, useMemo, useState } from 'react';
import { Bot, CheckCircle2, Lightbulb, Play, RotateCcw, Target } from 'lucide-react';
import {
  EXCEL_CHALLENGES,
  type ChallengeDifficulty,
} from '../data/excelChallenges';
import { evaluateWorkbookTask, type ExcelEvaluationResult } from '../excel/excelEvaluator';
import { getWorkbookSummaryForAi } from '../excel/excelEngine';
import type { WorkbookData } from '../excel/types';
import { useApp } from '../state/AppContext';
import { ExcelWorkbookEditor } from './ExcelWorkspace/ExcelWorkbookEditor';

export function PracticeChallengesView() {
  const {
    selectedChallengeId,
    setSelectedChallengeId,
    progress,
    recordChallengeAttempt,
    settings,
    sendToMentorForExcelReview,
  } = useApp();

  const [diffFilter, setDiffFilter] = useState<'All' | ChallengeDifficulty>('All');
  const filteredChallenges = useMemo(
    () =>
      diffFilter === 'All'
        ? EXCEL_CHALLENGES
        : EXCEL_CHALLENGES.filter((c) => c.difficulty === diffFilter),
    [diffFilter]
  );

  const challenge =
    EXCEL_CHALLENGES.find((c) => c.id === selectedChallengeId) || EXCEL_CHALLENGES[0];

  const [workbook, setWorkbook] = useState<WorkbookData>(() => challenge.createWorkbook());
  const [hintsShown, setHintsShown] = useState(0);
  const [showSolution, setShowSolution] = useState(false);
  const [evalResult, setEvalResult] = useState<ExcelEvaluationResult | null>(null);

  useEffect(() => {
    setWorkbook(challenge.createWorkbook());
    setHintsShown(0);
    setShowSolution(false);
    setEvalResult(null);
  }, [challenge]);

  const handleVerify = async () => {
    const res = evaluateWorkbookTask(workbook, challenge.evalSpec);
    setEvalResult(res);
    const summary = challenge.targetCells
      .map((k) => `${k}: ${String(workbook.sheets[0]?.cells[k]?.raw ?? '')}`)
      .join(' | ');
    await recordChallengeAttempt(challenge, summary, res);
  };

  return (
    <div className="h-full flex flex-col lg:flex-row bg-slate-50 dark:bg-[#0B1120] overflow-hidden">
      {/* Left Challenge Selector */}
      <div className="w-full lg:w-80 border-b lg:border-b-0 lg:border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] flex flex-col shrink-0 max-h-60 lg:max-h-none">
        <div className="p-3 border-b border-slate-200 dark:border-slate-800 space-y-2">
          <div className="font-display font-semibold text-xs text-slate-900 dark:text-slate-100 flex items-center justify-between">
            <span className="flex items-center gap-1.5">
              <Target className="w-4 h-4 text-emerald-500" /> Practice Challenges
            </span>
            <span className="font-mono text-slate-500">
              {progress.completedChallengeIds.length}/{EXCEL_CHALLENGES.length}
            </span>
          </div>
          <select
            aria-label="Filter challenge difficulty"
            value={diffFilter}
            onChange={(e) => setDiffFilter(e.target.value as 'All' | ChallengeDifficulty)}
            className="w-full px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs"
          >
            <option value="All">All Difficulties ({EXCEL_CHALLENGES.length})</option>
            <option value="Beginner">Beginner</option>
            <option value="Intermediate">Intermediate</option>
            <option value="Advanced">Advanced</option>
            <option value="Professional Challenge">Professional Challenge</option>
          </select>
        </div>

        <div className="flex-1 overflow-y-auto p-2 space-y-1">
          {filteredChallenges.map((c) => {
            const solved = progress.completedChallengeIds.includes(c.id);
            const active = c.id === challenge.id;
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => setSelectedChallengeId(c.id)}
                className={`w-full p-2.5 rounded text-left text-xs space-y-0.5 transition-colors ${
                  active
                    ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                    : 'hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300'
                }`}
              >
                <div className="flex items-center justify-between gap-2 font-medium">
                  <span className="truncate">{c.title}</span>
                  {solved && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />}
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400">
                  {c.difficulty} · {c.functionsCovered.slice(0, 3).join(', ')}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Right Interactive Spreadsheet Challenge Workspace */}
      <div className="flex-1 overflow-y-auto p-5 space-y-4">
        <div className="p-4 rounded-lg bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 space-y-3">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <div className="text-xs text-emerald-600 dark:text-emerald-400 font-medium">
                {challenge.difficulty} · Level {challenge.levelNumber} · {challenge.domain}
              </div>
              <h1 className="font-display text-lg font-bold text-slate-900 dark:text-slate-100 mt-0.5">
                {challenge.title}
              </h1>
            </div>
            <div className="flex flex-wrap gap-2 text-xs">
              <button
                type="button"
                onClick={() => setHintsShown((h) => Math.min(challenge.hints.length, h + 1))}
                className="px-3 py-1.5 rounded border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-1"
              >
                <Lightbulb className="w-3.5 h-3.5 text-amber-500" /> Hint ({hintsShown}/{challenge.hints.length})
              </button>
              <button
                type="button"
                onClick={() => setShowSolution((s) => !s)}
                className="px-3 py-1.5 rounded border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                {showSolution ? 'Hide Solution' : 'Show Solution'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setWorkbook(challenge.createWorkbook());
                  setEvalResult(null);
                }}
                className="px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-1"
              >
                <RotateCcw className="w-3.5 h-3.5" /> Reset
              </button>
              <button
                type="button"
                onClick={() =>
                  sendToMentorForExcelReview({
                    workbookName: workbook.name,
                    sheetName: workbook.sheets[0]?.name || 'Sheet1',
                    summary: getWorkbookSummaryForAi(workbook),
                    prompt: `Guide me with a hint on "${challenge.title}": ${challenge.prompt}`,
                  })
                }
                className="px-3 py-1.5 rounded border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-1"
              >
                <Bot className="w-3.5 h-3.5 text-emerald-500" /> Ask Mentor
              </button>
              <button
                type="button"
                onClick={handleVerify}
                className="px-4 py-1.5 rounded bg-emerald-600 hover:bg-emerald-500 text-white font-medium flex items-center gap-1.5"
              >
                <Play className="w-3.5 h-3.5" /> Verify Solution
              </button>
            </div>
          </div>

          <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
            {challenge.prompt}
          </p>
          <div className="text-[11px] text-slate-500 dark:text-slate-400">
            Target cells highlighted: <span className="font-mono text-amber-500">{challenge.targetCells.join(', ')}</span> · Functions:{' '}
            <span className="font-mono">{challenge.functionsCovered.join(', ')}</span>
          </div>

          {hintsShown > 0 && (
            <div className="space-y-1.5 text-xs">
              {challenge.hints.slice(0, hintsShown).map((h, i) => (
                <div key={i} className="p-2.5 rounded bg-amber-500/10 text-amber-800 dark:text-amber-200">
                  Hint {i + 1}: {h}
                </div>
              ))}
            </div>
          )}

          {showSolution && (
            <div className="p-2.5 rounded bg-slate-100 dark:bg-slate-900 font-mono text-xs text-emerald-700 dark:text-emerald-300">
              Solution: {challenge.solutionExplanation}
            </div>
          )}

          {evalResult && (
            <div
              className={`p-3.5 rounded border text-xs space-y-1.5 ${
                evalResult.passed
                  ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-800 dark:text-emerald-200'
                  : 'bg-rose-500/10 border-rose-500/30 text-rose-700 dark:text-rose-200'
              }`}
            >
              <div className="font-semibold flex flex-wrap justify-between gap-2">
                <span>
                  {evalResult.passed ? 'Challenge Passed!' : 'Not Quite Yet'} · Score:{' '}
                  {evalResult.scores.overall}/100
                </span>
                <span className="font-mono text-[11px]">
                  Values {evalResult.scores.resultCorrectness}% · Formulas {evalResult.scores.formulaLogic}% · Functions {evalResult.scores.functionMastery}%
                </span>
              </div>
              <ul className="list-disc pl-4 space-y-0.5">
                {evalResult.feedback.map((f, i) => (
                  <li key={i}>{f}</li>
                ))}
              </ul>
            </div>
          )}
        </div>

        <ExcelWorkbookEditor
          key={`${challenge.id}_${workbook.id}`}
          workbook={workbook}
          onChangeWorkbook={setWorkbook}
          highlightedCells={challenge.targetCells}
          compact
          heightClass="h-[500px]"
          showFormulaBar={settings.showFormulaBar}
          showGridlines={settings.showGridlines}
          fontSize={settings.gridFontSize}
        />
      </div>
    </div>
  );
}
