import {
  ArrowRight,
  Bot,
  FileSpreadsheet,
  GitMerge,
  GraduationCap,
  Target,
  Terminal,
} from 'lucide-react';
import { EXCEL_CHALLENGES } from '../data/excelChallenges';
import { ALL_EXCEL_TASKS } from '../data/excelCurriculum';
import { useApp } from '../state/AppContext';

export function DashboardView() {
  const {
    settings,
    overallProgressPct,
    learningLevel,
    currentPhase,
    progress,
    workbooks,
    setActiveWorkbookId,
    setActiveNav,
    recommendedChallenge,
    openChallenge,
    weakConcepts,
    domainStats,
  } = useApp();

  const totalCompletedTasks =
    progress.completedTaskIds.length + progress.completedChallengeIds.length;
  const totalExercises = ALL_EXCEL_TASKS.length + EXCEL_CHALLENGES.length;

  return (
    <div className="h-full overflow-y-auto p-6 space-y-6 bg-slate-50 dark:bg-[#0B1120]">
      {/* Hero Header */}
      <div className="p-5 rounded-lg bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="text-xs text-emerald-600 dark:text-emerald-400 font-medium">
            {learningLevel} · {currentPhase}
          </div>
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-slate-100">
            Welcome back, {settings.learnerName}
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-2xl">
            Learn Excel by doing: practice live formulas, PivotTables, Power Query ETL, and VBA automation directly inside interactive spreadsheets with real-time calculation and AI coaching.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setActiveNav('workspace')}
            className="px-4 py-2 rounded bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-medium flex items-center gap-1.5"
          >
            <FileSpreadsheet className="w-4 h-4" /> Open Excel Workspace
          </button>
          <button
            type="button"
            onClick={() => setActiveNav('mentor')}
            className="px-4 py-2 rounded border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-medium flex items-center gap-1.5"
          >
            <Bot className="w-4 h-4 text-sky-500" /> AI Excel Mentor
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 rounded-lg bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800">
          <div className="text-xs text-slate-500 dark:text-slate-400">Overall Mastery</div>
          <div className="mt-1 font-display text-2xl font-bold font-mono tabular-nums text-emerald-600 dark:text-emerald-400">
            {overallProgressPct}%
          </div>
          <div className="text-[11px] text-slate-400 mt-0.5">Across 10 Excel levels</div>
        </div>

        <div className="p-4 rounded-lg bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800">
          <div className="text-xs text-slate-500 dark:text-slate-400">Verified Tasks & Drills</div>
          <div className="mt-1 font-display text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100">
            {totalCompletedTasks} / {totalExercises}
          </div>
          <div className="text-[11px] text-slate-400 mt-0.5">Formula & workbook checked</div>
        </div>

        <div className="p-4 rounded-lg bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800">
          <div className="text-xs text-slate-500 dark:text-slate-400">Active Streak</div>
          <div className="mt-1 font-display text-2xl font-bold font-mono tabular-nums text-sky-600 dark:text-sky-400">
            {progress.streakDays} {progress.streakDays === 1 ? 'day' : 'days'}
          </div>
          <div className="text-[11px] text-slate-400 mt-0.5">
            {progress.timeSpentMinutes} mins logged
          </div>
        </div>

        <div className="p-4 rounded-lg bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800">
          <div className="text-xs text-slate-500 dark:text-slate-400">Capstone Projects</div>
          <div className="mt-1 font-display text-2xl font-bold font-mono tabular-nums text-violet-600 dark:text-violet-400">
            {progress.completedProjectIds.length} / 4
          </div>
          <div className="text-[11px] text-slate-400 mt-0.5">Job-ready analyst portfolio</div>
        </div>
      </div>

      {/* Main Two-Column Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Recommended Next Action + Sample Workbooks */}
        <div className="lg:col-span-2 space-y-5">
          <div className="p-5 rounded-lg bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-display font-semibold text-sm text-slate-900 dark:text-slate-100 flex items-center gap-2">
                <Target className="w-4 h-4 text-emerald-500" /> Recommended Next Practice
              </h2>
              <span className="text-xs text-slate-500">{recommendedChallenge.reason}</span>
            </div>
            <div className="p-4 rounded bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-4">
              <div className="space-y-1 max-w-xl">
                <div className="font-semibold text-sm text-slate-900 dark:text-slate-100">
                  {recommendedChallenge.challenge.title}
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  {recommendedChallenge.challenge.difficulty} · Functions:{' '}
                  <span className="font-mono">
                    {recommendedChallenge.challenge.functionsCovered.join(', ')}
                  </span>
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300">
                  {recommendedChallenge.challenge.prompt}
                </p>
              </div>
              <button
                type="button"
                onClick={() => openChallenge(recommendedChallenge.challenge.id)}
                className="px-4 py-2 rounded bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-medium flex items-center gap-1.5 shrink-0"
              >
                Solve in Spreadsheet <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Sample Business Workbooks */}
          <div className="p-5 rounded-lg bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-display font-semibold text-sm text-slate-900 dark:text-slate-100">
                Sample Business Workbooks
              </h2>
              <span className="text-xs text-slate-500">{workbooks.length} loaded locally</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {workbooks.slice(0, 4).map((wb) => (
                <button
                  key={wb.id}
                  type="button"
                  onClick={() => {
                    setActiveWorkbookId(wb.id);
                    setActiveNav('workspace');
                  }}
                  className="p-3.5 rounded border border-slate-200 dark:border-slate-800 hover:border-emerald-500/60 text-left space-y-1 transition-colors"
                >
                  <div className="font-semibold text-xs text-slate-900 dark:text-slate-100 flex items-center justify-between">
                    <span>{wb.name}</span>
                    <span className="text-[11px] font-mono text-slate-400">
                      {wb.sheets.length} {wb.sheets.length === 1 ? 'sheet' : 'sheets'}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-2">
                    {wb.description}
                  </p>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Right Column: Skill Snapshot & Quick Labs */}
        <div className="space-y-5">
          <div className="p-5 rounded-lg bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 space-y-3">
            <h2 className="font-display font-semibold text-sm text-slate-900 dark:text-slate-100">
              Excel Skill Breakdown
            </h2>
            <div className="space-y-2.5">
              {domainStats.slice(0, 6).map((d) => (
                <div key={d.domain} className="space-y-1 text-xs">
                  <div className="flex justify-between">
                    <span className="text-slate-700 dark:text-slate-300">{d.domain}</span>
                    <span className="font-mono tabular-nums text-slate-500">{d.pct}%</span>
                  </div>
                  <div className="h-1.5 rounded bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <div className="h-full bg-emerald-500" style={{ width: `${d.pct}%` }} />
                  </div>
                </div>
              ))}
            </div>
            {weakConcepts.length > 0 && (
              <div className="pt-2 border-t border-slate-200 dark:border-slate-800 text-[11px] text-amber-600 dark:text-amber-400">
                Focus areas needing practice: {weakConcepts.join(', ')}
              </div>
            )}
          </div>

          <div className="p-5 rounded-lg bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 space-y-2">
            <h2 className="font-display font-semibold text-sm text-slate-900 dark:text-slate-100">
              Specialized Training Labs
            </h2>
            <button
              type="button"
              onClick={() => setActiveNav('curriculum')}
              className="w-full p-2.5 rounded border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-900 flex items-center justify-between text-xs"
            >
              <span className="flex items-center gap-2">
                <GraduationCap className="w-4 h-4 text-emerald-500" /> 10-Level Curriculum
              </span>
              <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
            </button>
            <button
              type="button"
              onClick={() => setActiveNav('power-query')}
              className="w-full p-2.5 rounded border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-900 flex items-center justify-between text-xs"
            >
              <span className="flex items-center gap-2">
                <GitMerge className="w-4 h-4 text-sky-500" /> Power Query ETL Lab
              </span>
              <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
            </button>
            <button
              type="button"
              onClick={() => setActiveNav('vba-lab')}
              className="w-full p-2.5 rounded border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-900 flex items-center justify-between text-xs"
            >
              <span className="flex items-center gap-2">
                <Terminal className="w-4 h-4 text-violet-500" /> VBA Automation Lab
              </span>
              <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
            </button>
            <button
              type="button"
              onClick={() => setActiveNav('mentor')}
              className="w-full p-2.5 rounded border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-900 flex items-center justify-between text-xs"
            >
              <span className="flex items-center gap-2">
                <Bot className="w-4 h-4 text-amber-500" /> Ask AI Excel Mentor
              </span>
              <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
