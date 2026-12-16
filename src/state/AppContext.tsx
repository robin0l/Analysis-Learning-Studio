import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { EXCEL_CHALLENGES, type ExcelPracticeChallenge } from '../data/excelChallenges';
import {
  ALL_EXCEL_LESSONS,
  ALL_EXCEL_TASKS,
  EXCEL_CURRICULUM,
  type ExcelTaskItem,
} from '../data/excelCurriculum';
import { EXCEL_PROJECTS } from '../data/excelProjects';
import { indexedDbStore } from '../db/indexedDbStore';
import { getWorkbookSummaryForAi } from '../excel/excelEngine';
import type { ExcelEvaluationResult } from '../excel/excelEvaluator';
import { createSampleWorkbooks } from '../excel/sampleWorkbooks';
import type {
  ChatMessage,
  ExerciseAttempt,
  LearningProgressState,
  MentorConversation,
  SkillDomain,
  WorkbookData,
  WorkspaceSettings,
} from '../excel/types';

export type NavSection =
  | 'dashboard'
  | 'workspace'
  | 'curriculum'
  | 'challenges'
  | 'mentor'
  | 'power-query'
  | 'vba-lab'
  | 'projects'
  | 'progress'
  | 'settings';

export interface DomainMasteryStat {
  domain: SkillDomain;
  completedCount: number;
  totalCount: number;
  pct: number;
  accuracyPct: number | null;
}

export interface TopicPerformance {
  concept: string;
  attempts: number;
  passed: number;
  failed: number;
  accuracyPct: number;
  averageScore: number;
}

const ALL_SKILL_DOMAINS: SkillDomain[] = [
  'Excel Fundamentals',
  'Essential Formulas',
  'Data Cleaning',
  'Lookup Functions',
  'PivotTables',
  'Data Visualization',
  'Power Query',
  'VBA Automation',
  'Data Analysis',
];

interface AppContextValue {
  ready: boolean;
  initError: string | null;
  activeNav: NavSection;
  setActiveNav: (nav: NavSection) => void;
  workbooks: WorkbookData[];
  activeWorkbook: WorkbookData | null;
  setActiveWorkbookId: (id: string) => void;
  updateWorkbook: (next: WorkbookData) => void;
  createBlankWorkbook: (name: string, description: string) => Promise<WorkbookData>;
  addImportedWorkbook: (wb: WorkbookData) => Promise<void>;
  deleteWorkbook: (id: string) => Promise<void>;
  resetSampleWorkbooks: () => Promise<void>;
  progress: LearningProgressState;
  markLessonReviewed: (lessonId: string) => Promise<void>;
  recordLessonTaskAttempt: (
    task: ExcelTaskItem,
    lessonId: string,
    formulaSummary: string,
    evaluation: ExcelEvaluationResult
  ) => Promise<void>;
  recordChallengeAttempt: (
    challenge: ExcelPracticeChallenge,
    formulaSummary: string,
    evaluation: ExcelEvaluationResult
  ) => Promise<void>;
  markProjectStepCompleted: (
    projectId: string,
    stepId: string,
    totalSteps: number
  ) => Promise<void>;
  markPqTaskCompleted: (taskId: string) => Promise<void>;
  markVbaTaskCompleted: (taskId: string) => Promise<void>;
  recordInterviewScore: (title: string, score: number) => Promise<void>;
  resetLearningProgress: () => Promise<void>;
  selectedCurriculumLevel: number;
  setSelectedCurriculumLevel: (lvl: number) => void;
  openLevelInCurriculum: (lvl: number) => void;
  selectedChallengeId: string;
  setSelectedChallengeId: (id: string) => void;
  openChallenge: (id: string) => void;
  domainStats: DomainMasteryStat[];
  topicPerformance: TopicPerformance[];
  weakConcepts: string[];
  recommendedChallenge: { challenge: ExcelPracticeChallenge; reason: string };
  learningLevel: string;
  currentPhase: string;
  overallProgressPct: number;
  conversations: MentorConversation[];
  activeConversationId: string | null;
  setActiveConversationId: (id: string | null) => void;
  createConversation: (title?: string) => MentorConversation;
  appendMessageToConversation: (convId: string, message: ChatMessage) => Promise<void>;
  deleteConversation: (convId: string) => Promise<void>;
  settings: WorkspaceSettings;
  updateSettings: (patch: Partial<WorkspaceSettings>) => Promise<void>;
  sendToMentorForExcelReview: (payload: {
    workbookName: string;
    sheetName: string;
    cellKey?: string;
    formula?: string;
    summary?: string;
    prompt?: string;
  }) => void;
  pendingMentorPrefill: {
    workbookName: string;
    sheetName: string;
    cellKey?: string;
    formula?: string;
    summary?: string;
    prompt?: string;
  } | null;
  clearPendingMentorPrefill: () => void;
  buildAiContextPayload: () => Record<string, unknown>;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [initError, setInitError] = useState<string | null>(null);
  const [activeNav, setActiveNav] = useState<NavSection>('dashboard');
  const [workbooks, setWorkbooks] = useState<WorkbookData[]>([]);
  const [activeWorkbookId, setActiveWorkbookId] = useState<string>('wb_retail_sales');
  const [selectedCurriculumLevel, setSelectedCurriculumLevel] = useState<number>(1);
  const [selectedChallengeId, setSelectedChallengeId] = useState<string>(EXCEL_CHALLENGES[0].id);

  const [progress, setProgress] = useState<LearningProgressState>({
    completedLessonIds: [],
    completedTaskIds: [],
    reviewedLessonIds: [],
    completedChallengeIds: [],
    completedProjectIds: [],
    completedProjectSteps: {},
    completedPqTaskIds: [],
    completedVbaTaskIds: [],
    attempts: [],
    timeSpentMinutes: 0,
    streakDays: 1,
    lastActiveDate: new Date().toISOString().slice(0, 10),
    activityDates: [new Date().toISOString().slice(0, 10)],
    interviewScores: [],
  });
  const [conversations, setConversations] = useState<MentorConversation[]>([]);
  const [activeConversationId, setActiveConversationId] = useState<string | null>(null);
  const [settings, setSettings] = useState<WorkspaceSettings>({
    theme: 'dark',
    gridFontSize: 13,
    showFormulaBar: true,
    showGridlines: true,
    educationalMode: true,
    learnerName: 'Analyst Learner',
    targetRole: 'Data / BI Analyst',
  });
  const [pendingMentorPrefill, setPendingMentorPrefill] =
    useState<AppContextValue['pendingMentorPrefill']>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        let loadedWbs = await indexedDbStore.listWorkbooks();
        if (loadedWbs.length === 0) {
          loadedWbs = createSampleWorkbooks();
          await Promise.all(loadedWbs.map((w) => indexedDbStore.saveWorkbook(w)));
        }

        const bundle = await indexedDbStore.loadWorkspaceBundle();
        if (cancelled) return;

        const today = new Date().toISOString().slice(0, 10);
        const updatedProgress = { ...bundle.progress };
        if (updatedProgress.lastActiveDate !== today) {
          const prevDate = new Date(`${updatedProgress.lastActiveDate}T00:00:00Z`);
          const currDate = new Date(`${today}T00:00:00Z`);
          const diffDays = Math.round(
            (currDate.getTime() - prevDate.getTime()) / (1000 * 60 * 60 * 24)
          );
          updatedProgress.streakDays = diffDays === 1 ? updatedProgress.streakDays + 1 : 1;
          updatedProgress.lastActiveDate = today;
          if (!updatedProgress.activityDates.includes(today)) {
            updatedProgress.activityDates = [...updatedProgress.activityDates.slice(-29), today];
          }
          await indexedDbStore.setStateValue('learning_progress', updatedProgress);
        }

        setWorkbooks(loadedWbs);
        setActiveWorkbookId(loadedWbs[0]?.id || '');
        setProgress(updatedProgress);
        setConversations(bundle.conversations);
        if (bundle.conversations.length > 0) {
          setActiveConversationId(bundle.conversations[0].id);
        }
        setSettings(bundle.settings);
        setReady(true);
      } catch (err) {
        if (!cancelled) {
          setInitError(err instanceof Error ? err.message : String(err));
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  // Track study minutes gently every 60s
  useEffect(() => {
    if (!ready) return;
    const timer = window.setInterval(() => {
      setProgress((prev) => {
        const next = { ...prev, timeSpentMinutes: (prev.timeSpentMinutes || 0) + 1 };
        void indexedDbStore.setStateValue('learning_progress', next);
        return next;
      });
    }, 60000);
    return () => window.clearInterval(timer);
  }, [ready]);

  // Sync theme class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (settings.theme === 'dark') root.classList.add('dark');
    else root.classList.remove('dark');
  }, [settings.theme]);

  const activeWorkbook = useMemo(
    () => workbooks.find((w) => w.id === activeWorkbookId) || workbooks[0] || null,
    [activeWorkbookId, workbooks]
  );

  const updateWorkbook = useCallback((next: WorkbookData) => {
    setWorkbooks((prev) => prev.map((w) => (w.id === next.id ? next : w)));
    void indexedDbStore.saveWorkbook(next);
  }, []);

  const createBlankWorkbook = useCallback(async (name: string, description: string) => {
    const now = new Date().toISOString();
    const sheetId = `sh_${Date.now()}`;
    const wb: WorkbookData = {
      id: `wb_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
      name,
      description,
      isSample: false,
      activeSheetId: sheetId,
      sheets: [
        {
          id: sheetId,
          name: 'Sheet1',
          cells: {
            A1: { raw: 'Column1', style: { bold: true, bgColor: '#065F46', fontColor: '#ECFDF5' } },
            B1: { raw: 'Column2', style: { bold: true, bgColor: '#065F46', fontColor: '#ECFDF5' } },
            C1: { raw: 'Column3', style: { bold: true, bgColor: '#065F46', fontColor: '#ECFDF5' } },
          },
          colWidths: {},
          rowHeights: {},
          hiddenCols: [],
          hiddenRows: [],
          merges: [],
          freezeRow: 1,
          freezeCol: 0,
          conditionalFormats: [],
          validations: [],
        },
      ],
      tables: [],
      charts: [],
      pivots: [],
      createdAt: now,
      updatedAt: now,
    };
    await indexedDbStore.saveWorkbook(wb);
    setWorkbooks((prev) => [wb, ...prev]);
    setActiveWorkbookId(wb.id);
    return wb;
  }, []);

  const addImportedWorkbook = useCallback(async (wb: WorkbookData) => {
    await indexedDbStore.saveWorkbook(wb);
    setWorkbooks((prev) => [wb, ...prev]);
    setActiveWorkbookId(wb.id);
  }, []);

  const deleteWorkbook = useCallback(
    async (id: string) => {
      await indexedDbStore.deleteWorkbook(id);
      setWorkbooks((prev) => {
        const next = prev.filter((w) => w.id !== id);
        if (activeWorkbookId === id && next[0]) {
          setActiveWorkbookId(next[0].id);
        }
        return next;
      });
    },
    [activeWorkbookId]
  );

  const resetSampleWorkbooks = useCallback(async () => {
    const samples = createSampleWorkbooks();
    await Promise.all(samples.map((s) => indexedDbStore.saveWorkbook(s)));
    setWorkbooks((prev) => {
      const sampleIds = new Set(samples.map((s) => s.id));
      const customs = prev.filter((w) => !sampleIds.has(w.id));
      return [...samples, ...customs];
    });
    setActiveWorkbookId(samples[0].id);
  }, []);

  const markLessonReviewed = useCallback(async (lessonId: string) => {
    setProgress((prev) => {
      const rev = new Set(prev.reviewedLessonIds);
      rev.add(lessonId);
      const lesson = ALL_EXCEL_LESSONS.find((l) => l.id === lessonId);
      const completedLessons = new Set(prev.completedLessonIds);
      if (lesson && !lesson.task) {
        completedLessons.add(lessonId);
      }
      const next: LearningProgressState = {
        ...prev,
        reviewedLessonIds: Array.from(rev),
        completedLessonIds: Array.from(completedLessons),
      };
      void indexedDbStore.setStateValue('learning_progress', next);
      return next;
    });
  }, []);

  const recordLessonTaskAttempt = useCallback(
    async (
      task: ExcelTaskItem,
      lessonId: string,
      formulaSummary: string,
      evaluation: ExcelEvaluationResult
    ) => {
      const attempt: ExerciseAttempt = {
        id: `att_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
        taskId: task.id,
        workbookId: `lesson_${lessonId}`,
        formulaSummary,
        passed: evaluation.passed,
        scores: evaluation.scores,
        feedback: evaluation.feedback,
        attemptedAt: new Date().toISOString(),
      };
      setProgress((prev) => {
        const tasks = new Set(prev.completedTaskIds);
        const lessons = new Set(prev.completedLessonIds);
        const reviewed = new Set(prev.reviewedLessonIds);
        reviewed.add(lessonId);
        if (evaluation.passed) {
          tasks.add(task.id);
          lessons.add(lessonId);
        }
        const next: LearningProgressState = {
          ...prev,
          completedTaskIds: Array.from(tasks),
          completedLessonIds: Array.from(lessons),
          reviewedLessonIds: Array.from(reviewed),
          attempts: [attempt, ...prev.attempts].slice(0, 200),
        };
        void indexedDbStore.setStateValue('learning_progress', next);
        return next;
      });
    },
    []
  );

  const recordChallengeAttempt = useCallback(
    async (
      challenge: ExcelPracticeChallenge,
      formulaSummary: string,
      evaluation: ExcelEvaluationResult
    ) => {
      const attempt: ExerciseAttempt = {
        id: `att_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
        taskId: challenge.id,
        workbookId: `challenge_${challenge.id}`,
        formulaSummary,
        passed: evaluation.passed,
        scores: evaluation.scores,
        feedback: evaluation.feedback,
        attemptedAt: new Date().toISOString(),
      };
      setProgress((prev) => {
        const chals = new Set(prev.completedChallengeIds);
        if (evaluation.passed) chals.add(challenge.id);
        const next: LearningProgressState = {
          ...prev,
          completedChallengeIds: Array.from(chals),
          attempts: [attempt, ...prev.attempts].slice(0, 200),
        };
        void indexedDbStore.setStateValue('learning_progress', next);
        return next;
      });
    },
    []
  );

  const markProjectStepCompleted = useCallback(
    async (projectId: string, stepId: string, totalSteps: number) => {
      setProgress((prev) => {
        const steps = new Set(prev.completedProjectSteps[projectId] || []);
        steps.add(stepId);
        const updatedSteps = Array.from(steps);
        const projs = new Set(prev.completedProjectIds);
        if (updatedSteps.length >= totalSteps) projs.add(projectId);
        const next: LearningProgressState = {
          ...prev,
          completedProjectSteps: {
            ...prev.completedProjectSteps,
            [projectId]: updatedSteps,
          },
          completedProjectIds: Array.from(projs),
        };
        void indexedDbStore.setStateValue('learning_progress', next);
        return next;
      });
    },
    []
  );

  const markPqTaskCompleted = useCallback(async (taskId: string) => {
    setProgress((prev) => {
      const set = new Set(prev.completedPqTaskIds);
      set.add(taskId);
      const next = { ...prev, completedPqTaskIds: Array.from(set) };
      void indexedDbStore.setStateValue('learning_progress', next);
      return next;
    });
  }, []);

  const markVbaTaskCompleted = useCallback(async (taskId: string) => {
    setProgress((prev) => {
      const set = new Set(prev.completedVbaTaskIds);
      set.add(taskId);
      const next = { ...prev, completedVbaTaskIds: Array.from(set) };
      void indexedDbStore.setStateValue('learning_progress', next);
      return next;
    });
  }, []);

  const recordInterviewScore = useCallback(async (title: string, score: number) => {
    setProgress((prev) => {
      const entry = {
        id: `iv_${Date.now()}`,
        title,
        score: Math.max(0, Math.min(100, Math.round(score))),
        date: new Date().toISOString(),
      };
      const next = { ...prev, interviewScores: [entry, ...prev.interviewScores].slice(0, 50) };
      void indexedDbStore.setStateValue('learning_progress', next);
      return next;
    });
  }, []);

  const resetLearningProgress = useCallback(async () => {
    const today = new Date().toISOString().slice(0, 10);
    const fresh: LearningProgressState = {
      completedLessonIds: [],
      completedTaskIds: [],
      reviewedLessonIds: [],
      completedChallengeIds: [],
      completedProjectIds: [],
      completedProjectSteps: {},
      completedPqTaskIds: [],
      completedVbaTaskIds: [],
      attempts: [],
      timeSpentMinutes: 0,
      streakDays: 1,
      lastActiveDate: today,
      activityDates: [today],
      interviewScores: [],
    };
    setProgress(fresh);
    await indexedDbStore.setStateValue('learning_progress', fresh);
  }, []);

  const openLevelInCurriculum = useCallback((lvl: number) => {
    setSelectedCurriculumLevel(lvl);
    setActiveNav('curriculum');
  }, []);

  const openChallenge = useCallback((id: string) => {
    setSelectedChallengeId(id);
    setActiveNav('challenges');
  }, []);

  const createConversation = useCallback((title = 'Excel Mentoring Session'): MentorConversation => {
    const now = new Date().toISOString();
    const conv: MentorConversation = {
      id: `conv_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
      title,
      messages: [],
      createdAt: now,
      updatedAt: now,
    };
    setConversations((prev) => {
      const next = [conv, ...prev];
      void indexedDbStore.setStateValue('mentor_conversations', next);
      return next;
    });
    setActiveConversationId(conv.id);
    return conv;
  }, []);

  const appendMessageToConversation = useCallback(async (convId: string, message: ChatMessage) => {
    setConversations((prev) => {
      const next = prev.map((c) => {
        if (c.id !== convId) return c;
        const nextTitle =
          c.messages.length === 0 && message.role === 'user'
            ? message.content.slice(0, 40) + (message.content.length > 40 ? '...' : '')
            : c.title;
        return {
          ...c,
          title: nextTitle,
          messages: [...c.messages, message],
          updatedAt: new Date().toISOString(),
        };
      });
      void indexedDbStore.setStateValue('mentor_conversations', next);
      return next;
    });
  }, []);

  const deleteConversation = useCallback(
    async (convId: string) => {
      setConversations((prev) => {
        const next = prev.filter((c) => c.id !== convId);
        void indexedDbStore.setStateValue('mentor_conversations', next);
        if (activeConversationId === convId) setActiveConversationId(next[0]?.id ?? null);
        return next;
      });
    },
    [activeConversationId]
  );

  const updateSettings = useCallback(async (patch: Partial<WorkspaceSettings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch };
      void indexedDbStore.setStateValue('workspace_settings', next);
      return next;
    });
  }, []);

  const sendToMentorForExcelReview = useCallback(
    (payload: NonNullable<AppContextValue['pendingMentorPrefill']>) => {
      setPendingMentorPrefill(payload);
      setActiveNav('mentor');
    },
    []
  );

  const clearPendingMentorPrefill = useCallback(() => {
    setPendingMentorPrefill(null);
  }, []);

  const overallProgressPct = useMemo(() => {
    const totalItems =
      ALL_EXCEL_TASKS.length + EXCEL_CHALLENGES.length + EXCEL_PROJECTS.length + 6; // +3 PQ + 3 VBA
    const done =
      progress.completedTaskIds.length +
      progress.completedChallengeIds.length +
      progress.completedProjectIds.length +
      progress.completedPqTaskIds.length +
      progress.completedVbaTaskIds.length;
    return totalItems === 0 ? 0 : Math.min(100, Math.round((done / totalItems) * 100));
  }, [progress]);

  const learningLevel = useMemo(() => {
    if (overallProgressPct >= 80) return 'Job-Ready Excel Data Analyst';
    if (overallProgressPct >= 45) return 'Intermediate Excel Analyst';
    if (overallProgressPct >= 15) return 'Developing Excel Practitioner';
    return 'Foundational Excel Learner';
  }, [overallProgressPct]);

  const currentPhase = useMemo(() => {
    const doneLessons = new Set(progress.completedLessonIds);
    for (const lvl of EXCEL_CURRICULUM) {
      if (lvl.lessons.some((l) => !doneLessons.has(l.id))) {
        return lvl.title;
      }
    }
    return 'Level 10 — Job-Ready Capstone Mastery';
  }, [progress.completedLessonIds]);

  const topicPerformance: TopicPerformance[] = useMemo(() => {
    const stats = new Map<
      string,
      { attempts: number; passed: number; failed: number; scoreSum: number }
    >();
    for (const att of progress.attempts) {
      const ch = EXCEL_CHALLENGES.find((c) => c.id === att.taskId);
      const lesson = ALL_EXCEL_LESSONS.find((l) => l.task?.id === att.taskId);
      const concepts = ch ? [ch.domain, ...ch.functionsCovered] : lesson ? [lesson.domain] : [];
      for (const concept of concepts) {
        const cur = stats.get(concept) || { attempts: 0, passed: 0, failed: 0, scoreSum: 0 };
        cur.attempts += 1;
        if (att.passed) cur.passed += 1;
        else cur.failed += 1;
        cur.scoreSum += att.scores.overall;
        stats.set(concept, cur);
      }
    }
    return Array.from(stats.entries())
      .map(([concept, s]) => ({
        concept,
        attempts: s.attempts,
        passed: s.passed,
        failed: s.failed,
        accuracyPct: Math.round((s.passed / s.attempts) * 100),
        averageScore: Math.round(s.scoreSum / s.attempts),
      }))
      .sort((a, b) => a.accuracyPct - b.accuracyPct || b.failed - a.failed);
  }, [progress.attempts]);

  const weakConcepts = useMemo(
    () =>
      topicPerformance
        .filter((t) => t.failed > 0 && t.accuracyPct < 80)
        .slice(0, 6)
        .map((t) => t.concept),
    [topicPerformance]
  );

  const domainStats: DomainMasteryStat[] = useMemo(() => {
    return ALL_SKILL_DOMAINS.map((domain) => {
      const chals = EXCEL_CHALLENGES.filter((c) => c.domain === domain);
      const tasks = ALL_EXCEL_LESSONS.filter((l) => l.domain === domain && l.task);
      const pqExtra = domain === 'Power Query' ? 3 : 0;
      const vbaExtra = domain === 'VBA Automation' ? 3 : 0;

      const totalCount = chals.length + tasks.length + pqExtra + vbaExtra;
      const completedCount =
        chals.filter((c) => progress.completedChallengeIds.includes(c.id)).length +
        tasks.filter((l) => l.task && progress.completedTaskIds.includes(l.task.id)).length +
        (domain === 'Power Query' ? progress.completedPqTaskIds.length : 0) +
        (domain === 'VBA Automation' ? progress.completedVbaTaskIds.length : 0);

      const perf = topicPerformance.find((t) => t.concept === domain);
      return {
        domain,
        completedCount,
        totalCount: Math.max(1, totalCount),
        pct: Math.min(100, Math.round((completedCount / Math.max(1, totalCount)) * 100)),
        accuracyPct: perf ? perf.accuracyPct : null,
      };
    });
  }, [progress, topicPerformance]);

  const recommendedChallenge = useMemo(() => {
    const solved = new Set(progress.completedChallengeIds);
    const unsolved = EXCEL_CHALLENGES.filter((c) => !solved.has(c.id));
    if (weakConcepts.length > 0 && unsolved.length > 0) {
      const match = unsolved.find(
        (c) =>
          weakConcepts.includes(c.domain) ||
          c.functionsCovered.some((f) => weakConcepts.includes(f))
      );
      if (match) {
        return { challenge: match, reason: `Reinforces weak area: ${weakConcepts[0]}` };
      }
    }
    const next = unsolved[0] || EXCEL_CHALLENGES[0];
    return {
      challenge: next,
      reason: `Level ${next.levelNumber} · ${next.domain}`,
    };
  }, [progress.completedChallengeIds, weakConcepts]);

  const buildAiContextPayload = useCallback(() => {
    const recent = progress.attempts.slice(0, 20);
    const recentAccuracy =
      recent.length > 0
        ? Math.round((recent.filter((a) => a.passed).length / recent.length) * 100)
        : null;
    const activeSheet =
      activeWorkbook?.sheets.find((s) => s.id === activeWorkbook.activeSheetId) ||
      activeWorkbook?.sheets[0];

    return {
      learningLevel,
      currentPhase,
      completedTopics: progress.completedLessonIds,
      weakAreas: weakConcepts,
      recentAccuracy,
      completedChallengesCount: progress.completedChallengeIds.length,
      totalChallengesCount: EXCEL_CHALLENGES.length,
      streakDays: progress.streakDays,
      availableWorkbooks: workbooks.map((w) => w.name),
      activeWorkbook: activeWorkbook?.name,
      activeSheet: activeSheet?.name,
      workbookSummary: activeWorkbook ? getWorkbookSummaryForAi(activeWorkbook) : undefined,
    };
  }, [activeWorkbook, currentPhase, learningLevel, progress, weakConcepts, workbooks]);

  return (
    <AppContext.Provider
      value={{
        ready,
        initError,
        activeNav,
        setActiveNav,
        workbooks,
        activeWorkbook,
        setActiveWorkbookId,
        updateWorkbook,
        createBlankWorkbook,
        addImportedWorkbook,
        deleteWorkbook,
        resetSampleWorkbooks,
        progress,
        markLessonReviewed,
        recordLessonTaskAttempt,
        recordChallengeAttempt,
        markProjectStepCompleted,
        markPqTaskCompleted,
        markVbaTaskCompleted,
        recordInterviewScore,
        resetLearningProgress,
        selectedCurriculumLevel,
        setSelectedCurriculumLevel,
        openLevelInCurriculum,
        selectedChallengeId,
        setSelectedChallengeId,
        openChallenge,
        domainStats,
        topicPerformance,
        weakConcepts,
        recommendedChallenge,
        learningLevel,
        currentPhase,
        overallProgressPct,
        conversations,
        activeConversationId,
        setActiveConversationId,
        createConversation,
        appendMessageToConversation,
        deleteConversation,
        settings,
        updateSettings,
        sendToMentorForExcelReview,
        pendingMentorPrefill,
        clearPendingMentorPrefill,
        buildAiContextPayload,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
