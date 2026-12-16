import { useEffect, useState } from 'react';
import { Briefcase, CheckCircle2, Clock, Play, RotateCcw } from 'lucide-react';
import {
  EXCEL_PROJECTS,
  TIMED_ASSESSMENTS,
  type TimedAssessment,
} from '../data/excelProjects';
import { evaluateWorkbookTask, type ExcelEvaluationResult } from '../excel/excelEvaluator';
import type { WorkbookData } from '../excel/types';
import { useApp } from '../state/AppContext';
import { ExcelWorkbookEditor } from './ExcelWorkspace/ExcelWorkbookEditor';

export function ProjectsView() {
  const { progress, markProjectStepCompleted, recordInterviewScore, settings } = useApp();
  const [mode, setMode] = useState<'projects' | 'assessments'>('projects');
  const [selectedProjId, setSelectedProjId] = useState(EXCEL_PROJECTS[0].id);
  const project = EXCEL_PROJECTS.find((p) => p.id === selectedProjId) || EXCEL_PROJECTS[0];

  const [projWorkbook, setProjWorkbook] = useState<WorkbookData>(() => project.createWorkbook());
  const [stepResult, setStepResult] = useState<Record<string, ExcelEvaluationResult>>({});

  // Timed assessment state
  const [activeQuiz, setActiveQuiz] = useState<TimedAssessment | null>(null);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [quizSubmitted, setQuizSubmitted] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(0);

  useEffect(() => {
    setProjWorkbook(project.createWorkbook());
    setStepResult({});
  }, [project]);

  useEffect(() => {
    if (!activeQuiz || quizSubmitted || secondsLeft <= 0) return;
    const t = window.setInterval(() => {
      setSecondsLeft((s) => (s <= 1 ? 0 : s - 1));
    }, 1000);
    return () => window.clearInterval(t);
  }, [activeQuiz, quizSubmitted, secondsLeft]);

  const handleCheckProjectStep = async (stepId: string) => {
    const step = project.steps.find((s) => s.id === stepId);
    if (!step) return;
    const res = evaluateWorkbookTask(projWorkbook, step.evalSpec);
    setStepResult((prev) => ({ ...prev, [stepId]: res }));
    if (res.passed) {
      await markProjectStepCompleted(project.id, stepId, project.steps.length);
    }
  };

  const startTimedQuiz = (q: TimedAssessment) => {
    setActiveQuiz(q);
    setAnswers({});
    setQuizSubmitted(false);
    setSecondsLeft(q.durationMinutes * 60);
  };

  const submitTimedQuiz = async () => {
    if (!activeQuiz) return;
    setQuizSubmitted(true);
    let correct = 0;
    activeQuiz.questions.forEach((q) => {
      if (answers[q.id] === q.correctIndex) correct++;
    });
    const scorePct = Math.round((correct / activeQuiz.questions.length) * 100);
    await recordInterviewScore(activeQuiz.title, scorePct);
  };

  return (
    <div className="h-full overflow-y-auto p-6 space-y-6 bg-slate-50 dark:bg-[#0B1120]">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-xl font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <Briefcase className="w-5 h-5 text-emerald-500" /> Level 10 · Capstone Projects & Skill Assessments
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Build 4 portfolio-ready Excel analyst workbooks step by step, or test your speed in timed assessments.
          </p>
        </div>

        <div className="flex gap-2 text-xs">
          <button
            type="button"
            onClick={() => setMode('projects')}
            className={`px-3.5 py-1.5 rounded font-medium ${
              mode === 'projects'
                ? 'bg-emerald-600 text-white'
                : 'border border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300'
            }`}
          >
            4 Capstone Projects ({progress.completedProjectIds.length}/4)
          </button>
          <button
            type="button"
            onClick={() => setMode('assessments')}
            className={`px-3.5 py-1.5 rounded font-medium ${
              mode === 'assessments'
                ? 'bg-emerald-600 text-white'
                : 'border border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300'
            }`}
          >
            Timed Skill Assessments
          </button>
        </div>
      </div>

      {mode === 'projects' ? (
        <>
          {/* Project Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
            {EXCEL_PROJECTS.map((p) => {
              const doneSteps = progress.completedProjectSteps[p.id]?.length || 0;
              const isDone = progress.completedProjectIds.includes(p.id);
              const isSelected = p.id === project.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setSelectedProjId(p.id)}
                  className={`p-3.5 rounded-lg border text-left text-xs space-y-1.5 ${
                    isSelected
                      ? 'bg-white dark:bg-[#0F172A] border-emerald-500'
                      : 'bg-white dark:bg-[#0F172A] border-slate-200 dark:border-slate-800'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 font-semibold text-slate-900 dark:text-slate-100">
                    <span>{p.title}</span>
                    {isDone && <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />}
                  </div>
                  <div className="text-slate-500">
                    {p.roleRelevance} · {doneSteps}/{p.steps.length} steps verified
                  </div>
                </button>
              );
            })}
          </div>

          {/* Active Project Workspace & Step Verification */}
          <div className="p-5 rounded-lg bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="space-y-1">
                <h2 className="font-display font-bold text-base text-slate-900 dark:text-slate-100">
                  {project.title}
                </h2>
                <p className="text-xs text-slate-600 dark:text-slate-300">{project.businessContext}</p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setProjWorkbook(project.createWorkbook());
                  setStepResult({});
                }}
                className="px-3 py-1.5 rounded border border-slate-300 dark:border-slate-700 text-xs flex items-center gap-1"
              >
                <RotateCcw className="w-3.5 h-3.5" /> Reset Project Workbook
              </button>
            </div>

            {/* Steps Checklist */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {project.steps.map((s) => {
                const savedDone = (progress.completedProjectSteps[project.id] || []).includes(s.id);
                const res = stepResult[s.id];
                return (
                  <div
                    key={s.id}
                    className={`p-3.5 rounded border text-xs space-y-2 ${
                      savedDone || res?.passed
                        ? 'bg-emerald-500/5 border-emerald-500/40'
                        : 'bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-800'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 font-semibold">
                      <span>{s.title}</span>
                      {(savedDone || res?.passed) && (
                        <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                      )}
                    </div>
                    <p className="text-slate-600 dark:text-slate-300">{s.instruction}</p>
                    <div className="text-[11px] font-mono text-slate-500">Hint: {s.hint}</div>
                    {res && !res.passed && (
                      <div className="text-[11px] text-rose-500">{res.feedback[0]}</div>
                    )}
                    <button
                      type="button"
                      onClick={() => handleCheckProjectStep(s.id)}
                      className="px-3 py-1.5 rounded bg-emerald-600 hover:bg-emerald-500 text-white font-medium flex items-center gap-1"
                    >
                      <Play className="w-3 h-3" /> Verify Step
                    </button>
                  </div>
                );
              })}
            </div>

            <ExcelWorkbookEditor
              key={`${project.id}_${projWorkbook.id}`}
              workbook={projWorkbook}
              onChangeWorkbook={setProjWorkbook}
              compact
              heightClass="h-[520px]"
              showFormulaBar={settings.showFormulaBar}
              showGridlines={settings.showGridlines}
              fontSize={settings.gridFontSize}
            />
          </div>
        </>
      ) : (
        <div className="space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {TIMED_ASSESSMENTS.map((a) => (
              <div
                key={a.id}
                className="p-5 rounded-lg bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 space-y-3 text-xs"
              >
                <div className="flex items-center justify-between">
                  <span className="font-display font-bold text-sm">{a.title}</span>
                  <span className="font-mono text-slate-500 flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5" /> {a.durationMinutes} min
                  </span>
                </div>
                <p className="text-slate-500 dark:text-slate-400">{a.description}</p>
                <button
                  type="button"
                  onClick={() => startTimedQuiz(a)}
                  className="px-4 py-2 rounded bg-emerald-600 hover:bg-emerald-500 text-white font-medium"
                >
                  Start Timed Assessment ({a.questions.length} Questions)
                </button>
              </div>
            ))}
          </div>

          {activeQuiz && (
            <div className="p-5 rounded-lg bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 space-y-4 text-xs">
              <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
                <span className="font-display font-bold text-base">{activeQuiz.title}</span>
                <span className="font-mono text-sm font-semibold text-emerald-500">
                  {Math.floor(secondsLeft / 60)}:{String(secondsLeft % 60).padStart(2, '0')}
                </span>
              </div>

              <div className="space-y-4">
                {activeQuiz.questions.map((q, qIdx) => (
                  <div key={q.id} className="space-y-2">
                    <div className="font-semibold text-slate-800 dark:text-slate-200">
                      {qIdx + 1}. {q.prompt}
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {q.options.map((opt, oIdx) => {
                        const chosen = answers[q.id] === oIdx;
                        const isRight = oIdx === q.correctIndex;
                        return (
                          <button
                            key={oIdx}
                            type="button"
                            disabled={quizSubmitted}
                            onClick={() => setAnswers((p) => ({ ...p, [q.id]: oIdx }))}
                            className={`p-2.5 rounded border text-left ${
                              quizSubmitted
                                ? isRight
                                  ? 'bg-emerald-500/15 border-emerald-500'
                                  : chosen
                                  ? 'bg-rose-500/15 border-rose-500'
                                  : 'border-slate-200 dark:border-slate-800'
                                : chosen
                                ? 'bg-sky-500/15 border-sky-500'
                                : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-900'
                            }`}
                          >
                            {opt}
                          </button>
                        );
                      })}
                    </div>
                    {quizSubmitted && (
                      <div className="text-slate-500 dark:text-slate-400">{q.explanation}</div>
                    )}
                  </div>
                ))}
              </div>

              {!quizSubmitted && (
                <button
                  type="button"
                  onClick={submitTimedQuiz}
                  className="px-4 py-2 rounded bg-emerald-600 hover:bg-emerald-500 text-white font-medium"
                >
                  Submit Assessment
                </button>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
