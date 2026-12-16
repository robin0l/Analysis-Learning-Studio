import {
  ArrowLeftRight,
  BarChart3,
  Bot,
  Briefcase,
  ChevronLeft,
  ChevronRight,
  FileSpreadsheet,
  GitMerge,
  GraduationCap,
  Home,
  LayoutDashboard,
  Moon,
  Settings,
  Sun,
  Target,
  Terminal,
} from 'lucide-react';
import { useApp, type NavSection } from '../state/AppContext';

const NAV_ITEMS: Array<{ id: NavSection; label: string; icon: typeof LayoutDashboard }> = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'workspace', label: 'Excel Workspace', icon: FileSpreadsheet },
  { id: 'curriculum', label: 'Learn Excel', icon: GraduationCap },
  { id: 'challenges', label: 'Practice Challenges', icon: Target },
  { id: 'mentor', label: 'AI Excel Mentor', icon: Bot },
  { id: 'power-query', label: 'Power Query Lab', icon: GitMerge },
  { id: 'vba-lab', label: 'VBA Lab', icon: Terminal },
  { id: 'projects', label: 'Projects', icon: Briefcase },
  { id: 'progress', label: 'My Progress', icon: BarChart3 },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export function SidebarNav({
  collapsed,
  onToggleCollapse,
  onBackToHome,
  onSwitchToSql,
}: {
  collapsed: boolean;
  onToggleCollapse: () => void;
  onBackToHome?: () => void;
  onSwitchToSql?: () => void;
}) {
  const { activeNav, setActiveNav, settings, updateSettings, overallProgressPct } = useApp();

  return (
    <aside
      className={`h-full border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] flex flex-col justify-between transition-all shrink-0 ${
        collapsed ? 'w-16' : 'w-60'
      }`}
    >
      <div>
        {/* Brand */}
        <div className="px-3.5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-emerald-600 text-white flex items-center justify-center font-display font-bold text-sm shrink-0">
              XL
            </div>
            {!collapsed && (
              <div className="min-w-0">
                <div className="font-display font-bold text-sm text-slate-900 dark:text-slate-100 truncate">
                  Excel Studio
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                  Learn · Practice · Analyze
                </div>
              </div>
            )}
          </div>
          <button
            type="button"
            onClick={onToggleCollapse}
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="p-1 rounded text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
          >
            {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          </button>
        </div>

        {/* Studio Return / Switch Strip */}
        {(onBackToHome || onSwitchToSql) && (
          <div className="px-2 py-2 border-b border-slate-200 dark:border-slate-800 space-y-1">
            {onBackToHome && (
              <button
                type="button"
                onClick={onBackToHome}
                title="Back to Data Learning Studio"
                className="w-full px-2.5 py-1.5 rounded-md text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/70 flex items-center gap-2 transition-colors"
              >
                <Home className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                {!collapsed && <span className="truncate">Data Learning Studio</span>}
              </button>
            )}
            {onSwitchToSql && (
              <button
                type="button"
                onClick={onSwitchToSql}
                title="Switch to SQL Learning Studio"
                className="w-full px-2.5 py-1.5 rounded-md text-xs font-medium text-sky-700 dark:text-sky-300 bg-sky-500/10 hover:bg-sky-500/15 flex items-center gap-2 transition-colors"
              >
                <ArrowLeftRight className="w-3.5 h-3.5 shrink-0" />
                {!collapsed && <span className="truncate">Switch to SQL Studio</span>}
              </button>
            )}
          </div>
        )}

        {/* Navigation Links */}
        <nav className="p-2 space-y-0.5">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeNav === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveNav(item.id)}
                title={collapsed ? item.label : undefined}
                className={`w-full px-2.5 py-2 rounded-md text-xs font-medium flex items-center gap-2.5 transition-colors ${
                  active
                    ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/70 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                <Icon
                  className={`w-4 h-4 shrink-0 ${
                    active ? 'text-emerald-600 dark:text-emerald-400' : ''
                  }`}
                />
                {!collapsed && <span className="truncate">{item.label}</span>}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Footer Mastery & Theme Switch */}
      <div className="p-3 border-t border-slate-200 dark:border-slate-800 space-y-2.5">
        {!collapsed && (
          <div className="space-y-1">
            <div className="flex items-center justify-between text-[11px]">
              <span className="text-slate-500 dark:text-slate-400">Overall Mastery</span>
              <span className="font-mono font-semibold tabular-nums text-emerald-600 dark:text-emerald-400">
                {overallProgressPct}%
              </span>
            </div>
            <div className="h-1.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
              <div
                className="h-full bg-emerald-500 transition-all"
                style={{ width: `${overallProgressPct}%` }}
              />
            </div>
          </div>
        )}

        <button
          type="button"
          onClick={() =>
            updateSettings({ theme: settings.theme === 'dark' ? 'light' : 'dark' })
          }
          className="w-full px-2.5 py-1.5 rounded border border-slate-200 dark:border-slate-700 text-xs text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center gap-2"
        >
          {settings.theme === 'dark' ? (
            <>
              <Sun className="w-3.5 h-3.5 text-amber-400" />
              {!collapsed && <span>Light Theme</span>}
            </>
          ) : (
            <>
              <Moon className="w-3.5 h-3.5 text-slate-600" />
              {!collapsed && <span>Dark Theme</span>}
            </>
          )}
        </button>
      </div>
    </aside>
  );
}
