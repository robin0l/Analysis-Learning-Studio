import { useEffect, useState } from 'react';
import {
  ArrowRight,
  Bot,
  Code2,
  Database,
  FileSpreadsheet,
  FolderKanban,
  GitMerge,
  GraduationCap,
  Layers,
  Loader2,
  Moon,
  Sun,
  Terminal,
  Trophy,
} from 'lucide-react';
import { AiMentorView } from './components/AiMentorView';
import { DashboardView } from './components/DashboardView';
import { ExcelWorkspaceView } from './components/ExcelWorkspace/ExcelWorkspaceView';
import { LearningPathView } from './components/LearningPathView';
import { PowerQueryLabView } from './components/PowerQueryLabView';
import { PracticeChallengesView } from './components/PracticeChallengesView';
import { ProgressView } from './components/ProgressView';
import { ProjectsView } from './components/ProjectsView';
import { SettingsView } from './components/SettingsView';
import { SidebarNav } from './components/SidebarNav';
import { VbaLabView } from './components/VbaLabView';
import { SqlStudioApp } from './sql/SqlStudioApp';
import { AppProvider, useApp } from './state/AppContext';

type ActiveStudio = 'home' | 'sql' | 'excel';

function ExcelStudioShell({
  onBackToHome,
  onSwitchToSql,
}: {
  onBackToHome: () => void;
  onSwitchToSql: () => void;
}) {
  const { ready, initError, activeNav } = useApp();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  if (initError) {
    return (
      <div className="h-screen flex items-center justify-center bg-slate-950 text-slate-100 p-6">
        <div className="max-w-md space-y-3 text-center">
          <h1 className="font-display text-lg font-semibold text-rose-400">
            Excel Learning Studio Initialization Failed
          </h1>
          <p className="text-xs text-slate-300 font-mono">{initError}</p>
          <button
            type="button"
            onClick={onBackToHome}
            className="px-4 py-2 rounded-md bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-medium"
          >
            Return to Data Learning Studio
          </button>
        </div>
      </div>
    );
  }

  if (!ready) {
    return (
      <div className="h-screen flex items-center justify-center bg-[#0B1120] text-slate-200 gap-3 text-sm">
        <Loader2 className="w-5 h-5 animate-spin text-emerald-500" />
        <span>Loading Excel Formula Engine & Sample Workbooks...</span>
      </div>
    );
  }

  return (
    <div className="h-screen w-screen flex overflow-hidden bg-slate-50 dark:bg-[#0B1120] text-slate-900 dark:text-slate-100">
      <SidebarNav
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed((c) => !c)}
        onBackToHome={onBackToHome}
        onSwitchToSql={onSwitchToSql}
      />

      <main className="flex-1 min-w-0 h-full overflow-hidden">
        {activeNav === 'dashboard' && <DashboardView />}
        {activeNav === 'workspace' && <ExcelWorkspaceView />}
        {activeNav === 'curriculum' && <LearningPathView />}
        {activeNav === 'challenges' && <PracticeChallengesView />}
        {activeNav === 'mentor' && <AiMentorView />}
        {activeNav === 'power-query' && <PowerQueryLabView />}
        {activeNav === 'vba-lab' && <VbaLabView />}
        {activeNav === 'projects' && <ProjectsView />}
        {activeNav === 'progress' && <ProgressView />}
        {activeNav === 'settings' && <SettingsView />}
      </main>
    </div>
  );
}

function DataLearningLandingPage({
  onSelectStudio,
}: {
  onSelectStudio: (studio: 'sql' | 'excel') => void;
}) {
  const [isDark, setIsDark] = useState<boolean>(() =>
    typeof document !== 'undefined' ? document.documentElement.classList.contains('dark') : true
  );

  useEffect(() => {
    const root = document.documentElement;
    if (isDark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [isDark]);

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-[#0B1120] text-slate-900 dark:text-slate-100">
      {/* Top Bar */}
      <header className="border-b border-slate-200 dark:border-slate-800/80 bg-white/80 dark:bg-[#0F172A]/85 backdrop-blur-sm">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-sky-500 to-emerald-500 text-white flex items-center justify-center shadow-xs">
              <Layers className="w-5 h-5" />
            </div>
            <div>
              <div className="font-display font-bold text-base tracking-tight text-slate-900 dark:text-slate-100">
                Data Learning Studio
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">
                SQLite WASM · HyperFormula · AI Mentors
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setIsDark((d) => !d)}
            className="px-3 py-1.5 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-2 transition-colors"
          >
            {isDark ? (
              <>
                <Sun className="w-3.5 h-3.5 text-amber-400" />
                <span>Light Mode</span>
              </>
            ) : (
              <>
                <Moon className="w-3.5 h-3.5 text-slate-600" />
                <span>Dark Mode</span>
              </>
            )}
          </button>
        </div>
      </header>

      {/* Main Hero & Studio Cards */}
      <main className="flex-1 flex flex-col justify-center max-w-6xl w-full mx-auto px-6 py-12 lg:py-16 space-y-12">
        <section className="max-w-3xl space-y-4">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] text-xs font-medium text-slate-600 dark:text-slate-300">
            <span className="w-2 h-2 rounded-full bg-sky-500" />
            <span>SQL</span>
            <span className="text-slate-400">+</span>
            <span className="w-2 h-2 rounded-full bg-emerald-500" />
            <span>Excel</span>
            <span className="text-slate-400">·</span>
            <span>Interactive Browser Labs</span>
          </div>

          <h1 className="font-display text-3xl sm:text-5xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            Data Learning Studio
          </h1>
          <p className="text-base sm:text-lg text-slate-600 dark:text-slate-300 leading-relaxed">
            Your practical learning environment for mastering SQL and Excel.
          </p>
        </section>

        {/* Two Primary Studio Cards */}
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* SQL Learning Studio Card */}
          <article className="group rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] hover:border-sky-500/60 transition-all p-6 sm:p-8 flex flex-col justify-between gap-6 shadow-xs">
            <div className="space-y-5">
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-center gap-3.5">
                  <div className="w-12 h-12 rounded-xl bg-sky-500/12 border border-sky-500/25 text-sky-600 dark:text-sky-400 flex items-center justify-center shrink-0">
                    <Database className="w-6 h-6" />
                  </div>
                  <div>
                    <h2 className="font-display text-xl font-bold text-slate-900 dark:text-slate-100">
                      SQL Learning Studio
                    </h2>
                    <div className="text-xs font-mono text-sky-600 dark:text-sky-400">
                      SQLite 3 WASM · Monaco SQL IDE
                    </div>
                  </div>
                </div>
              </div>

              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                Learn SQL from fundamentals to advanced data analysis through interactive queries,
                practical challenges and AI-powered guidance.
              </p>

              {/* SQL Environment Highlights */}
              <div className="grid grid-cols-2 gap-2.5 pt-1 text-xs text-slate-600 dark:text-slate-300">
                <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-800 flex items-center gap-2">
                  <Code2 className="w-3.5 h-3.5 text-sky-500 shrink-0" />
                  <span>Interactive SQL Editor</span>
                </div>
                <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-800 flex items-center gap-2">
                  <GraduationCap className="w-3.5 h-3.5 text-sky-500 shrink-0" />
                  <span>6-Week Analyst Plan</span>
                </div>
                <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-800 flex items-center gap-2">
                  <Trophy className="w-3.5 h-3.5 text-sky-500 shrink-0" />
                  <span>12 Graded Challenges</span>
                </div>
                <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-800 flex items-center gap-2">
                  <Bot className="w-3.5 h-3.5 text-sky-500 shrink-0" />
                  <span>AI SQL Mentor & Study Plan</span>
                </div>
              </div>
            </div>

            <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-4">
              <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                SalesDB · HRDB · MarketingDB · AutoSalesDB
              </div>
              <button
                type="button"
                onClick={() => onSelectStudio('sql')}
                className="px-5 py-2.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-sm font-medium flex items-center gap-2 shrink-0 transition-colors cursor-pointer"
              >
                <span>Start Learning SQL</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </article>

          {/* Excel Learning Studio Card */}
          <article className="group rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] hover:border-emerald-500/60 transition-all p-6 sm:p-8 flex flex-col justify-between gap-6 shadow-xs">
            <div className="space-y-5">
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-center gap-3.5">
                  <div className="w-12 h-12 rounded-xl bg-emerald-500/12 border border-emerald-500/25 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                    <FileSpreadsheet className="w-6 h-6" />
                  </div>
                  <div>
                    <h2 className="font-display text-xl font-bold text-slate-900 dark:text-slate-100">
                      Excel Learning Studio
                    </h2>
                    <div className="text-xs font-mono text-emerald-600 dark:text-emerald-400">
                      HyperFormula Grid · Pivot · PQ · VBA
                    </div>
                  </div>
                </div>
              </div>

              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                Master Excel from basic spreadsheet operations to advanced formulas, PivotTables,
                Power Query, VBA and professional data analysis.
              </p>

              {/* Excel Environment Highlights */}
              <div className="grid grid-cols-2 gap-2.5 pt-1 text-xs text-slate-600 dark:text-slate-300">
                <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-800 flex items-center gap-2">
                  <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                  <span>Live Formula Spreadsheet</span>
                </div>
                <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-800 flex items-center gap-2">
                  <GitMerge className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                  <span>Power Query ETL Lab</span>
                </div>
                <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-800 flex items-center gap-2">
                  <Terminal className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                  <span>VBA Macro Simulator</span>
                </div>
                <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-800 flex items-center gap-2">
                  <FolderKanban className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                  <span>10-Level Curriculum & AI</span>
                </div>
              </div>
            </div>

            <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-4">
              <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                Retail · HR · Marketing · Messy Customer
              </div>
              <button
                type="button"
                onClick={() => onSelectStudio('excel')}
                className="px-5 py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-medium flex items-center gap-2 shrink-0 transition-colors cursor-pointer"
              >
                <span>Start Learning Excel</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </article>
        </section>
      </main>
    </div>
  );
}

export default function App() {
  const [activeStudio, setActiveStudio] = useState<ActiveStudio>('home');

  if (activeStudio === 'sql') {
    return (
      <SqlStudioApp
        onBackToHome={() => setActiveStudio('home')}
        onSwitchToExcel={() => setActiveStudio('excel')}
      />
    );
  }

  if (activeStudio === 'excel') {
    return (
      <AppProvider>
        <ExcelStudioShell
          onBackToHome={() => setActiveStudio('home')}
          onSwitchToSql={() => setActiveStudio('sql')}
        />
      </AppProvider>
    );
  }

  return <DataLearningLandingPage onSelectStudio={(studio) => setActiveStudio(studio)} />;
}
