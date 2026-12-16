import { useEffect, useRef, useState } from 'react';
import {
  Bot,
  Briefcase,
  CheckCircle2,
  ClipboardCheck,
  Lightbulb,
  Loader2,
  MessageSquarePlus,
  RefreshCw,
  Send,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { getWorkbookSummaryForAi } from '../excel/excelEngine';
import type {
  DailyAssignment,
  InterviewQuestion,
  MentorEvaluation,
  RevisionRecommendation,
} from '../excel/types';
import { useApp } from '../state/AppContext';

type MentorTab = 'coach' | 'daily' | 'review' | 'interview' | 'revision';

export function AiMentorView() {
  const {
    conversations,
    activeConversationId,
    setActiveConversationId,
    createConversation,
    appendMessageToConversation,
    deleteConversation,
    activeWorkbook,
    buildAiContextPayload,
    pendingMentorPrefill,
    clearPendingMentorPrefill,
    recordInterviewScore,
    openLevelInCurriculum,
  } = useApp();

  const [tab, setTab] = useState<MentorTab>('coach');
  const [inputText, setInputText] = useState('');
  const [includeWorkbookCtx, setIncludeWorkbookCtx] = useState(true);
  const [sending, setSending] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Formula Review tab state
  const [reviewFormula, setReviewFormula] = useState('=VLOOKUP(D2, Products!A2:F7, 4, FALSE)');
  const [reviewGoal, setReviewGoal] = useState('Lookup UnitPrice cleanly without #N/A or broken column indexes');
  const [reviewResult, setReviewResult] = useState('');
  const [reviewLoading, setReviewLoading] = useState(false);

  // Daily Assignment tab state
  const [dailyAssignment, setDailyAssignment] = useState<DailyAssignment | null>(null);
  const [dailyLoading, setDailyLoading] = useState(false);
  const [dailyHintsRevealed, setDailyHintsRevealed] = useState(0);
  const [dailyFormulaInput, setDailyFormulaInput] = useState('');
  const [dailyEval, setDailyEval] = useState<MentorEvaluation | null>(null);

  // Interview tab state
  const [interviewQ, setInterviewQ] = useState<InterviewQuestion | null>(null);
  const [interviewLoading, setInterviewLoading] = useState(false);
  const [interviewHints, setInterviewHints] = useState(0);
  const [interviewAnswer, setInterviewAnswer] = useState('');
  const [interviewEval, setInterviewEval] = useState<MentorEvaluation | null>(null);

  // Revision tab state
  const [revisionSummary, setRevisionSummary] = useState('');
  const [revisionItems, setRevisionItems] = useState<RevisionRecommendation[]>([]);
  const [revisionLoading, setRevisionLoading] = useState(false);

  const chatEndRef = useRef<HTMLDivElement | null>(null);
  const activeConv = conversations.find((c) => c.id === activeConversationId) || conversations[0] || null;

  useEffect(() => {
    if (pendingMentorPrefill) {
      setTab('coach');
      const parts = [pendingMentorPrefill.prompt || 'Help me with this Excel workbook formula:'];
      if (pendingMentorPrefill.cellKey) parts.push(`Cell: ${pendingMentorPrefill.cellKey}`);
      if (pendingMentorPrefill.formula) parts.push(`Formula: ${pendingMentorPrefill.formula}`);
      setInputText(parts.join('\n'));
      clearPendingMentorPrefill();
    }
  }, [clearPendingMentorPrefill, pendingMentorPrefill]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [activeConv?.messages.length]);

  const handleSendChat = async () => {
    const text = inputText.trim();
    if (!text || sending) return;
    setErrorMsg(null);
    let conv = activeConv;
    if (!conv) {
      conv = createConversation('Excel Mentor Session');
    }

    const userMsg = {
      id: `m_${Date.now()}`,
      role: 'user' as const,
      content: text,
      timestamp: new Date().toISOString(),
    };
    await appendMessageToConversation(conv.id, userMsg);
    setInputText('');
    setSending(true);

    try {
      const ctx = buildAiContextPayload();
      if (!includeWorkbookCtx) {
        delete ctx.workbookSummary;
      }
      const historyPayload = [...conv.messages, userMsg].map((m) => ({
        role: m.role,
        content: m.content,
      }));
      const res = await fetch('/api/mentor/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: historyPayload, context: ctx }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'AI chat failed');
      await appendMessageToConversation(conv.id, {
        id: `m_${Date.now()}_a`,
        role: 'assistant',
        content: data.reply,
        timestamp: new Date().toISOString(),
      });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to reach AI Excel Mentor');
    } finally {
      setSending(false);
    }
  };

  const handleReviewFormula = async () => {
    setReviewLoading(true);
    setErrorMsg(null);
    try {
      const res = await fetch('/api/mentor/review', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          formula: reviewFormula,
          goal: reviewGoal,
          workbookName: activeWorkbook?.name,
          workbookSummary: activeWorkbook ? getWorkbookSummaryForAi(activeWorkbook) : undefined,
          context: buildAiContextPayload(),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Review failed');
      setReviewResult(data.review || '');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Review failed');
    } finally {
      setReviewLoading(false);
    }
  };

  const handleGenerateDaily = async () => {
    setDailyLoading(true);
    setErrorMsg(null);
    setDailyEval(null);
    setDailyHintsRevealed(0);
    try {
      const res = await fetch('/api/mentor/daily-assignment', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          targetWorkbook: activeWorkbook?.name,
          context: buildAiContextPayload(),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to generate daily task');
      setDailyAssignment(data.assignment);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Daily assignment error');
    } finally {
      setDailyLoading(false);
    }
  };

  const handleEvaluateFormulaAttempt = async (
    title: string,
    prompt: string,
    submittedFormula: string,
    onDone: (ev: MentorEvaluation) => void
  ) => {
    setErrorMsg(null);
    try {
      const res = await fetch('/api/mentor/evaluate-attempt', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          taskTitle: title,
          taskPrompt: prompt,
          submittedFormula,
          workbookSummary: activeWorkbook ? getWorkbookSummaryForAi(activeWorkbook) : undefined,
          context: buildAiContextPayload(),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Evaluation failed');
      onDone(data.evaluation);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Evaluation failed');
    }
  };

  const handleGenerateInterview = async () => {
    setInterviewLoading(true);
    setErrorMsg(null);
    setInterviewEval(null);
    setInterviewHints(0);
    try {
      const res = await fetch('/api/mentor/interview-question', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ context: buildAiContextPayload() }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Interview generation failed');
      setInterviewQ(data.question);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Interview question error');
    } finally {
      setInterviewLoading(false);
    }
  };

  const handleLoadRevision = async () => {
    setRevisionLoading(true);
    setErrorMsg(null);
    try {
      const res = await fetch('/api/mentor/revision-topics', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ context: buildAiContextPayload() }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Revision analysis failed');
      setRevisionSummary(data.revision?.summary || '');
      setRevisionItems(data.revision?.recommendations || []);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Revision fetch error');
    } finally {
      setRevisionLoading(false);
    }
  };

  return (
    <div className="h-full flex flex-col bg-slate-50 dark:bg-[#0B1120] overflow-hidden">
      {/* Top Tabs */}
      <div className="px-5 py-3 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] flex flex-wrap items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-2">
          <Bot className="w-5 h-5 text-emerald-500" />
          <h1 className="font-display font-bold text-base text-slate-900 dark:text-slate-100">
            AI Excel Mentor
          </h1>
        </div>
        <div className="flex flex-wrap gap-1.5 text-xs">
          {(
            [
              { id: 'coach', label: 'Coach Chat' },
              { id: 'daily', label: 'Daily Assignment' },
              { id: 'review', label: 'Formula Review' },
              { id: 'interview', label: 'Interview Prep' },
              { id: 'revision', label: 'Smart Revision' },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`px-3 py-1.5 rounded font-medium transition-colors ${
                tab === t.id
                  ? 'bg-emerald-600 text-white'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {errorMsg && (
        <div className="mx-5 mt-3 p-3 rounded bg-rose-500/10 border border-rose-500/30 text-xs text-rose-600 dark:text-rose-300 shrink-0">
          {errorMsg}
        </div>
      )}

      {/* TAB 1: COACH CHAT */}
      {tab === 'coach' && (
        <div className="flex-1 min-h-0 flex overflow-hidden">
          {/* Conversation History */}
          <div className="w-60 border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] p-3 flex flex-col gap-2 shrink-0 hidden md:flex">
            <button
              type="button"
              onClick={() => createConversation('New Excel Session')}
              className="w-full py-2 px-3 rounded bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-medium flex items-center justify-center gap-1.5"
            >
              <MessageSquarePlus className="w-3.5 h-3.5" /> New Chat
            </button>
            <div className="flex-1 overflow-y-auto space-y-1">
              {conversations.map((c) => (
                <div
                  key={c.id}
                  onClick={() => setActiveConversationId(c.id)}
                  className={`p-2 rounded text-xs cursor-pointer flex items-center justify-between gap-2 ${
                    activeConv?.id === c.id
                      ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 font-medium'
                      : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  <span className="truncate">{c.title}</span>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      deleteConversation(c.id);
                    }}
                    className="text-slate-400 hover:text-rose-500"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Chat Thread */}
          <div className="flex-1 flex flex-col min-w-0">
            <div className="flex-1 overflow-y-auto p-5 space-y-4">
              {(!activeConv || activeConv.messages.length === 0) && (
                <div className="max-w-xl mx-auto p-5 rounded-lg bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 space-y-3 text-xs">
                  <div className="font-display font-semibold text-sm text-slate-900 dark:text-slate-100">
                    Ask your AI Excel Tutor anything
                  </div>
                  <p className="text-slate-500 dark:text-slate-400 leading-relaxed">
                    Your mentor can inspect your active workbook ({activeWorkbook?.name}), explain formula errors (#N/A, #VALUE!, #REF!, #SPILL!), walk through XLOOKUP or SUMIFS step-by-step, and guide you with progressive hints.
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {[
                      'Explain when to use XLOOKUP vs INDEX/MATCH.',
                      'Why do I get #N/A or #DIV/0! in Excel?',
                      'Give me a hint to summarize revenue by region in my active workbook.',
                    ].map((q) => (
                      <button
                        key={q}
                        type="button"
                        onClick={() => setInputText(q)}
                        className="px-2.5 py-1.5 rounded border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-left"
                      >
                        {q}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {activeConv?.messages.map((m) => (
                <div
                  key={m.id}
                  className={`max-w-3xl ${m.role === 'user' ? 'ml-auto' : ''}`}
                >
                  <div
                    className={`p-3.5 rounded-lg text-xs leading-relaxed whitespace-pre-wrap ${
                      m.role === 'user'
                        ? 'bg-emerald-600 text-white'
                        : 'bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-100'
                    }`}
                  >
                    {m.content}
                  </div>
                </div>
              ))}
              <div ref={chatEndRef} />
            </div>

            {/* Composer */}
            <div className="p-4 border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] space-y-2">
              <label className="flex items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                <input
                  type="checkbox"
                  checked={includeWorkbookCtx}
                  onChange={(e) => setIncludeWorkbookCtx(e.target.checked)}
                />
                Share live "{activeWorkbook?.name}" sheets & formulas with AI Mentor
              </label>
              <div className="flex gap-2">
                <textarea
                  rows={2}
                  value={inputText}
                  onChange={(e) => setInputText(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      void handleSendChat();
                    }
                  }}
                  placeholder="Ask about an Excel formula, PivotTable, Power Query step, or formula error..."
                  className="flex-1 px-3 py-2 rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs focus:outline-none focus:border-emerald-500"
                />
                <button
                  type="button"
                  disabled={sending || !inputText.trim()}
                  onClick={handleSendChat}
                  className="px-4 rounded bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-xs font-medium flex items-center gap-1.5"
                >
                  {sending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                  Send
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: DAILY ASSIGNMENT */}
      {tab === 'daily' && (
        <div className="flex-1 overflow-y-auto p-5 max-w-4xl space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-display font-semibold text-sm">Daily Practical Excel Assignment</h2>
              <p className="text-xs text-slate-500">
                Grounded in {activeWorkbook?.name || 'your active workbook'} with progressive hints.
              </p>
            </div>
            <button
              type="button"
              disabled={dailyLoading}
              onClick={handleGenerateDaily}
              className="px-3.5 py-2 rounded bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-medium flex items-center gap-1.5"
            >
              {dailyLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
              Generate Daily Task
            </button>
          </div>

          {dailyAssignment && (
            <div className="p-5 rounded-lg bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 space-y-4 text-xs">
              <div>
                <div className="font-display font-bold text-sm text-slate-900 dark:text-slate-100">
                  {dailyAssignment.title}
                </div>
                <div className="text-slate-500 mt-0.5">
                  {dailyAssignment.curriculumTopic} · {dailyAssignment.difficulty} · Target Cells:{' '}
                  <span className="font-mono">{dailyAssignment.targetCells?.join(', ') || 'Any'}</span>
                </div>
              </div>
              <p className="text-slate-700 dark:text-slate-300 leading-relaxed">
                {dailyAssignment.businessScenario}
              </p>
              <div className="p-3 rounded bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 font-medium">
                Task: {dailyAssignment.taskPrompt}
              </div>

              <div className="space-y-2">
                <button
                  type="button"
                  onClick={() => setDailyHintsRevealed((h) => Math.min(3, h + 1))}
                  className="text-amber-600 dark:text-amber-400 font-medium flex items-center gap-1"
                >
                  <Lightbulb className="w-3.5 h-3.5" /> Reveal Next Progressive Hint ({dailyHintsRevealed}/3)
                </button>
                {dailyAssignment.hints?.slice(0, dailyHintsRevealed).map((h, i) => (
                  <div key={i} className="p-2.5 rounded bg-amber-500/10 text-amber-800 dark:text-amber-200">
                    Hint {i + 1}: {h}
                  </div>
                ))}
              </div>

              <div className="space-y-2 pt-2 border-t border-slate-200 dark:border-slate-800">
                <label className="block font-medium">Submit Your Formula for AI Feedback</label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={dailyFormulaInput}
                    placeholder="e.g. =SUMIFS(Orders!J2:J13, Orders!E2:E13, &quot;North&quot;)"
                    onChange={(e) => setDailyFormulaInput(e.target.value)}
                    className="flex-1 px-3 py-2 rounded font-mono border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
                  />
                  <button
                    type="button"
                    disabled={!dailyFormulaInput.trim()}
                    onClick={() =>
                      handleEvaluateFormulaAttempt(
                        dailyAssignment.title,
                        dailyAssignment.taskPrompt,
                        dailyFormulaInput,
                        setDailyEval
                      )
                    }
                    className="px-4 py-2 rounded bg-emerald-600 text-white font-medium"
                  >
                    Evaluate
                  </button>
                </div>
                {dailyEval && (
                  <div className="p-3 rounded bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-1">
                    <div className="font-semibold">
                      Score: {dailyEval.score}/100 · {dailyEval.verdict}
                    </div>
                    <div>{dailyEval.formulaFeedback}</div>
                    <div className="text-slate-500">{dailyEval.nextHint}</div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 3: FORMULA REVIEW */}
      {tab === 'review' && (
        <div className="flex-1 overflow-y-auto p-5 max-w-4xl space-y-4 text-xs">
          <div className="p-5 rounded-lg bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 space-y-3">
            <h2 className="font-display font-semibold text-sm flex items-center gap-2">
              <ClipboardCheck className="w-4 h-4 text-emerald-500" /> AI Excel Formula Review
            </h2>
            <div>
              <label className="block font-medium mb-1">Excel Formula</label>
              <input
                type="text"
                value={reviewFormula}
                onChange={(e) => setReviewFormula(e.target.value)}
                className="w-full px-3 py-2 rounded font-mono border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
              />
            </div>
            <div>
              <label className="block font-medium mb-1">What are you trying to calculate?</label>
              <input
                type="text"
                value={reviewGoal}
                onChange={(e) => setReviewGoal(e.target.value)}
                className="w-full px-3 py-2 rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
              />
            </div>
            <button
              type="button"
              disabled={reviewLoading || !reviewFormula.trim()}
              onClick={handleReviewFormula}
              className="px-4 py-2 rounded bg-emerald-600 hover:bg-emerald-500 text-white font-medium flex items-center gap-1.5"
            >
              {reviewLoading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              Review Formula & Suggest Improvements
            </button>
          </div>
          {reviewResult && (
            <div className="p-5 rounded-lg bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 whitespace-pre-wrap leading-relaxed">
              {reviewResult}
            </div>
          )}
        </div>
      )}

      {/* TAB 4: INTERVIEW PREP */}
      {tab === 'interview' && (
        <div className="flex-1 overflow-y-auto p-5 max-w-4xl space-y-4 text-xs">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-display font-semibold text-sm flex items-center gap-2">
                <Briefcase className="w-4 h-4 text-emerald-500" /> Data Analyst Excel Interview Simulator
              </h2>
              <p className="text-slate-500">Practice realistic Excel formula & modeling questions asked in analyst interviews.</p>
            </div>
            <button
              type="button"
              disabled={interviewLoading}
              onClick={handleGenerateInterview}
              className="px-3.5 py-2 rounded bg-emerald-600 hover:bg-emerald-500 text-white font-medium flex items-center gap-1.5"
            >
              {interviewLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
              New Interview Question
            </button>
          </div>

          {interviewQ && (
            <div className="p-5 rounded-lg bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 space-y-4">
              <div>
                <div className="font-display font-bold text-sm">{interviewQ.title}</div>
                <div className="text-slate-500">
                  {interviewQ.roleLevel} · {interviewQ.difficulty}
                </div>
              </div>
              <p>{interviewQ.companyContext}</p>
              <div className="p-3 rounded bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 font-medium">
                {interviewQ.questionPrompt}
              </div>
              <div className="space-y-1.5">
                <button
                  type="button"
                  onClick={() => setInterviewHints((h) => Math.min(3, h + 1))}
                  className="text-amber-600 dark:text-amber-400 font-medium"
                >
                  Show Hint ({interviewHints}/3)
                </button>
                {interviewQ.hints?.slice(0, interviewHints).map((h, i) => (
                  <div key={i} className="p-2 rounded bg-amber-500/10">
                    Hint {i + 1}: {h}
                  </div>
                ))}
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={interviewAnswer}
                  placeholder="Write your Excel formula or modeling approach..."
                  onChange={(e) => setInterviewAnswer(e.target.value)}
                  className="flex-1 px-3 py-2 rounded font-mono border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
                />
                <button
                  type="button"
                  disabled={!interviewAnswer.trim()}
                  onClick={() =>
                    handleEvaluateFormulaAttempt(
                      interviewQ.title,
                      interviewQ.questionPrompt,
                      interviewAnswer,
                      (ev) => {
                        setInterviewEval(ev);
                        void recordInterviewScore(interviewQ.title, ev.score || 70);
                      }
                    )
                  }
                  className="px-4 py-2 rounded bg-emerald-600 text-white font-medium"
                >
                  Submit Answer
                </button>
              </div>
              {interviewEval && (
                <div className="p-3 rounded bg-emerald-500/10 border border-emerald-500/30 space-y-1">
                  <div className="font-semibold flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                    Interview Score: {interviewEval.score}/100 · {interviewEval.verdict}
                  </div>
                  <div>{interviewEval.logicFeedback}</div>
                  <div className="text-slate-500">Follow-up: {interviewQ.followUpQuestion}</div>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* TAB 5: SMART REVISION */}
      {tab === 'revision' && (
        <div className="flex-1 overflow-y-auto p-5 max-w-4xl space-y-4 text-xs">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-display font-semibold text-sm">Adaptive Revision Recommendations</h2>
              <p className="text-slate-500">Detects weak formula domains and recommends focused drills.</p>
            </div>
            <button
              type="button"
              disabled={revisionLoading}
              onClick={handleLoadRevision}
              className="px-3.5 py-2 rounded bg-emerald-600 hover:bg-emerald-500 text-white font-medium flex items-center gap-1.5"
            >
              {revisionLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RefreshCw className="w-3.5 h-3.5" />}
              Analyze Weak Areas
            </button>
          </div>
          {revisionSummary && (
            <div className="p-4 rounded-lg bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800">
              {revisionSummary}
            </div>
          )}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {revisionItems.map((item, idx) => (
              <div
                key={idx}
                className="p-4 rounded-lg bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 space-y-2"
              >
                <div className="font-semibold text-sm text-slate-900 dark:text-slate-100">
                  {item.topic}
                </div>
                <div className="text-amber-600 dark:text-amber-400">Priority: {item.priority}</div>
                <p className="text-slate-500">{item.reason}</p>
                <div className="p-2 rounded bg-slate-50 dark:bg-slate-900 font-medium">
                  Drill: {item.miniDrillPrompt}
                </div>
                <button
                  type="button"
                  onClick={() => openLevelInCurriculum(2)}
                  className="text-emerald-600 dark:text-emerald-400 font-medium hover:underline"
                >
                  Open Curriculum Practice
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
