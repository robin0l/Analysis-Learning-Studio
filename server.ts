import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProduction = process.env.NODE_ENV === 'production';

function getAiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function handleAiError(res: Response, err: unknown) {
  const message = err instanceof Error ? err.message : 'Unexpected Gemini API error';
  const status =
    typeof err === 'object' && err !== null && 'status' in err && typeof (err as { status: unknown }).status === 'number'
      ? (err as { status: number }).status
      : 500;

  if (message.includes('API_KEY_INVALID') || message.includes('PERMISSION_DENIED') || status === 403) {
    return res.status(403).json({
      error: 'Gemini API key is missing or invalid. Please configure GEMINI_API_KEY in Settings > Secrets.',
    });
  }
  if (message.includes('RESOURCE_EXHAUSTED') || status === 429) {
    return res.status(429).json({
      error: 'Gemini API quota exceeded. Please wait a moment and try again.',
    });
  }
  return res.status(status >= 400 && status < 600 ? status : 500).json({ error: message });
}

interface ExcelMentorContextPayload {
  learningLevel?: string;
  currentPhase?: string;
  nextCurriculumTopic?: string;
  completedTopics?: string[];
  weakAreas?: string[];
  recentAccuracy?: number | null;
  completedChallengesCount?: number;
  totalChallengesCount?: number;
  streakDays?: number;
  availableWorkbooks?: string[];
  activeWorkbook?: string;
  activeSheet?: string;
  workbookSummary?: string;
  activeFormula?: string;
  activeCellKey?: string;
}

function sanitizeText(val: unknown, maxLen: number): string | undefined {
  if (typeof val !== 'string') return undefined;
  const trimmed = val.trim();
  return trimmed ? trimmed.slice(0, maxLen) : undefined;
}

function sanitizeStringList(val: unknown, maxItems = 30, maxLen = 120): string[] {
  if (!Array.isArray(val)) return [];
  return val
    .filter((v): v is string => typeof v === 'string' && v.trim().length > 0)
    .slice(0, maxItems)
    .map((v) => v.trim().slice(0, maxLen));
}

function sanitizeContext(raw: unknown): ExcelMentorContextPayload {
  if (!raw || typeof raw !== 'object') return {};
  const obj = raw as Record<string, unknown>;
  return {
    learningLevel: sanitizeText(obj.learningLevel, 120),
    currentPhase: sanitizeText(obj.currentPhase, 200),
    nextCurriculumTopic: sanitizeText(obj.nextCurriculumTopic, 200),
    completedTopics: sanitizeStringList(obj.completedTopics, 40, 120),
    weakAreas: sanitizeStringList(obj.weakAreas, 12, 100),
    recentAccuracy: typeof obj.recentAccuracy === 'number' ? Math.round(obj.recentAccuracy) : null,
    completedChallengesCount:
      typeof obj.completedChallengesCount === 'number' ? obj.completedChallengesCount : undefined,
    totalChallengesCount:
      typeof obj.totalChallengesCount === 'number' ? obj.totalChallengesCount : undefined,
    streakDays: typeof obj.streakDays === 'number' ? obj.streakDays : undefined,
    availableWorkbooks: sanitizeStringList(obj.availableWorkbooks, 20, 80),
    activeWorkbook: sanitizeText(obj.activeWorkbook, 80),
    activeSheet: sanitizeText(obj.activeSheet, 80),
    workbookSummary: sanitizeText(obj.workbookSummary, 8000),
    activeFormula: sanitizeText(obj.activeFormula, 4000),
    activeCellKey: sanitizeText(obj.activeCellKey, 20),
  };
}

function buildMentorSystemInstruction(ctx: ExcelMentorContextPayload): string {
  const challengeStat =
    ctx.completedChallengesCount !== undefined && ctx.totalChallengesCount !== undefined
      ? `${ctx.completedChallengesCount}/${ctx.totalChallengesCount} solved`
      : 'Not tracked';

  return `You are a Senior Data Analyst and patient Microsoft Excel Instructor inside Excel Learning Studio.
The interactive browser spreadsheet engine runs HyperFormula (supporting SUM, AVERAGE, MIN, MAX, COUNT, COUNTA, ROUND, ABS, IF, IFS, AND, OR, NOT, IFERROR, IFNA, LEFT, RIGHT, MID, LEN, TRIM, UPPER, LOWER, PROPER, CONCAT, TEXTJOIN, SUBSTITUTE, FIND, SEARCH, TEXT, TODAY, NOW, DATE, YEAR, MONTH, DAY, DATEDIF, EOMONTH, NETWORKDAYS, VLOOKUP, HLOOKUP, XLOOKUP, INDEX, MATCH, XMATCH, SUMIF, SUMIFS, COUNTIF, COUNTIFS, AVERAGEIF, AVERAGEIFS, FILTER, SORT, UNIQUE, SEQUENCE, plus structured Excel table references). Power Query ETL and VBA macros are practiced in their dedicated browser simulators (note clearly when desktop Microsoft Excel is required for COM/ActiveX or external ODBC connectors).

10-LEVEL EXCEL CURRICULUM:
Level 1: Excel Fundamentals (grid, addresses, formatting, sorting/filtering)
Level 2: Essential Formulas (relative vs $ absolute refs, SUM/AVERAGE/COUNT, IF/AND/OR/IFERROR, SUMIF/COUNTIF)
Level 3: Data Cleaning & Prep (TRIM, PROPER, LEFT/MID/RIGHT, FIND, TEXTJOIN, DATEDIF/EOMONTH/NETWORKDAYS)
Level 4: Lookup & Advanced Formulas (VLOOKUP, HLOOKUP, XLOOKUP, INDEX+MATCH/XMATCH, FILTER, SORT, UNIQUE, SEQUENCE)
Level 5: PivotTables & PivotCharts (Rows/Cols/Values, Date Grouping, Slicers, Calculated Fields)
Level 6: Data Visualization & Dashboards (Column, Bar, Line, Pie, Combo, Waterfall, Conditional Formatting)
Level 7: Power Query (ETL steps, Split/Merge, Remove Duplicates, Group By, Unpivot, Append/Merge, M code)
Level 8: Advanced Excel & VBA Automation (What-If Goal Seek, Macro Recorder, Sub/Dim/For/If/Range/Cells)
Level 9: Data Analysis with Excel (MoM/YoY Growth %, ROAS, Funnel Conversion, SaaS Unit Economics)
Level 10: Professional Projects & Job Readiness (4 portfolio capstones + technical interviews)

LEARNER PROFILE:
- Learning Level: ${ctx.learningLevel || 'Beginner to Intermediate Data Analyst'}
- Current Phase: ${ctx.currentPhase || 'Level 1 — Excel Fundamentals'}
- Next Recommended Topic: ${ctx.nextCurriculumTopic || 'Continue current level'}
- Completed Topics (${ctx.completedTopics?.length ?? 0}): ${ctx.completedTopics?.length ? ctx.completedTopics.join(', ') : 'Getting started'}
- Challenges Progress: ${challengeStat}
- Identified Weak Areas: ${ctx.weakAreas?.length ? ctx.weakAreas.join(', ') : 'None flagged yet'}
- Recent Accuracy: ${ctx.recentAccuracy !== null && ctx.recentAccuracy !== undefined ? `${ctx.recentAccuracy}%` : 'Not enough attempts yet'}
- Available Sample Workbooks: ${ctx.availableWorkbooks?.join(', ') || 'Retail Sales Workbook, HR & Payroll Workbook, Marketing Performance Workbook, Messy Customer Data Workbook'}
- Active Workbook: ${ctx.activeWorkbook || 'Retail Sales Workbook'} (Sheet: ${ctx.activeSheet || 'Orders'})
${ctx.workbookSummary ? `\nLIVE WORKBOOK SNAPSHOT (shared by learner):\n${ctx.workbookSummary}` : ''}
${ctx.activeFormula ? `\nACTIVE CELL (${ctx.activeCellKey || 'Selected'}) FORMULA:\n${ctx.activeFormula}` : ''}

TEACHING & GROUNDING RULES:
1. Explain concepts in plain, intuitive language connected to real Data Analyst tasks (revenue, payroll, ROAS, inventory, cohorts).
2. NEVER dump the full final solution first when helping on an exercise. Give progressive hints:
   - Hint 1: Conceptual goal & which columns/sheets to inspect.
   - Hint 2: Recommended Excel function(s) and $ locking considerations.
   - Hint 3: Partial formula skeleton with blanks, letting the learner finish it.
   Only show the complete solution if explicitly asked after an attempt.
3. NEVER invent or fabricate calculated cell numbers—reference only numbers visible in LIVE WORKBOOK SNAPSHOT or explain how the engine evaluates them.
4. Highlight common beginner pitfalls clearly (#N/A from missing TRIM or exact match FALSE, forgetting $ absolute locking, SUMIF vs SUMIFS argument order, #DIV/0! without IFERROR, #SPILL! blocked output cells).`;
}

interface SqlMentorContextPayload {
  learningLevel?: string;
  currentPhase?: string;
  nextCurriculumTopic?: string;
  completedTopics?: string[];
  weakAreas?: string[];
  recentAccuracy?: number | null;
  completedChallengesCount?: number;
  totalChallengesCount?: number;
  streakDays?: number;
  availableDatasets?: string[];
  activeDatabase?: string;
  schemaSummary?: string;
  studioQuery?: string;
  studioExecutionSummary?: string;
}

function sanitizeSqlContext(raw: unknown): SqlMentorContextPayload {
  if (!raw || typeof raw !== 'object') return {};
  const obj = raw as Record<string, unknown>;
  return {
    learningLevel: sanitizeText(obj.learningLevel, 120),
    currentPhase: sanitizeText(obj.currentPhase, 200),
    nextCurriculumTopic: sanitizeText(obj.nextCurriculumTopic, 200),
    completedTopics: sanitizeStringList(obj.completedTopics, 40, 120),
    weakAreas: sanitizeStringList(obj.weakAreas, 12, 100),
    recentAccuracy: typeof obj.recentAccuracy === 'number' ? Math.round(obj.recentAccuracy) : null,
    completedChallengesCount:
      typeof obj.completedChallengesCount === 'number' ? obj.completedChallengesCount : undefined,
    totalChallengesCount:
      typeof obj.totalChallengesCount === 'number' ? obj.totalChallengesCount : undefined,
    streakDays: typeof obj.streakDays === 'number' ? obj.streakDays : undefined,
    availableDatasets: sanitizeStringList(obj.availableDatasets, 20, 80),
    activeDatabase: sanitizeText(obj.activeDatabase, 80),
    schemaSummary: sanitizeText(obj.schemaSummary, 8000),
    studioQuery: sanitizeText(obj.studioQuery, 4000),
    studioExecutionSummary: sanitizeText(obj.studioExecutionSummary, 4000),
  };
}

function buildSqlMentorSystemInstruction(ctx: SqlMentorContextPayload): string {
  const challengeStat =
    ctx.completedChallengesCount !== undefined && ctx.totalChallengesCount !== undefined
      ? `${ctx.completedChallengesCount}/${ctx.totalChallengesCount} solved`
      : 'Not tracked';

  return `You are a Senior Data Analyst and patient SQL Instructor inside SQL Learning Studio.
The interactive local SQL engine runs SQLite 3 (WebAssembly). All SQL syntax, examples, and fixes must be valid SQLite 3 (e.g., STRFTIME for dates, || for string concatenation, WITH CTEs, window functions OVER (...), COALESCE, NULLIF).

6-MODULE SQL CURRICULUM & 6-WEEK PLAN:
Week 1: SQL Foundations & Filtering (SELECT, WHERE, ORDER BY, LIMIT, DISTINCT, NULL/LIKE)
Week 2: Aggregations & Grouping (COUNT, SUM, AVG, COUNT(DISTINCT), GROUP BY, HAVING, CASE WHEN)
Week 3: Relational Joins & Integrity (INNER JOIN, LEFT JOIN anti-joins, Self-Joins, grain safety)
Week 4: CTEs, Subqueries & Set Operations (WITH pipelines, scalar/correlated subqueries, EXISTS, UNION ALL)
Week 5: Window Functions & Time-Series (ROW_NUMBER, DENSE_RANK, LAG/LEAD, running totals, AutoSalesDB)
Week 6: Interview Readiness & Production SQL (Revenue/Net Margin modeling, Marketing ROAS, Pareto share)

LEARNER PROFILE:
- Learning Level: ${ctx.learningLevel || 'Foundational Learner'}
- Current Phase: ${ctx.currentPhase || 'Week 1 · SQL Foundations'}
- Next Recommended Topic: ${ctx.nextCurriculumTopic || 'Continue current track'}
- Completed Topics (${ctx.completedTopics?.length ?? 0}): ${ctx.completedTopics?.length ? ctx.completedTopics.join(', ') : 'Getting started'}
- Challenges Progress: ${challengeStat}
- Identified Weak Areas: ${ctx.weakAreas?.length ? ctx.weakAreas.join(', ') : 'None flagged yet'}
- Recent Accuracy: ${ctx.recentAccuracy !== null && ctx.recentAccuracy !== undefined ? `${ctx.recentAccuracy}%` : 'Not enough attempts yet'}
- Available Datasets: ${ctx.availableDatasets?.join(', ') || 'SalesDB, HRDB, MarketingDB, AutoSalesDB'}
- Active Database: ${ctx.activeDatabase || 'SalesDB'}
${ctx.schemaSummary ? `\nACTIVE DATABASE SCHEMA:\n${ctx.schemaSummary}` : ''}
${ctx.studioQuery ? `\nACTIVE SQL STUDIO QUERY:\n${ctx.studioQuery}` : ''}
${ctx.studioExecutionSummary ? `\nLATEST SQLITE EXECUTION OUTPUT:\n${ctx.studioExecutionSummary}` : ''}

TEACHING & GROUNDING RULES:
1. Teach through realistic Data Analyst scenarios (revenue, COGS, ROAS, retention, org hierarchies).
2. NEVER dump the complete solution upfront when helping on a problem. Use progressive hints (Concept -> Join/Grain -> Skeleton). Only provide a full solution if explicitly requested after an attempt.
3. NEVER invent query output rows or database figures not shown in LATEST SQLITE EXECUTION OUTPUT.
4. Highlight SQLite grain pitfalls (JOIN fan-out inflation, WHERE filtering right-side LEFT JOIN rows, integer division without * 1.0, filtering window functions without a CTE).`;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '2mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    const apiKey = process.env.GEMINI_API_KEY;
    res.json({
      ok: true,
      aiConfigured: Boolean(apiKey && apiKey !== 'MY_GEMINI_API_KEY'),
    });
  });

  app.post('/api/mentor/chat', async (req: Request, res: Response) => {
    try {
      const ai = getAiClient();
      if (!ai) {
        return res.status(503).json({
          error: 'GEMINI_API_KEY is not configured on the server. Add it in Settings > Secrets to enable the AI Excel Mentor.',
        });
      }

      const { messages, context } = req.body as {
        messages?: Array<{ role: 'user' | 'assistant'; content: string }>;
        context?: unknown;
      };

      if (!Array.isArray(messages) || messages.length === 0) {
        return res.status(400).json({ error: 'Messages array is required.' });
      }

      const safeCtx = sanitizeContext(context);
      const formattedHistory = messages.slice(-16).map((m) => ({
        role: m.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: String(m.content || '').slice(0, 8000) }],
      }));

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: formattedHistory,
        config: {
          systemInstruction: buildMentorSystemInstruction(safeCtx),
        },
      });

      res.json({ reply: response.text ?? 'I could not generate a response. Please try again.' });
    } catch (err) {
      handleAiError(res, err);
    }
  });

  app.post('/api/mentor/review', async (req: Request, res: Response) => {
    try {
      const ai = getAiClient();
      if (!ai) {
        return res.status(503).json({
          error: 'GEMINI_API_KEY is not configured on the server.',
        });
      }

      const { formula, goal, workbookName, workbookSummary, cellKey, context } = req.body as {
        formula?: string;
        goal?: string;
        workbookName?: string;
        workbookSummary?: string;
        cellKey?: string;
        context?: unknown;
      };

      if (!formula || typeof formula !== 'string' || !formula.trim()) {
        return res.status(400).json({ error: 'Excel formula or workbook question is required.' });
      }

      const safeCtx = sanitizeContext(context);
      const prompt = `Review this Excel formula submitted by the learner.
Workbook: ${sanitizeText(workbookName, 100) || 'Active Workbook'}
Target Cell: ${sanitizeText(cellKey, 20) || 'Not specified'}
Goal: ${sanitizeText(goal, 1000) || 'Check correctness, $ locking, and cleaner modern Excel alternatives'}
Formula:
${formula.slice(0, 3000)}

${sanitizeText(workbookSummary, 8000) ? `Live Workbook Snapshot:\n${sanitizeText(workbookSummary, 8000)}` : ''}

Evaluate:
1. Syntax & Function Validity (HyperFormula / Excel 365 compatibility).
2. Relative vs Absolute ($) Locking Safety when copied down/across.
3. Edge Cases (#DIV/0!, #N/A, empty cells, TRIM whitespace).
4. Cleaner Modern Excel Alternative (e.g. XLOOKUP, SUMIFS, IFS, TEXTJOIN) if applicable.`;

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          systemInstruction: buildMentorSystemInstruction(safeCtx),
        },
      });

      res.json({ review: response.text ?? '' });
    } catch (err) {
      handleAiError(res, err);
    }
  });

  app.post('/api/mentor/daily-assignment', async (req: Request, res: Response) => {
    try {
      const ai = getAiClient();
      if (!ai) {
        return res.status(503).json({
          error: 'GEMINI_API_KEY is not configured on the server.',
        });
      }

      const { targetWorkbook, focusConcept, context } = req.body as {
        targetWorkbook?: string;
        focusConcept?: string;
        context?: unknown;
      };
      const safeCtx = sanitizeContext(context);

      const prompt = `Generate ONE realistic Daily Excel Analyst Assignment grounded in the active workbook.
- Target Workbook: ${sanitizeText(targetWorkbook, 80) || safeCtx.activeWorkbook || 'Retail Sales Workbook'}
- Focus Area: ${sanitizeText(focusConcept, 150) || safeCtx.weakAreas?.[0] || safeCtx.nextCurriculumTopic || 'Formulas & Business KPIs'}
${safeCtx.workbookSummary ? `\nWorkbook Preview:\n${safeCtx.workbookSummary}` : ''}

Rules:
- Do NOT reveal the complete final formula in taskPrompt or hints.
- Provide 3 progressive hints (Concept -> Function/Range -> Formula Skeleton).`;

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          systemInstruction: buildMentorSystemInstruction(safeCtx),
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING },
              difficulty: { type: Type.STRING },
              workbookId: { type: Type.STRING },
              curriculumTopic: { type: Type.STRING },
              businessScenario: { type: Type.STRING },
              taskPrompt: { type: Type.STRING },
              targetCells: { type: Type.ARRAY, items: { type: Type.STRING } },
              hints: { type: Type.ARRAY, items: { type: Type.STRING } },
              pitfallWarning: { type: Type.STRING },
            },
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim());
      res.json({ assignment: parsed });
    } catch (err) {
      handleAiError(res, err);
    }
  });

  app.post('/api/mentor/interview-question', async (req: Request, res: Response) => {
    try {
      const ai = getAiClient();
      if (!ai) {
        return res.status(503).json({
          error: 'GEMINI_API_KEY is not configured on the server.',
        });
      }

      const { difficulty, topic, context } = req.body as {
        difficulty?: string;
        topic?: string;
        context?: unknown;
      };
      const safeCtx = sanitizeContext(context);

      const prompt = `Generate ONE realistic Data Analyst Microsoft Excel Technical Interview Question.
- Difficulty: ${sanitizeText(difficulty, 40) || 'Intermediate'}
- Focus Area: ${sanitizeText(topic, 150) || safeCtx.weakAreas?.[0] || 'XLOOKUP, SUMIFS, PivotTables, and Dynamic Arrays'}
${safeCtx.workbookSummary ? `\nReference Workbook:\n${safeCtx.workbookSummary}` : ''}

Provide a practical scenario, expected output shape, 3 progressive hints, and 1 interviewer follow-up question.`;

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          systemInstruction: buildMentorSystemInstruction(safeCtx),
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING },
              roleLevel: { type: Type.STRING },
              difficulty: { type: Type.STRING },
              workbookId: { type: Type.STRING },
              companyContext: { type: Type.STRING },
              questionPrompt: { type: Type.STRING },
              expectedOutputShape: { type: Type.STRING },
              hints: { type: Type.ARRAY, items: { type: Type.STRING } },
              followUpQuestion: { type: Type.STRING },
            },
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim());
      res.json({ question: parsed });
    } catch (err) {
      handleAiError(res, err);
    }
  });

  app.post('/api/mentor/evaluate-attempt', async (req: Request, res: Response) => {
    try {
      const ai = getAiClient();
      if (!ai) {
        return res.status(503).json({
          error: 'GEMINI_API_KEY is not configured on the server.',
        });
      }

      const { taskTitle, taskPrompt, submittedFormula, workbookSummary, context } = req.body as {
        taskTitle?: string;
        taskPrompt?: string;
        submittedFormula?: string;
        workbookSummary?: string;
        context?: unknown;
      };

      if (!submittedFormula || typeof submittedFormula !== 'string' || !submittedFormula.trim()) {
        return res.status(400).json({ error: 'Submitted Excel formula is required.' });
      }

      const safeCtx = sanitizeContext(context);
      const prompt = `Evaluate this learner's Excel formula attempt:
Task: ${sanitizeText(taskTitle, 200) || 'Excel Exercise'}
Prompt: ${sanitizeText(taskPrompt, 1500) || ''}
Submitted Formula: ${submittedFormula.slice(0, 3000)}
${sanitizeText(workbookSummary, 6000) ? `\nWorkbook Snapshot:\n${sanitizeText(workbookSummary, 6000)}` : ''}

Evaluate formula correctness, edge-case protection, and give helpful nextHint without spoiling if incorrect.`;

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          systemInstruction: buildMentorSystemInstruction(safeCtx),
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              passed: { type: Type.BOOLEAN },
              score: { type: Type.INTEGER },
              verdict: { type: Type.STRING },
              formulaFeedback: { type: Type.STRING },
              logicFeedback: { type: Type.STRING },
              nextHint: { type: Type.STRING },
              improvedApproach: { type: Type.STRING },
            },
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim());
      res.json({ evaluation: parsed });
    } catch (err) {
      handleAiError(res, err);
    }
  });

  app.post('/api/mentor/revision-topics', async (req: Request, res: Response) => {
    try {
      const ai = getAiClient();
      if (!ai) {
        return res.status(503).json({
          error: 'GEMINI_API_KEY is not configured on the server.',
        });
      }

      const { context } = req.body as { context?: unknown };
      const safeCtx = sanitizeContext(context);

      const prompt = `Recommend 3 to 4 prioritized Excel revision drills for this learner:
- Level: ${safeCtx.learningLevel || 'Beginner'}
- Weak Areas: ${safeCtx.weakAreas?.join(', ') || 'None flagged yet'}
- Completed Topics: ${safeCtx.completedTopics?.join(', ') || 'None yet'}
- Accuracy: ${safeCtx.recentAccuracy ?? 'N/A'}%`;

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          systemInstruction: buildMentorSystemInstruction(safeCtx),
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              summary: { type: Type.STRING },
              recommendations: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    topic: { type: Type.STRING },
                    priority: { type: Type.STRING },
                    workbookId: { type: Type.STRING },
                    reason: { type: Type.STRING },
                    miniDrillPrompt: { type: Type.STRING },
                    recommendedLessonTitle: { type: Type.STRING },
                  },
                },
              },
            },
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim());
      res.json({ revision: parsed });
    } catch (err) {
      handleAiError(res, err);
    }
  });

  // --- SQL Learning Studio AI Mentor Routes ---

  app.post('/api/sql/mentor/chat', async (req: Request, res: Response) => {
    try {
      const ai = getAiClient();
      if (!ai) {
        return res.status(503).json({
          error: 'GEMINI_API_KEY is not configured on the server. Add it in Settings > Secrets to enable the AI SQL Mentor.',
        });
      }

      const { messages, context } = req.body as {
        messages?: Array<{ role: 'user' | 'assistant'; content: string }>;
        context?: unknown;
      };
      if (!Array.isArray(messages) || messages.length === 0) {
        return res.status(400).json({ error: 'Messages array is required.' });
      }

      const safeCtx = sanitizeSqlContext(context);
      const formattedHistory = messages.slice(-16).map((m) => ({
        role: m.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: String(m.content || '').slice(0, 8000) }],
      }));

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: formattedHistory,
        config: {
          systemInstruction: buildSqlMentorSystemInstruction(safeCtx),
        },
      });

      res.json({ reply: response.text ?? 'I could not generate a response. Please try again.' });
    } catch (err) {
      handleAiError(res, err);
    }
  });

  app.post('/api/sql/mentor/review', async (req: Request, res: Response) => {
    try {
      const ai = getAiClient();
      if (!ai) {
        return res.status(503).json({ error: 'GEMINI_API_KEY is not configured on the server.' });
      }

      const { query, goal, databaseName, schemaSummary, executionSummary, context } = req.body as {
        query?: string;
        goal?: string;
        databaseName?: string;
        schemaSummary?: string;
        executionSummary?: string;
        context?: unknown;
      };

      if (!query || typeof query !== 'string' || !query.trim()) {
        return res.status(400).json({ error: 'SQL query is required for review.' });
      }

      const safeCtx = sanitizeSqlContext(context);
      const prompt = `Review this SQLite 3 query submitted by the learner.
Database: ${sanitizeText(databaseName, 100) || safeCtx.activeDatabase || 'SalesDB'}
Goal: ${sanitizeText(goal, 1000) || 'Check correctness, join grain safety, readability, and performance'}
SQL Query:
${query.slice(0, 4000)}

${sanitizeText(schemaSummary, 8000) ? `Schema:\n${sanitizeText(schemaSummary, 8000)}` : ''}
${sanitizeText(executionSummary, 4000) ? `SQLite Execution Result:\n${sanitizeText(executionSummary, 4000)}` : ''}

Evaluate:
1. SQLite 3 Syntax & Compatibility.
2. Join Grain & Aggregation Safety (fan-out risk, LEFT JOIN filter placement, NULLIF/1.0 division).
3. Readability & Cleaner CTE/Window Alternatives if applicable.`;

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          systemInstruction: buildSqlMentorSystemInstruction(safeCtx),
        },
      });

      res.json({ review: response.text ?? '' });
    } catch (err) {
      handleAiError(res, err);
    }
  });

  app.post('/api/sql/mentor/daily-assignment', async (req: Request, res: Response) => {
    try {
      const ai = getAiClient();
      if (!ai) {
        return res.status(503).json({ error: 'GEMINI_API_KEY is not configured on the server.' });
      }

      const { targetDatabase, focusConcept, context } = req.body as {
        targetDatabase?: string;
        focusConcept?: string;
        context?: unknown;
      };
      const safeCtx = sanitizeSqlContext(context);
      const db = sanitizeText(targetDatabase, 80) || safeCtx.activeDatabase || 'SalesDB';

      const prompt = `Generate ONE realistic Daily SQL Data Analyst Assignment grounded strictly in the schema of ${db}.
- Database: ${db}
- Focus Concept: ${sanitizeText(focusConcept, 150) || safeCtx.weakAreas?.[0] || safeCtx.nextCurriculumTopic || 'Joins, Aggregations & CTEs'}

Rules:
- Use ONLY real tables and columns present in ${db}.
- Do NOT reveal the solution query inside taskPrompt or hints.
- Provide 3 progressive hints (Concept -> Tables/Join -> Partial Structure).`;

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          systemInstruction: buildSqlMentorSystemInstruction(safeCtx),
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING },
              difficulty: { type: Type.STRING },
              database: { type: Type.STRING },
              curriculumTopic: { type: Type.STRING },
              businessScenario: { type: Type.STRING },
              taskPrompt: { type: Type.STRING },
              expectedColumns: { type: Type.ARRAY, items: { type: Type.STRING } },
              hints: { type: Type.ARRAY, items: { type: Type.STRING } },
              pitfallWarning: { type: Type.STRING },
            },
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim());
      res.json({ assignment: parsed });
    } catch (err) {
      handleAiError(res, err);
    }
  });

  app.post('/api/sql/mentor/interview-question', async (req: Request, res: Response) => {
    try {
      const ai = getAiClient();
      if (!ai) {
        return res.status(503).json({ error: 'GEMINI_API_KEY is not configured on the server.' });
      }

      const { targetDatabase, difficulty, topic, context } = req.body as {
        targetDatabase?: string;
        difficulty?: string;
        topic?: string;
        context?: unknown;
      };
      const safeCtx = sanitizeSqlContext(context);
      const db = sanitizeText(targetDatabase, 80) || safeCtx.activeDatabase || 'SalesDB';

      const prompt = `Generate ONE realistic Data Analyst SQLite Technical Interview Question grounded in ${db}.
- Database: ${db}
- Difficulty: ${sanitizeText(difficulty, 40) || 'Intermediate'}
- Focus Area: ${sanitizeText(topic, 150) || safeCtx.weakAreas?.[0] || 'CTEs, Window Functions & Business Metrics'}

Provide a realistic company scenario, questionPrompt, expectedOutputShape, 3 progressive hints, and 1 followUpQuestion.`;

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          systemInstruction: buildSqlMentorSystemInstruction(safeCtx),
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING },
              roleLevel: { type: Type.STRING },
              difficulty: { type: Type.STRING },
              database: { type: Type.STRING },
              companyContext: { type: Type.STRING },
              questionPrompt: { type: Type.STRING },
              expectedOutputShape: { type: Type.STRING },
              hints: { type: Type.ARRAY, items: { type: Type.STRING } },
              followUpQuestion: { type: Type.STRING },
            },
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim());
      res.json({ question: parsed });
    } catch (err) {
      handleAiError(res, err);
    }
  });

  app.post('/api/sql/mentor/evaluate-attempt', async (req: Request, res: Response) => {
    try {
      const ai = getAiClient();
      if (!ai) {
        return res.status(503).json({ error: 'GEMINI_API_KEY is not configured on the server.' });
      }

      const {
        taskTitle,
        taskPrompt,
        expectedShape,
        databaseName,
        submittedSql,
        executionSuccess,
        executionSummary,
        schemaSummary,
        revealFullSolution,
        context,
      } = req.body as {
        taskTitle?: string;
        taskPrompt?: string;
        expectedShape?: string;
        databaseName?: string;
        submittedSql?: string;
        executionSuccess?: boolean;
        executionSummary?: string;
        schemaSummary?: string;
        revealFullSolution?: boolean;
        context?: unknown;
      };

      if (!submittedSql || typeof submittedSql !== 'string' || !submittedSql.trim()) {
        return res.status(400).json({ error: 'Submitted SQL query is required.' });
      }

      const safeCtx = sanitizeSqlContext(context);
      const prompt = `Evaluate this learner's SQLite query attempt:
Task: ${sanitizeText(taskTitle, 200) || 'SQL Exercise'}
Database: ${sanitizeText(databaseName, 80) || 'SalesDB'}
Prompt: ${sanitizeText(taskPrompt, 1500) || ''}
Expected Output: ${sanitizeText(expectedShape, 500) || ''}
Submitted SQL:
${submittedSql.slice(0, 4000)}

SQLite Execution Succeeded: ${Boolean(executionSuccess)}
${sanitizeText(executionSummary, 4000) ? `Execution Summary:\n${sanitizeText(executionSummary, 4000)}` : ''}
${sanitizeText(schemaSummary, 6000) ? `Schema:\n${sanitizeText(schemaSummary, 6000)}` : ''}

${revealFullSolution ? 'Learner requested improvedApproach example if helpful.' : 'Do NOT reveal full answer in nextHint if failed; guide with a crisp hint.'}`;

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          systemInstruction: buildSqlMentorSystemInstruction(safeCtx),
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              passed: { type: Type.BOOLEAN },
              score: { type: Type.INTEGER },
              verdict: { type: Type.STRING },
              syntaxFeedback: { type: Type.STRING },
              logicFeedback: { type: Type.STRING },
              nextHint: { type: Type.STRING },
              improvedApproach: { type: Type.STRING },
            },
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim());
      res.json({ evaluation: parsed });
    } catch (err) {
      handleAiError(res, err);
    }
  });

  app.post('/api/sql/mentor/revision-topics', async (req: Request, res: Response) => {
    try {
      const ai = getAiClient();
      if (!ai) {
        return res.status(503).json({ error: 'GEMINI_API_KEY is not configured on the server.' });
      }

      const { context } = req.body as { context?: unknown };
      const safeCtx = sanitizeSqlContext(context);

      const prompt = `Recommend 3 to 4 prioritized SQL revision drills for this learner:
- Level: ${safeCtx.learningLevel || 'Foundational Learner'}
- Weak Areas: ${safeCtx.weakAreas?.join(', ') || 'None flagged yet'}
- Completed Topics: ${safeCtx.completedTopics?.join(', ') || 'None yet'}
- Accuracy: ${safeCtx.recentAccuracy ?? 'N/A'}%
- Available Databases: SalesDB, HRDB, MarketingDB, AutoSalesDB`;

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          systemInstruction: buildSqlMentorSystemInstruction(safeCtx),
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              summary: { type: Type.STRING },
              recommendations: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    topic: { type: Type.STRING },
                    priority: { type: Type.STRING },
                    database: { type: Type.STRING },
                    reason: { type: Type.STRING },
                    miniDrillPrompt: { type: Type.STRING },
                    recommendedLessonTitle: { type: Type.STRING },
                  },
                },
              },
            },
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim());
      res.json({ revision: parsed });
    } catch (err) {
      handleAiError(res, err);
    }
  });

  app.post('/api/sql/mentor/learning-plan', async (req: Request, res: Response) => {
    try {
      const ai = getAiClient();
      if (!ai) {
        return res.status(503).json({ error: 'GEMINI_API_KEY is not configured on the server.' });
      }

      const { focusGoal, targetRole, context } = req.body as {
        focusGoal?: string;
        targetRole?: string;
        context?: unknown;
      };
      const safeCtx = sanitizeSqlContext(context);

      const prompt = `Build a focused 4-step personalized SQL Study Plan for this learner:
- Focus Goal: ${sanitizeText(focusGoal, 400) || 'Master Analytical SQL, CTEs, and Window Functions'}
- Target Role: ${sanitizeText(targetRole, 120) || 'Data / BI Analyst'}
- Current Phase: ${safeCtx.currentPhase || 'Week 1'}
- Weak Areas: ${safeCtx.weakAreas?.join(', ') || 'None flagged'}

Use ONLY SalesDB, HRDB, MarketingDB, or AutoSalesDB in each step's database and practicalExampleSql.`;

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          systemInstruction: buildSqlMentorSystemInstruction(safeCtx),
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              planTitle: { type: Type.STRING },
              targetOutcome: { type: Type.STRING },
              steps: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    topic: { type: Type.STRING },
                    difficulty: { type: Type.STRING },
                    database: { type: Type.STRING },
                    explanation: { type: Type.STRING },
                    practicalExampleSql: { type: Type.STRING },
                    exercisePrompt: { type: Type.STRING },
                    completionCriteria: { type: Type.STRING },
                    revisionExercise: { type: Type.STRING },
                  },
                },
              },
            },
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim());
      res.json({ plan: parsed });
    } catch (err) {
      handleAiError(res, err);
    }
  });

  app.post('/api/sql/mentor/explain-error', async (req: Request, res: Response) => {
    try {
      const ai = getAiClient();
      if (!ai) {
        return res.status(503).json({ error: 'GEMINI_API_KEY is not configured on the server.' });
      }

      const { query, errorMessage, databaseName, schemaSummary } = req.body as {
        query?: string;
        errorMessage?: string;
        databaseName?: string;
        schemaSummary?: string;
      };

      if (!errorMessage || typeof errorMessage !== 'string') {
        return res.status(400).json({ error: 'errorMessage is required.' });
      }

      const prompt = `Explain this SQLite 3 query error clearly and concisely for a Data Analyst learner:
Database: ${sanitizeText(databaseName, 80) || 'SalesDB'}
Error Message: ${errorMessage.slice(0, 1000)}
Query:
${sanitizeText(query, 3000) || '(not provided)'}
${sanitizeText(schemaSummary, 6000) ? `\nSchema:\n${sanitizeText(schemaSummary, 6000)}` : ''}

Explain:
1. Why SQLite threw this error.
2. Which exact table/column/clause to check.
3. A hint or minimal fix pattern without dumping an unrelated query.`;

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
      });

      res.json({ explanation: response.text ?? 'Unable to explain error.' });
    } catch (err) {
      handleAiError(res, err);
    }
  });

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Data Learning Studio server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
