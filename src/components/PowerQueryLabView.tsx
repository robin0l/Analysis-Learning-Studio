import { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Code2,
  Database,
  Download,
  Filter,
  GitMerge,
  Layers,
  Plus,
  RotateCcw,
  Split,
  Trash2,
  Wand2,
} from 'lucide-react';
import { toCellKey } from '../excel/excelEngine';
import type { CellData, WorksheetData } from '../excel/types';
import { useApp } from '../state/AppContext';

type RowObj = Record<string, string | number | null>;

interface PqDataset {
  id: string;
  name: string;
  description: string;
  columns: string[];
  rows: RowObj[];
}

const PQ_DATASETS: PqDataset[] = [
  {
    id: 'pq_messy_customers',
    name: 'Messy_CRM_Export.csv',
    description: 'Contains leading blank rows, duplicate records, null phones, full names to split, and mixed case.',
    columns: ['CustomerID', 'FullName', 'Region', 'Phone', 'Spend'],
    rows: [
      { CustomerID: null, FullName: null, Region: null, Phone: null, Spend: null },
      { CustomerID: 'C-01', FullName: 'Alice Johnson', Region: 'north', Phone: '555-0101', Spend: 1200 },
      { CustomerID: 'C-02', FullName: 'Bob Smith', Region: 'west', Phone: null, Spend: 850 },
      { CustomerID: 'C-01', FullName: 'Alice Johnson', Region: 'north', Phone: '555-0101', Spend: 1200 },
      { CustomerID: 'C-03', FullName: 'Carol Davis', Region: 'east', Phone: '555-0103', Spend: 2100 },
      { CustomerID: 'C-04', FullName: 'David Lee', Region: 'north', Phone: null, Spend: 640 },
    ],
  },
  {
    id: 'pq_jan_sales',
    name: 'Sales_Jan_2026',
    description: 'January regional sales table (ready to Append with Feb & Mar, or Merge with Targets).',
    columns: ['Month', 'Region', 'Category', 'Revenue'],
    rows: [
      { Month: '2026-01', Region: 'North', Category: 'Software', Revenue: 14500 },
      { Month: '2026-01', Region: 'West', Category: 'Hardware', Revenue: 9800 },
      { Month: '2026-01', Region: 'North', Category: 'Services', Revenue: 6200 },
    ],
  },
  {
    id: 'pq_feb_sales',
    name: 'Sales_Feb_2026',
    description: 'February regional sales table.',
    columns: ['Month', 'Region', 'Category', 'Revenue'],
    rows: [
      { Month: '2026-02', Region: 'North', Category: 'Software', Revenue: 16200 },
      { Month: '2026-02', Region: 'South', Category: 'Hardware', Revenue: 11400 },
    ],
  },
  {
    id: 'pq_wide_budget',
    name: 'Wide_Quarterly_Budget',
    description: 'Wide cross-tab table with Q1..Q4 columns ideal for practicing Unpivot Columns.',
    columns: ['Department', 'Q1', 'Q2', 'Q3', 'Q4'],
    rows: [
      { Department: 'Analytics', Q1: 24000, Q2: 26000, Q3: 28000, Q4: 31000 },
      { Department: 'Marketing', Q1: 18000, Q2: 22000, Q3: 25000, Q4: 29000 },
      { Department: 'Engineering', Q1: 42000, Q2: 42000, Q3: 45000, Q4: 48000 },
    ],
  },
];

const MERGE_LOOKUP_REGIONS: Record<string, string> = {
  North: 'VP: Elena Rostova',
  north: 'VP: Elena Rostova',
  West: 'VP: Marcus Vance',
  west: 'VP: Marcus Vance',
  East: 'VP: Priya Nair',
  east: 'VP: Priya Nair',
  South: 'VP: Liam OConnor',
  south: 'VP: Liam OConnor',
};

type PqStep =
  | { id: string; type: 'removeBlankRows'; label: string }
  | { id: string; type: 'removeDuplicates'; column: string; label: string }
  | { id: string; type: 'handleNulls'; column: string; replacement: string; label: string }
  | { id: string; type: 'trimUpper'; column: string; mode: 'upper' | 'proper'; label: string }
  | { id: string; type: 'splitColumn'; column: string; delimiter: string; label: string }
  | { id: string; type: 'mergeColumns'; col1: string; col2: string; newName: string; label: string }
  | { id: string; type: 'replaceValue'; column: string; find: string; replace: string; label: string }
  | { id: string; type: 'filterRows'; column: string; operator: 'equals' | 'gt' | 'notNull'; value: string; label: string }
  | { id: string; type: 'removeColumn'; column: string; label: string }
  | { id: string; type: 'changeType'; column: string; targetType: 'number' | 'text'; label: string }
  | { id: string; type: 'groupBy'; groupCol: string; valCol: string; agg: 'SUM' | 'COUNT' | 'AVG'; label: string }
  | { id: string; type: 'unpivot'; idCol: string; label: string }
  | { id: string; type: 'append'; datasetId: string; label: string }
  | { id: string; type: 'mergeLookup'; keyCol: string; label: string }
  | { id: string; type: 'conditionalCol'; newCol: string; sourceCol: string; threshold: number; label: string };

interface PqMission {
  id: string;
  title: string;
  datasetId: string;
  goal: string;
  check: (steps: PqStep[], outputCols: string[], outputRows: RowObj[]) => boolean;
}

const PQ_MISSIONS: PqMission[] = [
  {
    id: 'pqm_1',
    title: 'Mission 1: Clean Messy CRM Export',
    datasetId: 'pq_messy_customers',
    goal: 'Remove blank rows, remove duplicate CustomerID rows, replace null Phone values with "N/A", and split FullName into First/Last.',
    check: (steps, cols, rows) =>
      steps.some((s) => s.type === 'removeBlankRows') &&
      steps.some((s) => s.type === 'removeDuplicates') &&
      cols.some((c) => c.includes('_1')) &&
      rows.every((r) => r.Phone !== null),
  },
  {
    id: 'pqm_2',
    title: 'Mission 2: Append Monthly Sales & Group by Region',
    datasetId: 'pq_jan_sales',
    goal: 'Append Sales_Feb_2026 to Sales_Jan_2026, then Group By Region (SUM of Revenue).',
    check: (steps) =>
      steps.some((s) => s.type === 'append') && steps.some((s) => s.type === 'groupBy'),
  },
  {
    id: 'pqm_3',
    title: 'Mission 3: Unpivot Wide Quarterly Budget',
    datasetId: 'pq_wide_budget',
    goal: 'Unpivot Q1..Q4 columns into tidy Attribute (Quarter) and Value rows on Department.',
    check: (steps, cols) =>
      steps.some((s) => s.type === 'unpivot') && cols.includes('Attribute') && cols.includes('Value'),
  },
];

function runPqPipeline(dataset: PqDataset, steps: PqStep[]): { columns: string[]; rows: RowObj[]; mCode: string[] } {
  let cols = [...dataset.columns];
  let rows: RowObj[] = dataset.rows.map((r) => ({ ...r }));
  const mLines: string[] = [
    'let',
    `    Source = Excel.CurrentWorkbook(){[Name="${dataset.name}"]}[Content],`,
  ];
  let prevStepVar = 'Source';

  steps.forEach((step, idx) => {
    const stepVar = `Step${idx + 1}_${step.type}`;
    switch (step.type) {
      case 'removeBlankRows': {
        rows = rows.filter((r) => cols.some((c) => r[c] !== null && r[c] !== ''));
        mLines.push(`    ${stepVar} = Table.SelectRows(${prevStepVar}, each not List.IsEmpty(List.RemoveMatchingItems(Record.FieldValues(_), {"", null}))),`);
        break;
      }
      case 'removeDuplicates': {
        const seen = new Set<string>();
        rows = rows.filter((r) => {
          const k = String(r[step.column] ?? '');
          if (seen.has(k)) return false;
          seen.add(k);
          return true;
        });
        mLines.push(`    ${stepVar} = Table.Distinct(${prevStepVar}, {"${step.column}"}),`);
        break;
      }
      case 'handleNulls': {
        rows = rows.map((r) => ({
          ...r,
          [step.column]: r[step.column] === null || r[step.column] === '' ? step.replacement : r[step.column],
        }));
        mLines.push(`    ${stepVar} = Table.ReplaceValue(${prevStepVar}, null, "${step.replacement}", Replacer.ReplaceValue, {"${step.column}"}),`);
        break;
      }
      case 'trimUpper': {
        rows = rows.map((r) => {
          const v = String(r[step.column] ?? '').trim();
          const out =
            step.mode === 'upper'
              ? v.toUpperCase()
              : v.replace(/\b\w/g, (ch) => ch.toUpperCase());
          return { ...r, [step.column]: out };
        });
        mLines.push(`    ${stepVar} = Table.TransformColumns(${prevStepVar}, {{"${step.column}", ${step.mode === 'upper' ? 'Text.Upper' : 'Text.Proper'}, type text}}),`);
        break;
      }
      case 'splitColumn': {
        const c1 = `${step.column}_1`;
        const c2 = `${step.column}_2`;
        const cIdx = cols.indexOf(step.column);
        if (cIdx >= 0) {
          cols = [...cols.slice(0, cIdx), c1, c2, ...cols.slice(cIdx + 1)];
          rows = rows.map((r) => {
            const parts = String(r[step.column] ?? '').split(step.delimiter);
            const next = { ...r };
            delete next[step.column];
            next[c1] = parts[0]?.trim() || '';
            next[c2] = parts.slice(1).join(step.delimiter).trim() || '';
            return next;
          });
        }
        mLines.push(`    ${stepVar} = Table.SplitColumn(${prevStepVar}, "${step.column}", Splitter.SplitTextByDelimiter("${step.delimiter}", QuoteStyle.Csv), {"${c1}", "${c2}"}),`);
        break;
      }
      case 'mergeColumns': {
        if (!cols.includes(step.newName)) cols = [...cols, step.newName];
        rows = rows.map((r) => ({
          ...r,
          [step.newName]: `${r[step.col1] ?? ''} - ${r[step.col2] ?? ''}`.trim(),
        }));
        mLines.push(`    ${stepVar} = Table.CombineColumns(${prevStepVar}, {"${step.col1}", "${step.col2}"}, Combiner.CombineTextByDelimiter(" - ", QuoteStyle.None), "${step.newName}"),`);
        break;
      }
      case 'replaceValue': {
        rows = rows.map((r) => ({
          ...r,
          [step.column]:
            r[step.column] !== null && r[step.column] !== undefined
              ? String(r[step.column]).replace(new RegExp(step.find, 'gi'), step.replace)
              : null,
        }));
        mLines.push(`    ${stepVar} = Table.ReplaceValue(${prevStepVar}, "${step.find}", "${step.replace}", Replacer.ReplaceText, {"${step.column}"}),`);
        break;
      }
      case 'filterRows': {
        rows = rows.filter((r) => {
          const val = r[step.column];
          if (step.operator === 'notNull') return val !== null && val !== '';
          if (step.operator === 'gt') return Number(val) > Number(step.value);
          return String(val ?? '').toLowerCase() === step.value.toLowerCase();
        });
        mLines.push(`    ${stepVar} = Table.SelectRows(${prevStepVar}, each [${step.column}] ${step.operator === 'gt' ? `> ${step.value}` : step.operator === 'notNull' ? '<> null' : `= "${step.value}"`}),`);
        break;
      }
      case 'removeColumn': {
        cols = cols.filter((c) => c !== step.column);
        rows = rows.map((r) => {
          const copy = { ...r };
          delete copy[step.column];
          return copy;
        });
        mLines.push(`    ${stepVar} = Table.RemoveColumns(${prevStepVar}, {"${step.column}"}),`);
        break;
      }
      case 'changeType': {
        rows = rows.map((r) => ({
          ...r,
          [step.column]:
            step.targetType === 'number'
              ? Number(r[step.column]) || 0
              : String(r[step.column] ?? ''),
        }));
        mLines.push(`    ${stepVar} = Table.TransformColumnTypes(${prevStepVar}, {{"${step.column}", ${step.targetType === 'number' ? 'type number' : 'type text'}}}),`);
        break;
      }
      case 'groupBy': {
        const groups = new Map<string, number[]>();
        for (const r of rows) {
          const k = String(r[step.groupCol] ?? '(Blank)');
          if (!groups.has(k)) groups.set(k, []);
          groups.get(k)!.push(Number(r[step.valCol]) || 0);
        }
        const aggCol = `${step.agg}_${step.valCol}`;
        cols = [step.groupCol, aggCol];
        rows = Array.from(groups.entries()).map(([k, vals]) => {
          const out =
            step.agg === 'COUNT'
              ? vals.length
              : step.agg === 'SUM'
              ? vals.reduce((a, b) => a + b, 0)
              : vals.reduce((a, b) => a + b, 0) / Math.max(1, vals.length);
          return { [step.groupCol]: k, [aggCol]: Number(out.toFixed(2)) };
        });
        mLines.push(`    ${stepVar} = Table.Group(${prevStepVar}, {"${step.groupCol}"}, {{"${aggCol}", each List.${step.agg === 'AVG' ? 'Average' : step.agg === 'COUNT' ? 'Count' : 'Sum'}([${step.valCol}]), type number}}),`);
        break;
      }
      case 'unpivot': {
        const valCols = cols.filter((c) => c !== step.idCol);
        const nextRows: RowObj[] = [];
        for (const r of rows) {
          for (const vc of valCols) {
            nextRows.push({
              [step.idCol]: r[step.idCol],
              Attribute: vc,
              Value: r[vc],
            });
          }
        }
        cols = [step.idCol, 'Attribute', 'Value'];
        rows = nextRows;
        mLines.push(`    ${stepVar} = Table.UnpivotOtherColumns(${prevStepVar}, {"${step.idCol}"}, "Attribute", "Value"),`);
        break;
      }
      case 'append': {
        const other = PQ_DATASETS.find((d) => d.id === step.datasetId);
        if (other) {
          rows = [...rows, ...other.rows.map((r) => ({ ...r }))];
        }
        mLines.push(`    ${stepVar} = Table.Combine({${prevStepVar}, ${other?.name || 'OtherTable'}}),`);
        break;
      }
      case 'mergeLookup': {
        if (!cols.includes('RegionOwner')) cols = [...cols, 'RegionOwner'];
        rows = rows.map((r) => ({
          ...r,
          RegionOwner: MERGE_LOOKUP_REGIONS[String(r[step.keyCol] ?? '')] || 'Unassigned',
        }));
        mLines.push(`    ${stepVar} = Table.NestedJoin(${prevStepVar}, {"${step.keyCol}"}, RegionOwners, {"Region"}, "Owners", JoinKind.LeftOuter),`);
        break;
      }
      case 'conditionalCol': {
        if (!cols.includes(step.newCol)) cols = [...cols, step.newCol];
        rows = rows.map((r) => ({
          ...r,
          [step.newCol]: Number(r[step.sourceCol]) >= step.threshold ? 'High Value' : 'Standard',
        }));
        mLines.push(`    ${stepVar} = Table.AddColumn(${prevStepVar}, "${step.newCol}", each if [${step.sourceCol}] >= ${step.threshold} then "High Value" else "Standard"),`);
        break;
      }
    }
    prevStepVar = stepVar;
  });

  // Clean trailing comma before `in`
  if (mLines.length > 1) {
    mLines[mLines.length - 1] = mLines[mLines.length - 1].replace(/,$/, '');
  }
  mLines.push('in', `    ${prevStepVar}`);

  return { columns: cols, rows, mCode: mLines };
}

export function PowerQueryLabView() {
  const { activeWorkbook, updateWorkbook, setActiveNav, progress, markPqTaskCompleted } = useApp();
  const [datasetId, setDatasetId] = useState<string>(PQ_DATASETS[0].id);
  const [steps, setSteps] = useState<PqStep[]>([]);
  const [selectedCol, setSelectedCol] = useState<string>('FullName');
  const [showMCode, setShowMCode] = useState(true);
  const [loadMsg, setLoadMsg] = useState<string | null>(null);

  const [filterVal, setFilterVal] = useState('1000');
  const [replaceFind, setReplaceFind] = useState('north');
  const [replaceWith, setReplaceWith] = useState('North');

  const dataset = useMemo(
    () => PQ_DATASETS.find((d) => d.id === datasetId) || PQ_DATASETS[0],
    [datasetId]
  );

  const result = useMemo(() => runPqPipeline(dataset, steps), [dataset, steps]);
  const activeCol = result.columns.includes(selectedCol) ? selectedCol : result.columns[0] || '';

  const addStep = (step: PqStep) => {
    setSteps((prev) => [...prev, step]);
    setLoadMsg(null);
  };

  const handleLoadToWorkbook = () => {
    if (!activeWorkbook) return;
    const cells: Record<string, CellData> = {};
    result.columns.forEach((col, cIdx) => {
      cells[toCellKey(0, cIdx)] = {
        raw: col,
        style: { bold: true, bgColor: '#065F46', fontColor: '#ECFDF5', borders: { bottom: true } },
      };
    });
    result.rows.forEach((row, rIdx) => {
      result.columns.forEach((col, cIdx) => {
        const val = row[col];
        if (val !== null && val !== undefined && val !== '') {
          cells[toCellKey(rIdx + 1, cIdx)] = { raw: val };
        }
      });
    });

    const sheetName = `PQ_${dataset.name.slice(0, 18)}`;
    const newSheet: WorksheetData = {
      id: `sh_pq_${Date.now()}`,
      name: sheetName,
      cells,
      colWidths: {},
      rowHeights: {},
      hiddenCols: [],
      hiddenRows: [],
      merges: [],
      freezeRow: 1,
      freezeCol: 0,
      conditionalFormats: [],
      validations: [],
    };
    updateWorkbook({
      ...activeWorkbook,
      sheets: [...activeWorkbook.sheets, newSheet],
      activeSheetId: newSheet.id,
      updatedAt: new Date().toISOString(),
    });
    setLoadMsg(`Loaded ${result.rows.length} clean rows into "${activeWorkbook.name}" -> sheet "${sheetName}".`);
  };

  return (
    <div className="h-full overflow-y-auto p-5 space-y-5 bg-slate-50 dark:bg-[#0B1120]">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-display text-xl font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <GitMerge className="w-5 h-5 text-emerald-500" /> Level 7 · Power Query ETL Lab
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-2xl">
            Build repeatable data cleaning pipelines with Applied Steps, inspect generated Power Query M code, and load transformed outputs directly into your Excel workbook. Note: Desktop Excel external connectors (SQL Server, SharePoint OAuth) are simulated locally using sample business extracts.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Choose source dataset"
            value={datasetId}
            onChange={(e) => {
              const nextId = e.target.value;
              setDatasetId(nextId);
              setSteps([]);
              setLoadMsg(null);
              const ds = PQ_DATASETS.find((d) => d.id === nextId);
              if (ds) setSelectedCol(ds.columns[0]);
            }}
            className="px-3 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-medium"
          >
            {PQ_DATASETS.map((d) => (
              <option key={d.id} value={d.id}>
                Source: {d.name}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => setSteps([])}
            className="px-3 py-1.5 rounded border border-slate-300 dark:border-slate-700 text-xs hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-1"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Reset Steps
          </button>

          <button
            type="button"
            onClick={handleLoadToWorkbook}
            className="px-3.5 py-1.5 rounded bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-medium flex items-center gap-1.5"
          >
            <Download className="w-3.5 h-3.5" /> Close & Load to Excel
          </button>
        </div>
      </div>

      {loadMsg && (
        <div className="p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/30 flex flex-wrap items-center justify-between gap-2 text-xs text-emerald-700 dark:text-emerald-300">
          <span>{loadMsg}</span>
          <button
            type="button"
            onClick={() => setActiveNav('workspace')}
            className="underline font-medium"
          >
            Open in Excel Workspace
          </button>
        </div>
      )}

      {/* Guided ETL Missions */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {PQ_MISSIONS.map((m) => {
          const isActive = m.datasetId === datasetId;
          const livePassed = isActive && m.check(steps, result.columns, result.rows);
          const alreadyDone = progress.completedPqTaskIds.includes(m.id);
          return (
            <div
              key={m.id}
              className={`p-3.5 rounded-lg border text-xs space-y-2 ${
                isActive
                  ? 'bg-white dark:bg-[#0F172A] border-emerald-500/50'
                  : 'bg-white dark:bg-[#0F172A] border-slate-200 dark:border-slate-800'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-slate-900 dark:text-slate-100">{m.title}</span>
                {(livePassed || alreadyDone) && (
                  <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                )}
              </div>
              <p className="text-slate-500 dark:text-slate-400 leading-relaxed">{m.goal}</p>
              <div className="flex items-center justify-between pt-1">
                {!isActive ? (
                  <button
                    type="button"
                    onClick={() => {
                      setDatasetId(m.datasetId);
                      setSteps([]);
                    }}
                    className="text-emerald-600 dark:text-emerald-400 font-medium hover:underline"
                  >
                    Load Mission Dataset
                  </button>
                ) : livePassed && !alreadyDone ? (
                  <button
                    type="button"
                    onClick={() => markPqTaskCompleted(m.id)}
                    className="px-2.5 py-1 rounded bg-emerald-600 text-white font-medium"
                  >
                    Save Mission Completion
                  </button>
                ) : (
                  <span className="text-slate-400">
                    {alreadyDone ? 'Completed' : 'Build steps below to complete'}
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Transformation Toolbar */}
      <div className="p-4 rounded-lg bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs">
            <span className="font-semibold text-slate-700 dark:text-slate-200">Target Column:</span>
            <select
              value={activeCol}
              onChange={(e) => setSelectedCol(e.target.value)}
              className="px-2.5 py-1 rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 font-mono"
            >
              {result.columns.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
          <button
            type="button"
            onClick={() => setShowMCode((v) => !v)}
            className="px-2.5 py-1 rounded border border-slate-300 dark:border-slate-700 text-xs flex items-center gap-1"
          >
            <Code2 className="w-3.5 h-3.5 text-sky-500" /> {showMCode ? 'Hide M Code' : 'View M Code'}
          </button>
        </div>

        <div className="flex flex-wrap gap-1.5 text-xs">
          <button
            type="button"
            onClick={() =>
              addStep({ id: `pq_${Date.now()}`, type: 'removeBlankRows', label: 'Removed Blank Rows' })
            }
            className="px-2.5 py-1.5 rounded border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            Remove Blank Rows
          </button>
          <button
            type="button"
            onClick={() =>
              addStep({
                id: `pq_${Date.now()}`,
                type: 'removeDuplicates',
                column: activeCol,
                label: `Remove Duplicates (${activeCol})`,
              })
            }
            className="px-2.5 py-1.5 rounded border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            Remove Duplicates ({activeCol})
          </button>
          <button
            type="button"
            onClick={() =>
              addStep({
                id: `pq_${Date.now()}`,
                type: 'handleNulls',
                column: activeCol,
                replacement: 'N/A',
                label: `Replace Nulls in ${activeCol} -> N/A`,
              })
            }
            className="px-2.5 py-1.5 rounded border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            Fill Nulls ("N/A")
          </button>
          <button
            type="button"
            onClick={() =>
              addStep({
                id: `pq_${Date.now()}`,
                type: 'trimUpper',
                column: activeCol,
                mode: 'proper',
                label: `Trim & Proper (${activeCol})`,
              })
            }
            className="px-2.5 py-1.5 rounded border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-1"
          >
            <Wand2 className="w-3 h-3 text-emerald-500" /> Trim & Proper
          </button>
          <button
            type="button"
            onClick={() =>
              addStep({
                id: `pq_${Date.now()}`,
                type: 'splitColumn',
                column: activeCol,
                delimiter: ' ',
                label: `Split ${activeCol} by Space`,
              })
            }
            className="px-2.5 py-1.5 rounded border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-1"
          >
            <Split className="w-3 h-3 text-sky-500" /> Split Column
          </button>
          <button
            type="button"
            onClick={() =>
              addStep({
                id: `pq_${Date.now()}`,
                type: 'removeColumn',
                column: activeCol,
                label: `Remove Column (${activeCol})`,
              })
            }
            className="px-2.5 py-1.5 rounded border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            Remove Column
          </button>
          <button
            type="button"
            onClick={() =>
              addStep({
                id: `pq_${Date.now()}`,
                type: 'changeType',
                column: activeCol,
                targetType: 'number',
                label: `Change Type: ${activeCol} -> Number`,
              })
            }
            className="px-2.5 py-1.5 rounded border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            Type: Number
          </button>
          <button
            type="button"
            onClick={() =>
              addStep({
                id: `pq_${Date.now()}`,
                type: 'groupBy',
                groupCol: result.columns[1] || result.columns[0],
                valCol: result.columns[result.columns.length - 1],
                agg: 'SUM',
                label: `Group By ${result.columns[1] || result.columns[0]} (SUM)`,
              })
            }
            className="px-2.5 py-1.5 rounded border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-1"
          >
            <Layers className="w-3 h-3 text-violet-500" /> Group By (SUM)
          </button>
          <button
            type="button"
            onClick={() =>
              addStep({
                id: `pq_${Date.now()}`,
                type: 'unpivot',
                idCol: result.columns[0],
                label: `Unpivot Other Columns (Keep ${result.columns[0]})`,
              })
            }
            className="px-2.5 py-1.5 rounded border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            Unpivot Columns
          </button>
          <button
            type="button"
            onClick={() =>
              addStep({
                id: `pq_${Date.now()}`,
                type: 'append',
                datasetId: 'pq_feb_sales',
                label: 'Append Sales_Feb_2026',
              })
            }
            className="px-2.5 py-1.5 rounded border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-1"
          >
            <Plus className="w-3 h-3 text-emerald-500" /> Append Feb Sales
          </button>
          <button
            type="button"
            onClick={() =>
              addStep({
                id: `pq_${Date.now()}`,
                type: 'mergeLookup',
                keyCol: result.columns.includes('Region') ? 'Region' : activeCol,
                label: 'Merge Query: Region VP Owner',
              })
            }
            className="px-2.5 py-1.5 rounded border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-1"
          >
            <GitMerge className="w-3 h-3 text-amber-500" /> Merge Region Owners
          </button>
          <button
            type="button"
            onClick={() =>
              addStep({
                id: `pq_${Date.now()}`,
                type: 'conditionalCol',
                newCol: 'ValueTier',
                sourceCol: result.columns.includes('Revenue')
                  ? 'Revenue'
                  : result.columns.includes('Spend')
                  ? 'Spend'
                  : activeCol,
                threshold: 1000,
                label: 'Add Conditional Column (ValueTier)',
              })
            }
            className="px-2.5 py-1.5 rounded border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            + Conditional Column
          </button>
        </div>

        {/* Inline Parameterized Filter & Replace Controls */}
        <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-slate-200 dark:border-slate-800 text-xs">
          <div className="flex items-center gap-1.5">
            <Filter className="w-3.5 h-3.5 text-slate-400" />
            <input
              type="text"
              value={filterVal}
              onChange={(e) => setFilterVal(e.target.value)}
              className="w-24 px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 font-mono"
            />
            <button
              type="button"
              onClick={() =>
                addStep({
                  id: `pq_${Date.now()}`,
                  type: 'filterRows',
                  column: activeCol,
                  operator: 'gt',
                  value: filterVal,
                  label: `Filter ${activeCol} > ${filterVal}`,
                })
              }
              className="px-2.5 py-1 rounded border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              Filter &gt; Value
            </button>
          </div>

          <div className="flex items-center gap-1.5">
            <span className="text-slate-500">Replace:</span>
            <input
              type="text"
              value={replaceFind}
              onChange={(e) => setReplaceFind(e.target.value)}
              className="w-20 px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
            />
            <span className="text-slate-400">→</span>
            <input
              type="text"
              value={replaceWith}
              onChange={(e) => setReplaceWith(e.target.value)}
              className="w-20 px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
            />
            <button
              type="button"
              onClick={() =>
                addStep({
                  id: `pq_${Date.now()}`,
                  type: 'replaceValue',
                  column: activeCol,
                  find: replaceFind,
                  replace: replaceWith,
                  label: `Replace "${replaceFind}" -> "${replaceWith}" in ${activeCol}`,
                })
              }
              className="px-2.5 py-1 rounded border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              Apply Replace
            </button>
          </div>
        </div>
      </div>

      {/* Main Split: Preview Table + Applied Steps + Generated M Code */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 rounded-lg bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 overflow-hidden">
          <div className="px-4 py-2.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs">
            <span className="font-semibold flex items-center gap-1.5">
              <Database className="w-3.5 h-3.5 text-emerald-500" />
              Live Output Preview · {result.rows.length} rows × {result.columns.length} columns
            </span>
            <span className="text-slate-500">{dataset.description}</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left border-collapse">
              <thead className="bg-slate-100 dark:bg-slate-900 text-slate-700 dark:text-slate-200">
                <tr>
                  {result.columns.map((c) => (
                    <th
                      key={c}
                      onClick={() => setSelectedCol(c)}
                      className={`px-3 py-2 border-b border-r border-slate-200 dark:border-slate-800 cursor-pointer whitespace-nowrap ${
                        activeCol === c ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300' : ''
                      }`}
                    >
                      {c}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 font-mono tabular-nums">
                {result.rows.map((row, idx) => (
                  <tr key={idx} className="hover:bg-slate-50 dark:hover:bg-slate-900/40">
                    {result.columns.map((c) => {
                      const val = row[c];
                      return (
                        <td
                          key={c}
                          className="px-3 py-1.5 border-r border-slate-100 dark:border-slate-800 whitespace-nowrap"
                        >
                          {val === null || val === undefined || val === '' ? (
                            <span className="italic text-slate-400">null</span>
                          ) : (
                            String(val)
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="space-y-4">
          {/* Applied Steps Panel */}
          <div className="rounded-lg bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 p-4 space-y-2.5">
            <h2 className="font-display font-semibold text-xs uppercase tracking-wider text-slate-500">
              Query Settings · Applied Steps
            </h2>
            <div className="space-y-1.5 text-xs">
              <div className="px-2.5 py-1.5 rounded bg-slate-100 dark:bg-slate-900 font-medium text-slate-700 dark:text-slate-200">
                1. Source ({dataset.name})
              </div>
              {steps.map((s, idx) => (
                <div
                  key={s.id}
                  className="px-2.5 py-1.5 rounded border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2"
                >
                  <span className="truncate">
                    {idx + 2}. {s.label}
                  </span>
                  <button
                    type="button"
                    onClick={() => setSteps((prev) => prev.filter((x) => x.id !== s.id))}
                    className="text-slate-400 hover:text-rose-500 shrink-0"
                    title="Delete step"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
              {steps.length === 0 && (
                <div className="text-[11px] text-slate-400 pt-1">
                  Click transformation buttons above to append steps.
                </div>
              )}
            </div>
          </div>

          {/* Generated Power Query M Code */}
          {showMCode && (
            <div className="rounded-lg bg-slate-950 border border-slate-800 p-4 space-y-2">
              <div className="text-[11px] font-semibold text-emerald-400 uppercase tracking-wider">
                Generated Power Query M Script
              </div>
              <pre className="text-[11px] font-mono text-slate-200 overflow-x-auto leading-relaxed whitespace-pre-wrap">
                {result.mCode.join('\n')}
              </pre>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
