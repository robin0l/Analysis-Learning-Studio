import { BarChart3, CheckCircle2, Flame, Target } from 'lucide-react';
import { EXCEL_CHALLENGES } from '../data/excelChallenges';
import { ALL_EXCEL_LESSONS } from '../data/excelCurriculum';
import { useApp } from '../state/AppContext';

export function ProgressView() {
  const {
    progress,
    domainStats,
    topicPerformance,
    weakConcepts,
    overallProgressPct,
    learningLevel,
  } = useApp();

  const totalAttempts = progress.attempts.length;
  const passedAttempts = progress.attempts.filter((a) => a.passed).length;
  const accuracyPct = totalAttempts > 0 ? Math.round((passedAttempts / totalAttempts) * 100) : 0;

  return (
    <div className="h-full overflow-y-auto p-6 space-y-6 bg-slate-50 dark:bg-[#0B1120]">
      <div>
        <h1 className="font-display text-xl font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
          <BarChart3 className="w-5 h-5 text-emerald-500" /> My Excel Skill Progress
        </h1>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
          {learningLevel} · Detailed mastery across all 9 Excel competency domains, attempt history, and assessment scores.
        </p>
      </div>

      {/* Top Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 rounded-lg bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800">
          <div className="text-xs text-slate-500">Overall Mastery</div>
          <div className="mt-1 font-display text-2xl font-bold font-mono tabular-nums text-emerald-500">
            {overallProgressPct}%
          </div>
        </div>
        <div className="p-4 rounded-lg bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800">
          <div className="text-xs text-slate-500">Formula Accuracy</div>
          <div className="mt-1 font-display text-2xl font-bold font-mono tabular-nums">
            {accuracyPct}%
          </div>
          <div className="text-[11px] text-slate-400">
            {passedAttempts}/{totalAttempts} verified checks
          </div>
        </div>
        <div className="p-4 rounded-lg bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800">
          <div className="text-xs text-slate-500 flex items-center gap-1">
            <Flame className="w-3.5 h-3.5 text-amber-500" /> Streak & Study Time
          </div>
          <div className="mt-1 font-display text-2xl font-bold font-mono tabular-nums">
            {progress.streakDays}d · {progress.timeSpentMinutes}m
          </div>
        </div>
        <div className="p-4 rounded-lg bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800">
          <div className="text-xs text-slate-500">Lessons & Challenges</div>
          <div className="mt-1 font-display text-2xl font-bold font-mono tabular-nums">
            {progress.completedLessonIds.length}/{ALL_EXCEL_LESSONS.length} ·{' '}
            {progress.completedChallengeIds.length}/{EXCEL_CHALLENGES.length}
          </div>
        </div>
      </div>

      {/* 9-Domain Mastery Bars */}
      <div className="p-5 rounded-lg bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 space-y-4">
        <h2 className="font-display font-semibold text-sm">Mastery by Excel Skill Domain</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {domainStats.map((d) => (
            <div
              key={d.domain}
              className="p-3.5 rounded border border-slate-200 dark:border-slate-800 space-y-2 text-xs"
            >
              <div className="flex items-center justify-between font-semibold">
                <span>{d.domain}</span>
                <span className="font-mono tabular-nums text-emerald-500">{d.pct}%</span>
              </div>
              <div className="h-2 rounded bg-slate-100 dark:bg-slate-800 overflow-hidden">
                <div className="h-full bg-emerald-500" style={{ width: `${d.pct}%` }} />
              </div>
              <div className="text-[11px] text-slate-500 flex justify-between">
                <span>
                  {d.completedCount}/{d.totalCount} tasks
                </span>
                <span>{d.accuracyPct !== null ? `${d.accuracyPct}% accuracy` : 'No drills yet'}</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Weak Concepts + Assessments + Recent Attempts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="p-5 rounded-lg bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 space-y-3 text-xs">
          <h2 className="font-display font-semibold text-sm flex items-center gap-2">
            <Target className="w-4 h-4 text-amber-500" /> Weak Areas & Concept Accuracy
          </h2>
          {weakConcepts.length > 0 && (
            <div className="p-3 rounded bg-amber-500/10 text-amber-700 dark:text-amber-300">
              Recommended focus topics: {weakConcepts.join(', ')}
            </div>
          )}
          {topicPerformance.length === 0 ? (
            <div className="text-slate-400">Complete lessons or challenges to see topic analytics.</div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {topicPerformance.slice(0, 10).map((t) => (
                <div key={t.concept} className="py-2 flex items-center justify-between">
                  <span className="font-medium">{t.concept}</span>
                  <span className="font-mono tabular-nums text-slate-500">
                    {t.accuracyPct}% pass ({t.passed}/{t.attempts})
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="p-5 rounded-lg bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 space-y-3 text-xs">
          <h2 className="font-display font-semibold text-sm">
            Recent Spreadsheet Verification Attempts & Quizzes
          </h2>
          {progress.interviewScores.length > 0 && (
            <div className="space-y-1.5 pb-2 border-b border-slate-200 dark:border-slate-800">
              {progress.interviewScores.slice(0, 4).map((sc) => (
                <div key={sc.id} className="flex justify-between font-medium">
                  <span>{sc.title}</span>
                  <span className="font-mono text-emerald-500">{sc.score}%</span>
                </div>
              ))}
            </div>
          )}
          {progress.attempts.length === 0 ? (
            <div className="text-slate-400">No formula evaluations logged yet.</div>
          ) : (
            <div className="space-y-2 max-h-64 overflow-y-auto">
              {progress.attempts.slice(0, 12).map((a) => (
                <div
                  key={a.id}
                  className="p-2.5 rounded border border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <div className="font-mono truncate">{a.formulaSummary || a.taskId}</div>
                    <div className="text-[11px] text-slate-400">
                      {new Date(a.attemptedAt).toLocaleString()}
                    </div>
                  </div>
                  <span
                    className={`font-mono font-semibold shrink-0 flex items-center gap-1 ${
                      a.passed ? 'text-emerald-500' : 'text-rose-500'
                    }`}
                  >
                    {a.passed && <CheckCircle2 className="w-3.5 h-3.5" />}
                    {a.scores.overall}%
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
