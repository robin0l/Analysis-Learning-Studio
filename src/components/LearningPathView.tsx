import { useEffect, useState } from 'react';
import {
  ArrowRight,
  Bot,
  CheckCircle2,
  GraduationCap,
  HelpCircle,
  Lightbulb,
  Play,
  RotateCcw,
} from 'lucide-react';
import { EXCEL_CURRICULUM, type ExcelLesson } from '../data/excelCurriculum';
import { evaluateWorkbookTask, type ExcelEvaluationResult } from '../excel/excelEvaluator';
import { getWorkbookSummaryForAi } from '../excel/excelEngine';
import type { WorkbookData } from '../excel/types';
import { useApp } from '../state/AppContext';
import { ExcelWorkbookEditor } from './ExcelWorkspace/ExcelWorkbookEditor';

export function LearningPathView() {
  const {
    selectedCurriculumLevel,
    setSelectedCurriculumLevel,
    progress,
    markLessonReviewed,
    recordLessonTaskAttempt,
    setActiveNav,
    settings,
    sendToMentorForExcelReview,
  } = useApp();

  const level =
    EXCEL_CURRICULUM.find((m) => m.levelNumber === selectedCurriculumLevel) ||
    EXCEL_CURRICULUM[0];

  const [selectedLessonId, setSelectedLessonId] = useState<string>(level.lessons[0]?.id || '');
  const lesson: ExcelLesson =
    level.lessons.find((l) => l.id === selectedLessonId) || level.lessons[0];

  const [quizChoice, setQuizChoice] = useState<number | null>(null);
  const [taskWorkbook, setTaskWorkbook] = useState<WorkbookData | null>(
    lesson.task ? lesson.task.createWorkbook() : null
  );
  const [hintsShown, setHintsShown] = useState(0);
  const [showSolution, setShowSolution] = useState(false);
  const [evalResult, setEvalResult] = useState<ExcelEvaluationResult | null>(null);

  useEffect(() => {
    const first = level.lessons[0];
    if (first && !level.lessons.some((l) => l.id === selectedLessonId)) {
      setSelectedLessonId(first.id);
    }
  }, [level, selectedLessonId]);

  useEffect(() => {
    setQuizChoice(null);
    setHintsShown(0);
    setShowSolution(false);
    setEvalResult(null);
    setTaskWorkbook(lesson.task ? lesson.task.createWorkbook() : null);
  }, [lesson]);

  const handleCheckTask = async () => {
    if (!lesson.task || !taskWorkbook) return;
    const res = evaluateWorkbookTask(taskWorkbook, lesson.task.evalSpec);
    setEvalResult(res);
    const summary = lesson.task.targetCells
      .map((k) => `${k}: ${String(taskWorkbook.sheets[0]?.cells[k]?.raw ?? '')}`)
      .join(' | ');
    await recordLessonTaskAttempt(lesson.task, lesson.id, summary, res);
  };

  return (
    <div className="h-full flex flex-col lg:flex-row bg-slate-50 dark:bg-[#0B1120] overflow-hidden">
      {/* Left 10-Level Navigator */}
      <div className="w-full lg:w-72 border-b lg:border-b-0 lg:border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] overflow-y-auto p-3 space-y-2 shrink-0 max-h-56 lg:max-h-none">
        <div className="px-2 py-1 text-xs font-display font-semibold text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
          <GraduationCap className="w-4 h-4 text-emerald-500" /> 10-Level Curriculum
        </div>
        {EXCEL_CURRICULUM.map((lvl) => {
          const isSelected = lvl.levelNumber === level.levelNumber;
          const allDone = lvl.lessons.every((l) => progress.completedLessonIds.includes(l.id));
          return (
            <div key={lvl.id} className="space-y-1">
              <button
                type="button"
                onClick={() => {
                  setSelectedCurriculumLevel(lvl.levelNumber);
                  setSelectedLessonId(lvl.lessons[0]?.id || '');
                }}
                className={`w-full px-2.5 py-2 rounded text-left text-xs font-medium flex items-center justify-between gap-2 ${
                  isSelected
                    ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                    : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                <span className="truncate">{lvl.title}</span>
                {allDone && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />}
              </button>

              {isSelected && (
                <div className="pl-3 space-y-0.5">
                  {lvl.lessons.map((ls) => {
                    const lsDone = progress.completedLessonIds.includes(ls.id);
                    return (
                      <button
                        key={ls.id}
                        type="button"
                        onClick={() => setSelectedLessonId(ls.id)}
                        className={`w-full px-2.5 py-1.5 rounded text-left text-[11px] flex items-center justify-between gap-1.5 ${
                          ls.id === lesson.id
                            ? 'bg-slate-100 dark:bg-slate-800 font-semibold text-slate-900 dark:text-slate-100'
                            : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                        }`}
                      >
                        <span className="truncate">{ls.title}</span>
                        {lsDone && <CheckCircle2 className="w-3 h-3 text-emerald-500 shrink-0" />}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Main Lesson Content + Embedded Interactive Spreadsheet */}
      <div className="flex-1 overflow-y-auto p-5 space-y-5">
        <div className="p-5 rounded-lg bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="text-xs text-emerald-600 dark:text-emerald-400 font-medium">
                {level.title} · {lesson.domain} · {lesson.estimatedMinutes} min
              </div>
              <h1 className="font-display text-lg font-bold text-slate-900 dark:text-slate-100 mt-0.5">
                {lesson.title}
              </h1>
            </div>
            <button
              type="button"
              onClick={() => markLessonReviewed(lesson.id)}
              className="px-3 py-1.5 rounded border border-slate-300 dark:border-slate-700 text-xs hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-1.5"
            >
              <CheckCircle2
                className={`w-3.5 h-3.5 ${
                  progress.completedLessonIds.includes(lesson.id)
                    ? 'text-emerald-500'
                    : 'text-slate-400'
                }`}
              />
              {progress.completedLessonIds.includes(lesson.id) ? 'Completed' : 'Mark Read'}
            </button>
          </div>

          <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
            {lesson.summary}
          </p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs pt-1">
            <div className="p-3 rounded bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-1">
              <div className="font-semibold text-slate-800 dark:text-slate-200">Key Concepts</div>
              <ul className="list-disc pl-4 space-y-1 text-slate-600 dark:text-slate-400">
                {lesson.keyTakeaways.map((k, i) => (
                  <li key={i}>{k}</li>
                ))}
              </ul>
            </div>
            <div className="p-3 rounded bg-amber-500/5 border border-amber-500/20 space-y-1">
              <div className="font-semibold text-amber-700 dark:text-amber-300">
                Common Analyst Pitfalls
              </div>
              <ul className="list-disc pl-4 space-y-1 text-slate-600 dark:text-slate-400">
                {lesson.pitfalls.map((p, i) => (
                  <li key={i}>{p}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        {/* Concept Check Quiz */}
        <div className="p-5 rounded-lg bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 space-y-3 text-xs">
          <div className="font-display font-semibold text-sm flex items-center gap-2">
            <HelpCircle className="w-4 h-4 text-sky-500" /> Quick Concept Check
          </div>
          <p className="font-medium text-slate-800 dark:text-slate-200">
            {lesson.checkQuestion.prompt}
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {lesson.checkQuestion.options.map((opt, idx) => {
              const picked = quizChoice === idx;
              const isCorrect = idx === lesson.checkQuestion.correctIndex;
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setQuizChoice(idx)}
                  className={`p-2.5 rounded border text-left transition-colors ${
                    picked
                      ? isCorrect
                        ? 'bg-emerald-500/15 border-emerald-500 text-emerald-700 dark:text-emerald-300'
                        : 'bg-rose-500/15 border-rose-500 text-rose-600 dark:text-rose-300'
                      : 'border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800'
                  }`}
                >
                  {opt}
                </button>
              );
            })}
          </div>
          {quizChoice !== null && (
            <div className="text-slate-600 dark:text-slate-300 pt-1">
              {lesson.checkQuestion.explanation}
            </div>
          )}
        </div>

        {/* Interactive Lab Redirect (Levels 7, 8, 10) */}
        {lesson.labRedirect && (
          <div className="p-5 rounded-lg bg-white dark:bg-[#0F172A] border border-emerald-500/40 flex flex-wrap items-center justify-between gap-3">
            <div className="text-xs space-y-1">
              <div className="font-display font-semibold text-sm text-slate-900 dark:text-slate-100">
                Hands-On Interactive Lab
              </div>
              <p className="text-slate-500 dark:text-slate-400">
                Practice this module in its dedicated interactive simulator environment.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setActiveNav(lesson.labRedirect!.nav)}
              className="px-4 py-2 rounded bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-medium flex items-center gap-1.5"
            >
              {lesson.labRedirect.label} <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Practical Embedded Spreadsheet Task */}
        {lesson.task && taskWorkbook && (
          <div className="p-5 rounded-lg bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="space-y-1">
                <div className="font-display font-semibold text-sm text-slate-900 dark:text-slate-100">
                  Practical Exercise · {lesson.task.title}
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300">{lesson.task.prompt}</p>
                <div className="text-[11px] text-amber-600 dark:text-amber-400">
                  Target cells highlighted in amber: <span className="font-mono">{lesson.task.targetCells.join(', ')}</span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 text-xs">
                <button
                  type="button"
                  onClick={() => setHintsShown((h) => Math.min(lesson.task!.hints.length, h + 1))}
                  className="px-3 py-1.5 rounded border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-1"
                >
                  <Lightbulb className="w-3.5 h-3.5 text-amber-500" /> Hint ({hintsShown}/{lesson.task.hints.length})
                </button>
                <button
                  type="button"
                  onClick={() => setShowSolution((s) => !s)}
                  className="px-3 py-1.5 rounded border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  {showSolution ? 'Hide Solution' : 'Solution'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setTaskWorkbook(lesson.task!.createWorkbook());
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
                      workbookName: taskWorkbook.name,
                      sheetName: taskWorkbook.sheets[0]?.name || 'Sheet1',
                      summary: getWorkbookSummaryForAi(taskWorkbook),
                      prompt: `I need a hint on lesson "${lesson.task!.title}": ${lesson.task!.prompt}`,
                    })
                  }
                  className="px-3 py-1.5 rounded border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-1"
                >
                  <Bot className="w-3.5 h-3.5 text-emerald-500" /> Ask AI Mentor
                </button>
                <button
                  type="button"
                  onClick={handleCheckTask}
                  className="px-4 py-1.5 rounded bg-emerald-600 hover:bg-emerald-500 text-white font-medium flex items-center gap-1.5"
                >
                  <Play className="w-3.5 h-3.5" /> Verify & Grade
                </button>
              </div>
            </div>

            {hintsShown > 0 && (
              <div className="space-y-1.5 text-xs">
                {lesson.task.hints.slice(0, hintsShown).map((h, i) => (
                  <div key={i} className="p-2.5 rounded bg-amber-500/10 text-amber-800 dark:text-amber-200">
                    Hint {i + 1}: {h}
                  </div>
                ))}
              </div>
            )}

            {showSolution && (
              <div className="p-2.5 rounded bg-slate-100 dark:bg-slate-900 font-mono text-xs text-emerald-700 dark:text-emerald-300">
                Reference Solution: {lesson.task.solutionNote}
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
                <div className="font-semibold flex items-center justify-between">
                  <span>
                    {evalResult.passed ? 'Passed Verification' : 'Needs Revision'} · Overall Score:{' '}
                    {evalResult.scores.overall}/100
                  </span>
                  <span className="font-mono text-[11px]">
                    Result {evalResult.scores.resultCorrectness}% · Formula {evalResult.scores.formulaLogic}%
                  </span>
                </div>
                <ul className="list-disc pl-4 space-y-0.5">
                  {evalResult.feedback.map((f, i) => (
                    <li key={i}>{f}</li>
                  ))}
                </ul>
              </div>
            )}

            <ExcelWorkbookEditor
              key={`${lesson.id}_${taskWorkbook.id}`}
              workbook={taskWorkbook}
              onChangeWorkbook={setTaskWorkbook}
              highlightedCells={lesson.task.targetCells}
              compact
              heightClass="h-[460px]"
              showFormulaBar={settings.showFormulaBar}
              showGridlines={settings.showGridlines}
              fontSize={settings.gridFontSize}
            />
          </div>
        )}
      </div>
    </div>
  );
}
