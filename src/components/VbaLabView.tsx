import { useState } from 'react';
import Editor from '@monaco-editor/react';
import {
  CheckCircle2,
  CircleDot,
  Play,
  RotateCcw,
  Terminal,
  Variable,
} from 'lucide-react';
import { colIndexToLetter, parseCellKey, toCellKey } from '../excel/excelEngine';
import { useApp } from '../state/AppContext';

interface GridCellState {
  value: string | number;
  bold?: boolean;
  bgColor?: string;
}

type SandboxGrid = Record<string, GridCellState>;

interface VbaExercise {
  id: string;
  title: string;
  goal: string;
  starterCode: string;
  initialGrid: SandboxGrid;
  verify: (grid: SandboxGrid, logs: string[]) => boolean;
}

const INITIAL_REPORT_GRID: SandboxGrid = {
  A1: { value: 'SalesRep' },
  B1: { value: 'Revenue' },
  C1: { value: 'Status' },
  A2: { value: 'Elena' },
  B2: { value: 1450 },
  C2: { value: '' },
  A3: { value: 'Marcus' },
  B3: { value: 780 },
  C3: { value: '' },
  A4: { value: 'Priya' },
  B4: { value: 2100 },
  C4: { value: '' },
  A5: { value: 'Liam' },
  B5: { value: 920 },
  C5: { value: '' },
};

const VBA_EXERCISES: VbaExercise[] = [
  {
    id: 'vba_ex_1',
    title: 'Exercise 1: Style Header Row & Flag High Revenue',
    goal: 'Make A1:C1 bold, loop For r = 2 To 5, and write "Top" in Column C (Cells(r, 3)) whenever Revenue (Cells(r, 2)) >= 1000, else "Standard".',
    starterCode: `Sub FormatSalesReport()
    Range("A1:C1").Font.Bold = True
    Range("A1:C1").Interior.Color = "#065F46"

    Dim r As Integer
    For r = 2 To 5
        If Cells(r, 2).Value >= 1000 Then
            Cells(r, 3).Value = "Top"
            Cells(r, 2).Interior.Color = "#064E3B"
        Else
            Cells(r, 3).Value = "Standard"
        End If
    Next r

    Debug.Print "Formatted rows 2 to 5 successfully."
End Sub`,
    initialGrid: INITIAL_REPORT_GRID,
    verify: (grid) =>
      Boolean(grid.A1?.bold) &&
      grid.C2?.value === 'Top' &&
      grid.C3?.value === 'Standard' &&
      grid.C4?.value === 'Top' &&
      grid.C5?.value === 'Standard',
  },
  {
    id: 'vba_ex_2',
    title: 'Exercise 2: Running Total & Commission Bonus Macro',
    goal: 'Loop rows 2 to 5, calculate 10% commission in Cells(r, 3).Value = Cells(r, 2).Value * 0.1, and write total revenue to B6.',
    starterCode: `Sub ComputeCommissions()
    Dim r As Integer
    Dim totalRev As Double
    totalRev = 0

    For r = 2 To 5
        totalRev = totalRev + Cells(r, 2).Value
        Cells(r, 3).Value = Cells(r, 2).Value * 0.1
    Next r

    Cells(6, 1).Value = "Total"
    Cells(6, 2).Value = totalRev
    Cells(6, 2).Font.Bold = True
    Debug.Print "Total Revenue = " & totalRev
End Sub`,
    initialGrid: {
      ...INITIAL_REPORT_GRID,
      C1: { value: 'Commission' },
    },
    verify: (grid) =>
      Number(grid.C2?.value) === 145 &&
      Number(grid.C4?.value) === 210 &&
      Number(grid.B6?.value) === 5250,
  },
  {
    id: 'vba_ex_3',
    title: 'Exercise 3: Do While Loop Counter',
    goal: 'Use a Do While loop to populate A2:A5 with sequential batch IDs ("Batch-1" .. "Batch-4").',
    starterCode: `Sub FillBatches()
    Dim i As Integer
    i = 2
    Do While i <= 5
        Cells(i, 1).Value = "Batch-" & (i - 1)
        i = i + 1
    Loop
    Debug.Print "Batch loop completed."
End Sub`,
    initialGrid: {
      A1: { value: 'BatchCode' },
      B1: { value: 'Status' },
    },
    verify: (grid) =>
      grid.A2?.value === 'Batch-1' &&
      grid.A3?.value === 'Batch-2' &&
      grid.A4?.value === 'Batch-3' &&
      grid.A5?.value === 'Batch-4',
  },
];

// Safe sandboxed VBA subset interpreter
function executeVbaMacro(
  code: string,
  baseGrid: SandboxGrid
): {
  grid: SandboxGrid;
  logs: string[];
  vars: Record<string, string | number>;
  error?: string;
} {
  const grid: SandboxGrid = JSON.parse(JSON.stringify(baseGrid));
  const logs: string[] = [];
  const vars: Record<string, string | number> = {};

  const lines = code
    .split(/\r?\n/)
    .map((l) => l.replace(/'.*$/, '').trim())
    .filter((l) => l.length > 0);

  const expandRangeKeys = (rangeArg: string): string[] => {
    const clean = rangeArg.replace(/["']/g, '').trim().toUpperCase();
    const parts = clean.split(':');
    if (parts.length === 1) return parseCellKey(parts[0]) ? [parts[0]] : [];
    const a = parseCellKey(parts[0]);
    const b = parseCellKey(parts[1]);
    if (!a || !b) return [];
    const keys: string[] = [];
    for (let r = Math.min(a.row, b.row); r <= Math.max(a.row, b.row); r++) {
      for (let c = Math.min(a.col, b.col); c <= Math.max(a.col, b.col); c++) {
        keys.push(toCellKey(r, c));
      }
    }
    return keys;
  };

  const evalExpr = (rawExpr: string): string | number => {
    let expr = rawExpr.trim();
    // Replace Cells(r, c).Value or Cells(r, c)
    expr = expr.replace(/Cells\(([^,]+),([^)]+)\)(?:\.Value)?/gi, (_m, rArg, cArg) => {
      const rVal = Math.round(Number(evalExpr(rArg)));
      const cVal = Math.round(Number(evalExpr(cArg)));
      const key = toCellKey(Math.max(0, rVal - 1), Math.max(0, cVal - 1));
      const v = grid[key]?.value ?? '';
      return typeof v === 'number' ? String(v) : JSON.stringify(String(v));
    });
    // Replace Range("A1").Value
    expr = expr.replace(/Range\(["']([^"']+)["']\)(?:\.Value)?/gi, (_m, ref) => {
      const v = grid[ref.toUpperCase()]?.value ?? '';
      return typeof v === 'number' ? String(v) : JSON.stringify(String(v));
    });
    // Replace VBA `&` string concatenation with `+`
    expr = expr.replace(/\s&\s/g, ' + ');
    // Replace declared variables
    for (const [vName, vVal] of Object.entries(vars)) {
      const re = new RegExp(`\\b${vName}\\b`, 'g');
      expr = expr.replace(re, typeof vVal === 'number' ? String(vVal) : JSON.stringify(String(vVal)));
    }
    // Replace True/False
    expr = expr.replace(/\bTrue\b/gi, 'true').replace(/\bFalse\b/gi, 'false');
    // Safe eval of simple arithmetic / string concatenation
    try {
      const fn = new Function(`"use strict"; return (${expr});`);
      const out = fn();
      return typeof out === 'number' || typeof out === 'string' ? out : String(out ?? '');
    } catch {
      return expr.replace(/^["']|["']$/g, '');
    }
  };

  const evalCondition = (condRaw: string): boolean => {
    let cond = condRaw.trim();
    cond = cond.replace(/Cells\(([^,]+),([^)]+)\)(?:\.Value)?/gi, (_m, rArg, cArg) => {
      const rVal = Math.round(Number(evalExpr(rArg)));
      const cVal = Math.round(Number(evalExpr(cArg)));
      const key = toCellKey(Math.max(0, rVal - 1), Math.max(0, cVal - 1));
      const v = grid[key]?.value ?? '';
      return typeof v === 'number' ? String(v) : JSON.stringify(String(v));
    });
    cond = cond.replace(/Range\(["']([^"']+)["']\)(?:\.Value)?/gi, (_m, ref) => {
      const v = grid[ref.toUpperCase()]?.value ?? '';
      return typeof v === 'number' ? String(v) : JSON.stringify(String(v));
    });
    for (const [vName, vVal] of Object.entries(vars)) {
      cond = cond.replace(
        new RegExp(`\\b${vName}\\b`, 'g'),
        typeof vVal === 'number' ? String(vVal) : JSON.stringify(String(vVal))
      );
    }
    cond = cond
      .replace(/<>/g, '!==')
      .replace(/(?<![<>!])=(?!=)/g, '===')
      .replace(/\bAND\b/gi, '&&')
      .replace(/\bOR\b/gi, '||');
    try {
      return Boolean(new Function(`"use strict"; return (${cond});`)());
    } catch {
      return false;
    }
  };

  const resolveTargetKeys = (lhs: string): { keys: string[]; prop: 'value' | 'bold' | 'bgColor' } | null => {
    const trimmed = lhs.trim();
    let prop: 'value' | 'bold' | 'bgColor' = 'value';
    if (/\.Font\.Bold$/i.test(trimmed)) prop = 'bold';
    else if (/\.Interior\.Color$/i.test(trimmed)) prop = 'bgColor';

    const rangeMatch = trimmed.match(/^Range\(["']([^"']+)["']\)/i);
    if (rangeMatch) {
      return { keys: expandRangeKeys(rangeMatch[1]), prop };
    }
    const cellsMatch = trimmed.match(/^Cells\(([^,]+),([^)]+)\)/i);
    if (cellsMatch) {
      const rVal = Math.round(Number(evalExpr(cellsMatch[1])));
      const cVal = Math.round(Number(evalExpr(cellsMatch[2])));
      if (rVal >= 1 && cVal >= 1) {
        return { keys: [toCellKey(rVal - 1, cVal - 1)], prop };
      }
    }
    return null;
  };

  let stepsGuard = 0;
  const runBlock = (startIdx: number, endIdx: number) => {
    let i = startIdx;
    while (i <= endIdx) {
      if (++stepsGuard > 4000) throw new Error('Infinite loop safety guard triggered (>4000 steps).');
      const line = lines[i];

      if (/^(Sub |End Sub)/i.test(line)) {
        i++;
        continue;
      }
      if (/^Dim\s+/i.test(line)) {
        const m = line.match(/^Dim\s+([A-Za-z_][A-Za-z0-9_]*)/i);
        if (m) vars[m[1]] = 0;
        i++;
        continue;
      }
      if (/^(Debug\.Print|MsgBox)\s+/i.test(line)) {
        const arg = line.replace(/^(Debug\.Print|MsgBox)\s+/i, '');
        logs.push(String(evalExpr(arg)));
        i++;
        continue;
      }
      // For ... To ... Next
      const forMatch = line.match(/^For\s+([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.+?)\s+To\s+(.+)$/i);
      if (forMatch) {
        const varName = forMatch[1];
        const fromVal = Number(evalExpr(forMatch[2]));
        const toVal = Number(evalExpr(forMatch[3]));
        let depth = 1;
        let closeIdx = i + 1;
        while (closeIdx <= endIdx && depth > 0) {
          if (/^For\s+/i.test(lines[closeIdx])) depth++;
          else if (/^Next\b/i.test(lines[closeIdx])) depth--;
          if (depth === 0) break;
          closeIdx++;
        }
        for (let v = fromVal; v <= toVal; v++) {
          vars[varName] = v;
          runBlock(i + 1, closeIdx - 1);
        }
        i = closeIdx + 1;
        continue;
      }
      // Do While ... Loop
      const doMatch = line.match(/^Do\s+While\s+(.+)$/i);
      if (doMatch) {
        let depth = 1;
        let closeIdx = i + 1;
        while (closeIdx <= endIdx && depth > 0) {
          if (/^Do\s+While/i.test(lines[closeIdx])) depth++;
          else if (/^Loop\b/i.test(lines[closeIdx])) depth--;
          if (depth === 0) break;
          closeIdx++;
        }
        let loopGuard = 0;
        while (evalCondition(doMatch[1])) {
          if (++loopGuard > 500) throw new Error('Do While loop exceeded 500 iterations.');
          runBlock(i + 1, closeIdx - 1);
        }
        i = closeIdx + 1;
        continue;
      }
      // If ... Then ... Else ... End If
      const ifMatch = line.match(/^If\s+(.+)\s+Then$/i);
      if (ifMatch) {
        let depth = 1;
        let elseIdx = -1;
        let endIfIdx = i + 1;
        while (endIfIdx <= endIdx && depth > 0) {
          if (/^If\s+.+\s+Then$/i.test(lines[endIfIdx])) depth++;
          else if (/^Else$/i.test(lines[endIfIdx]) && depth === 1) elseIdx = endIfIdx;
          else if (/^End\s+If$/i.test(lines[endIfIdx])) depth--;
          if (depth === 0) break;
          endIfIdx++;
        }
        if (evalCondition(ifMatch[1])) {
          const stop = elseIdx !== -1 ? elseIdx - 1 : endIfIdx - 1;
          runBlock(i + 1, stop);
        } else if (elseIdx !== -1) {
          runBlock(elseIdx + 1, endIfIdx - 1);
        }
        i = endIfIdx + 1;
        continue;
      }

      // Assignment (LHS = RHS)
      const eqPos = line.indexOf('=');
      if (eqPos > 0) {
        const lhs = line.slice(0, eqPos).trim();
        const rhs = line.slice(eqPos + 1).trim();
        const target = resolveTargetKeys(lhs);
        const val = evalExpr(rhs);
        if (target) {
          for (const k of target.keys) {
            const cur = grid[k] || { value: '' };
            if (target.prop === 'bold') {
              grid[k] = { ...cur, bold: String(val).toLowerCase() === 'true' };
            } else if (target.prop === 'bgColor') {
              grid[k] = { ...cur, bgColor: String(val) };
            } else {
              grid[k] = { ...cur, value: val };
            }
          }
        } else if (/^[A-Za-z_][A-Za-z0-9_]*$/.test(lhs)) {
          vars[lhs] = val;
        }
      }
      i++;
    }
  };

  try {
    runBlock(0, lines.length - 1);
    return { grid, logs, vars };
  } catch (err) {
    return {
      grid,
      logs,
      vars,
      error: err instanceof Error ? err.message : 'VBA execution error',
    };
  }
}

export function VbaLabView() {
  const { settings, progress, markVbaTaskCompleted } = useApp();
  const [selectedExId, setSelectedExId] = useState<string>(VBA_EXERCISES[0].id);
  const exercise = VBA_EXERCISES.find((e) => e.id === selectedExId) || VBA_EXERCISES[0];

  const [code, setCode] = useState<string>(exercise.starterCode);
  const [grid, setGrid] = useState<SandboxGrid>(exercise.initialGrid);
  const [logs, setLogs] = useState<string[]>([]);
  const [vars, setVars] = useState<Record<string, string | number>>({});
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [recording, setRecording] = useState(false);
  const [recordedLines, setRecordedLines] = useState<string[]>([]);
  const [passedEx, setPassedEx] = useState(false);

  const loadExercise = (ex: VbaExercise) => {
    setSelectedExId(ex.id);
    setCode(ex.starterCode);
    setGrid(ex.initialGrid);
    setLogs([]);
    setVars({});
    setErrorMsg(null);
    setPassedEx(false);
  };

  const handleRunMacro = () => {
    const res = executeVbaMacro(code, exercise.initialGrid);
    setGrid(res.grid);
    setLogs(res.logs);
    setVars(res.vars);
    setErrorMsg(res.error || null);
    const ok = !res.error && exercise.verify(res.grid, res.logs);
    setPassedEx(ok);
    if (ok) {
      void markVbaTaskCompleted(exercise.id);
    }
  };

  const recordAction = (snippet: string) => {
    if (!recording) return;
    setRecordedLines((prev) => [...prev, `    ${snippet}`]);
  };

  const stopRecordingAndApply = () => {
    setRecording(false);
    if (recordedLines.length > 0) {
      const macro = `Sub RecordedMacro()\n${recordedLines.join('\n')}\n    Debug.Print "Recorded macro finished."\nEnd Sub`;
      setCode(macro);
      setRecordedLines([]);
    }
  };

  return (
    <div className="h-full overflow-y-auto p-5 space-y-5 bg-slate-50 dark:bg-[#0B1120]">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-display text-xl font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <Terminal className="w-5 h-5 text-emerald-500" /> Level 8 · VBA Automation & Macro Lab
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-2xl">
            Record simulated Excel actions into VBA code, edit loops & conditionals (<code className="font-mono">Sub</code>, <code className="font-mono">Dim</code>, <code className="font-mono">For/Next</code>, <code className="font-mono">Do While</code>, <code className="font-mono">If/Else</code>, <code className="font-mono">Range</code>, <code className="font-mono">Cells</code>), and execute safely on the live sandbox grid. Note: Full ActiveX/COM and <code className="font-mono">.xlsm</code> workbook hooks require desktop Microsoft Excel.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          {!recording ? (
            <button
              type="button"
              onClick={() => {
                setRecording(true);
                setRecordedLines([]);
              }}
              className="px-3 py-1.5 rounded border border-rose-500/40 text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 flex items-center gap-1.5"
            >
              <CircleDot className="w-3.5 h-3.5" /> Record Macro
            </button>
          ) : (
            <button
              type="button"
              onClick={stopRecordingAndApply}
              className="px-3 py-1.5 rounded bg-rose-600 text-white font-medium flex items-center gap-1.5"
            >
              Stop Recording ({recordedLines.length} actions)
            </button>
          )}
          <button
            type="button"
            onClick={() => loadExercise(exercise)}
            className="px-3 py-1.5 rounded border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-1"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Reset Grid
          </button>
          <button
            type="button"
            onClick={handleRunMacro}
            className="px-4 py-1.5 rounded bg-emerald-600 hover:bg-emerald-500 text-white font-medium flex items-center gap-1.5"
          >
            <Play className="w-3.5 h-3.5" /> Run Macro (F5)
          </button>
        </div>
      </div>

      {/* Macro Recorder Quick Actions */}
      {recording && (
        <div className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/30 flex flex-wrap items-center gap-2 text-xs">
          <span className="font-semibold text-rose-600 dark:text-rose-300 mr-2">
            Recorder Active — click actions to capture VBA:
          </span>
          <button
            type="button"
            onClick={() => recordAction('Range("A1:C1").Font.Bold = True')}
            className="px-2.5 py-1 rounded bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700"
          >
            Bold Headers (A1:C1)
          </button>
          <button
            type="button"
            onClick={() => recordAction('Range("A1:C1").Interior.Color = "#065F46"')}
            className="px-2.5 py-1 rounded bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700"
          >
            Color Header Green
          </button>
          <button
            type="button"
            onClick={() => recordAction('Cells(2, 3).Value = "Reviewed"')}
            className="px-2.5 py-1 rounded bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700"
          >
            Write "Reviewed" to C2
          </button>
        </div>
      )}

      {/* Guided VBA Exercises */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {VBA_EXERCISES.map((ex) => {
          const isCurrent = ex.id === selectedExId;
          const isDone = progress.completedVbaTaskIds.includes(ex.id);
          return (
            <button
              key={ex.id}
              type="button"
              onClick={() => loadExercise(ex)}
              className={`p-3.5 rounded-lg border text-left text-xs space-y-1.5 transition-colors ${
                isCurrent
                  ? 'bg-white dark:bg-[#0F172A] border-emerald-500'
                  : 'bg-white dark:bg-[#0F172A] border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
              }`}
            >
              <div className="flex items-center justify-between gap-2 font-semibold text-slate-900 dark:text-slate-100">
                <span>{ex.title}</span>
                {isDone && <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />}
              </div>
              <p className="text-slate-500 dark:text-slate-400 leading-relaxed">{ex.goal}</p>
            </button>
          );
        })}
      </div>

      {/* Main Split: VBA Editor + Sandbox Grid & Watch */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Monaco VBA Editor */}
        <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] overflow-hidden flex flex-col min-h-[380px]">
          <div className="px-3.5 py-2 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs">
            <span className="font-mono font-semibold text-slate-700 dark:text-slate-200">
              Module1 (Code)
            </span>
            {passedEx && (
              <span className="text-emerald-600 dark:text-emerald-400 font-medium flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" /> Exercise Verified
              </span>
            )}
          </div>
          <div className="flex-1 min-h-[330px]">
            <Editor
              height="340px"
              defaultLanguage="vb"
              theme={settings.theme === 'dark' ? 'vs-dark' : 'light'}
              value={code}
              onChange={(v) => setCode(v || '')}
              options={{
                minimap: { enabled: false },
                fontSize: 13,
                lineNumbers: 'on',
                scrollBeyondLastLine: false,
                automaticLayout: true,
              }}
            />
          </div>
        </div>

        {/* Sandbox Output Sheet + Immediate Window + Watch */}
        <div className="space-y-4">
          <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] overflow-hidden">
            <div className="px-3.5 py-2 border-b border-slate-200 dark:border-slate-800 text-xs font-semibold">
              Target Worksheet Preview (Rows 1–6 × A–C)
            </div>
            <table className="w-full text-xs border-collapse">
              <thead className="bg-slate-100 dark:bg-slate-900 text-slate-500 font-mono">
                <tr>
                  <th className="w-10 py-1.5 border-b border-r border-slate-200 dark:border-slate-800" />
                  {[0, 1, 2].map((c) => (
                    <th
                      key={c}
                      className="py-1.5 border-b border-r border-slate-200 dark:border-slate-800"
                    >
                      {colIndexToLetter(c)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {[0, 1, 2, 3, 4, 5].map((r) => (
                  <tr key={r}>
                    <th className="py-1.5 bg-slate-100 dark:bg-slate-900 font-mono font-normal text-slate-500 border-b border-r border-slate-200 dark:border-slate-800">
                      {r + 1}
                    </th>
                    {[0, 1, 2].map((c) => {
                      const k = toCellKey(r, c);
                      const cell = grid[k];
                      return (
                        <td
                          key={k}
                          style={{ backgroundColor: cell?.bgColor }}
                          className={`px-2.5 py-1.5 border-b border-r border-slate-200 dark:border-slate-800 ${
                            cell?.bold ? 'font-bold' : ''
                          } ${typeof cell?.value === 'number' ? 'text-right font-mono tabular-nums' : ''}`}
                        >
                          {cell?.value ?? ''}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {errorMsg && (
            <div className="p-3 rounded bg-rose-500/10 border border-rose-500/30 text-xs text-rose-500 font-mono">
              {errorMsg}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {/* Immediate Console */}
            <div className="rounded-lg bg-slate-950 border border-slate-800 p-3 space-y-1.5">
              <div className="text-[11px] font-semibold text-emerald-400 uppercase tracking-wider">
                Immediate Window (Debug.Print)
              </div>
              <div className="text-xs font-mono text-slate-200 space-y-1 min-h-[70px]">
                {logs.length === 0 ? (
                  <span className="text-slate-500">Run macro to view Debug.Print output...</span>
                ) : (
                  logs.map((l, idx) => <div key={idx}>&gt; {l}</div>)
                )}
              </div>
            </div>

            {/* Variables Watch */}
            <div className="rounded-lg bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 p-3 space-y-1.5">
              <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider flex items-center gap-1">
                <Variable className="w-3.5 h-3.5" /> Variable Watch
              </div>
              <div className="text-xs font-mono space-y-1 min-h-[70px]">
                {Object.keys(vars).length === 0 ? (
                  <span className="text-slate-400 font-sans">No Dim variables captured yet.</span>
                ) : (
                  Object.entries(vars).map(([k, v]) => (
                    <div key={k} className="flex justify-between">
                      <span className="text-sky-600 dark:text-sky-400">{k}</span>
                      <span>{String(v)}</span>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
