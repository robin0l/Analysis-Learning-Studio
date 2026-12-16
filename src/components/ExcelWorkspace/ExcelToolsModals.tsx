import { useState } from 'react';
import {
  CheckCircle2,
  Columns,
  FunctionSquare,
  ListChecks,
  PaintBucket,
  Search,
  Target,
  X,
} from 'lucide-react';
import { solveGoalSeek } from '../../excel/excelEngine';
import type {
  ConditionalFormatRule,
  ConditionalRuleType,
  DataValidationRule,
  ValidationRuleType,
  WorkbookData,
} from '../../excel/types';

export function FindReplaceModal({
  onClose,
  onReplaceAll,
}: {
  onClose: () => void;
  onReplaceAll: (findText: string, replaceText: string, matchCase: boolean) => number;
}) {
  const [findText, setFindText] = useState('');
  const [replaceText, setReplaceText] = useState('');
  const [matchCase, setMatchCase] = useState(false);
  const [resultMsg, setResultMsg] = useState<string | null>(null);

  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
      <div className="w-full max-w-sm rounded-lg bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-display font-semibold text-sm flex items-center gap-2">
            <Search className="w-4 h-4 text-emerald-500" /> Find & Replace
          </h2>
          <button type="button" onClick={onClose}>
            <X className="w-4 h-4 text-slate-400" />
          </button>
        </div>

        <div className="space-y-3 text-xs">
          <div>
            <label className="block font-medium mb-1">Find what</label>
            <input
              type="text"
              value={findText}
              onChange={(e) => setFindText(e.target.value)}
              className="w-full px-3 py-2 rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
            />
          </div>
          <div>
            <label className="block font-medium mb-1">Replace with</label>
            <input
              type="text"
              value={replaceText}
              onChange={(e) => setReplaceText(e.target.value)}
              className="w-full px-3 py-2 rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
            />
          </div>
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={matchCase}
              onChange={(e) => setMatchCase(e.target.checked)}
            />
            Match exact case
          </label>
          {resultMsg && (
            <div className="p-2 rounded bg-emerald-500/10 text-emerald-600 dark:text-emerald-300">
              {resultMsg}
            </div>
          )}
        </div>

        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-3 py-1.5 rounded border border-slate-300 dark:border-slate-700 text-xs"
          >
            Close
          </button>
          <button
            type="button"
            disabled={!findText}
            onClick={() => {
              const count = onReplaceAll(findText, replaceText, matchCase);
              setResultMsg(`Replaced ${count} cell${count === 1 ? '' : 's'} in active sheet.`);
            }}
            className="px-3.5 py-1.5 rounded bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-xs font-medium"
          >
            Replace All
          </button>
        </div>
      </div>
    </div>
  );
}

export function ConditionalFormatModal({
  defaultRange,
  onClose,
  onAddRule,
}: {
  defaultRange: string;
  onClose: () => void;
  onAddRule: (rule: ConditionalFormatRule) => void;
}) {
  const [range, setRange] = useState(defaultRange || 'B2:B15');
  const [type, setType] = useState<ConditionalRuleType>('greaterThan');
  const [value1, setValue1] = useState('100');
  const [value2, setValue2] = useState('500');
  const [preset, setPreset] = useState<'green' | 'amber' | 'red'>('green');

  const colors = {
    green: { bgColor: '#065F46', fontColor: '#ECFDF5' },
    amber: { bgColor: '#92400E', fontColor: '#FEF3C7' },
    red: { bgColor: '#9F1239', fontColor: '#FFE4E6' },
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
      <div className="w-full max-w-sm rounded-lg bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-display font-semibold text-sm flex items-center gap-2">
            <PaintBucket className="w-4 h-4 text-emerald-500" /> Conditional Formatting
          </h2>
          <button type="button" onClick={onClose}>
            <X className="w-4 h-4 text-slate-400" />
          </button>
        </div>

        <div className="space-y-3 text-xs">
          <div>
            <label className="block font-medium mb-1">Applies to Range</label>
            <input
              type="text"
              value={range}
              onChange={(e) => setRange(e.target.value)}
              className="w-full px-3 py-2 rounded font-mono border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
            />
          </div>
          <div>
            <label className="block font-medium mb-1">Highlight Rule</label>
            <select
              value={type}
              onChange={(e) => setType(e.target.value as ConditionalRuleType)}
              className="w-full px-3 py-2 rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
            >
              <option value="greaterThan">Greater Than</option>
              <option value="lessThan">Less Than</option>
              <option value="between">Between</option>
              <option value="equalTo">Equal To</option>
              <option value="textContains">Text Contains</option>
              <option value="duplicates">Duplicate Values</option>
              <option value="top10">Top 25% Values</option>
            </select>
          </div>

          {type !== 'duplicates' && type !== 'top10' && (
            <div className="grid grid-cols-2 gap-2">
              <div className={type === 'between' ? '' : 'col-span-2'}>
                <label className="block font-medium mb-1">Value</label>
                <input
                  type="text"
                  value={value1}
                  onChange={(e) => setValue1(e.target.value)}
                  className="w-full px-3 py-2 rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
                />
              </div>
              {type === 'between' && (
                <div>
                  <label className="block font-medium mb-1">And</label>
                  <input
                    type="text"
                    value={value2}
                    onChange={(e) => setValue2(e.target.value)}
                    className="w-full px-3 py-2 rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
                  />
                </div>
              )}
            </div>
          )}

          <div>
            <label className="block font-medium mb-1">Highlight Style</label>
            <div className="grid grid-cols-3 gap-2">
              {(['green', 'amber', 'red'] as const).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setPreset(p)}
                  style={{ backgroundColor: colors[p].bgColor, color: colors[p].fontColor }}
                  className={`py-1.5 rounded text-xs font-medium capitalize border-2 ${
                    preset === p ? 'border-sky-400' : 'border-transparent'
                  }`}
                >
                  {p}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-3 py-1.5 rounded border border-slate-300 dark:border-slate-700 text-xs"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => {
              onAddRule({
                id: `cf_${Date.now()}`,
                range: range.trim(),
                type,
                value1,
                value2,
                ...colors[preset],
              });
              onClose();
            }}
            className="px-3.5 py-1.5 rounded bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-medium"
          >
            Apply Rule
          </button>
        </div>
      </div>
    </div>
  );
}

export function DataValidationModal({
  defaultRange,
  onClose,
  onAddRule,
}: {
  defaultRange: string;
  onClose: () => void;
  onAddRule: (rule: DataValidationRule) => void;
}) {
  const [range, setRange] = useState(defaultRange || 'E2:E13');
  const [type, setType] = useState<ValidationRuleType>('list');
  const [listItems, setListItems] = useState('North, South, East, West');
  const [minVal, setMinVal] = useState('0');
  const [maxVal, setMaxVal] = useState('1000');

  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
      <div className="w-full max-w-sm rounded-lg bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-display font-semibold text-sm flex items-center gap-2">
            <ListChecks className="w-4 h-4 text-emerald-500" /> Data Validation
          </h2>
          <button type="button" onClick={onClose}>
            <X className="w-4 h-4 text-slate-400" />
          </button>
        </div>

        <div className="space-y-3 text-xs">
          <div>
            <label className="block font-medium mb-1">Cell Range</label>
            <input
              type="text"
              value={range}
              onChange={(e) => setRange(e.target.value)}
              className="w-full px-3 py-2 rounded font-mono border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
            />
          </div>
          <div>
            <label className="block font-medium mb-1">Allow</label>
            <select
              value={type}
              onChange={(e) => setType(e.target.value as ValidationRuleType)}
              className="w-full px-3 py-2 rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
            >
              <option value="list">Dropdown List</option>
              <option value="numberBetween">Number Between</option>
              <option value="wholeNumber">Whole Number</option>
            </select>
          </div>
          {type === 'list' && (
            <div>
              <label className="block font-medium mb-1">Source Items (comma-separated)</label>
              <input
                type="text"
                value={listItems}
                onChange={(e) => setListItems(e.target.value)}
                className="w-full px-3 py-2 rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
              />
            </div>
          )}
          {type === 'numberBetween' && (
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block font-medium mb-1">Minimum</label>
                <input
                  type="number"
                  value={minVal}
                  onChange={(e) => setMinVal(e.target.value)}
                  className="w-full px-3 py-2 rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
                />
              </div>
              <div>
                <label className="block font-medium mb-1">Maximum</label>
                <input
                  type="number"
                  value={maxVal}
                  onChange={(e) => setMaxVal(e.target.value)}
                  className="w-full px-3 py-2 rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
                />
              </div>
            </div>
          )}
        </div>

        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-3 py-1.5 rounded border border-slate-300 dark:border-slate-700 text-xs"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => {
              onAddRule({
                id: `dv_${Date.now()}`,
                range: range.trim(),
                type,
                options:
                  type === 'list'
                    ? listItems
                        .split(',')
                        .map((s) => s.trim())
                        .filter(Boolean)
                    : undefined,
                min: type === 'numberBetween' ? Number(minVal) : undefined,
                max: type === 'numberBetween' ? Number(maxVal) : undefined,
              });
              onClose();
            }}
            className="px-3.5 py-1.5 rounded bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-medium"
          >
            Save Validation
          </button>
        </div>
      </div>
    </div>
  );
}

export function TextToColumnsModal({
  defaultRange,
  onClose,
  onApply,
}: {
  defaultRange: string;
  onClose: () => void;
  onApply: (range: string, delimiter: string) => void;
}) {
  const [range, setRange] = useState(defaultRange || 'B2:B7');
  const [delimiter, setDelimiter] = useState(' ');

  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
      <div className="w-full max-w-sm rounded-lg bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-display font-semibold text-sm flex items-center gap-2">
            <Columns className="w-4 h-4 text-emerald-500" /> Text to Columns
          </h2>
          <button type="button" onClick={onClose}>
            <X className="w-4 h-4 text-slate-400" />
          </button>
        </div>

        <div className="space-y-3 text-xs">
          <div>
            <label className="block font-medium mb-1">Source Column Range</label>
            <input
              type="text"
              value={range}
              onChange={(e) => setRange(e.target.value)}
              className="w-full px-3 py-2 rounded font-mono border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
            />
          </div>
          <div>
            <label className="block font-medium mb-1">Delimiter</label>
            <select
              value={delimiter}
              onChange={(e) => setDelimiter(e.target.value)}
              className="w-full px-3 py-2 rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
            >
              <option value=" ">Space</option>
              <option value=",">Comma (,)</option>
              <option value="-">Hyphen (-)</option>
              <option value="@">At Sign (@)</option>
            </select>
          </div>
        </div>

        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-3 py-1.5 rounded border border-slate-300 dark:border-slate-700 text-xs"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => {
              onApply(range.trim(), delimiter);
              onClose();
            }}
            className="px-3.5 py-1.5 rounded bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-medium"
          >
            Split Columns
          </button>
        </div>
      </div>
    </div>
  );
}

export function GoalSeekModal({
  workbook,
  onClose,
  onApplyValue,
}: {
  workbook: WorkbookData;
  onClose: () => void;
  onApplyValue: (cellKey: string, val: number) => void;
}) {
  const [setCell, setSetCell] = useState('B4');
  const [toValue, setToValue] = useState('5000');
  const [changingCell, setChangingCell] = useState('G2');
  const [result, setResult] = useState<{
    success: boolean;
    foundValue?: number;
    message: string;
  } | null>(null);

  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
      <div className="w-full max-w-sm rounded-lg bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-display font-semibold text-sm flex items-center gap-2">
            <Target className="w-4 h-4 text-emerald-500" /> What-If Analysis: Goal Seek
          </h2>
          <button type="button" onClick={onClose}>
            <X className="w-4 h-4 text-slate-400" />
          </button>
        </div>

        <div className="space-y-3 text-xs">
          <div>
            <label className="block font-medium mb-1">Set formula cell</label>
            <input
              type="text"
              value={setCell}
              onChange={(e) => setSetCell(e.target.value)}
              className="w-full px-3 py-2 rounded font-mono border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
            />
          </div>
          <div>
            <label className="block font-medium mb-1">To target value</label>
            <input
              type="number"
              value={toValue}
              onChange={(e) => setToValue(e.target.value)}
              className="w-full px-3 py-2 rounded font-mono border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
            />
          </div>
          <div>
            <label className="block font-medium mb-1">By changing input cell</label>
            <input
              type="text"
              value={changingCell}
              onChange={(e) => setChangingCell(e.target.value)}
              className="w-full px-3 py-2 rounded font-mono border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
            />
          </div>

          {result && (
            <div
              className={`p-2.5 rounded border text-xs ${
                result.success
                  ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-700 dark:text-emerald-300'
                  : 'bg-rose-500/10 border-rose-500/30 text-rose-600 dark:text-rose-300'
              }`}
            >
              <div className="font-medium flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5" />
                {result.message}
              </div>
              {result.foundValue !== undefined && (
                <div className="mt-1 font-mono">
                  {changingCell.toUpperCase()} = {result.foundValue}
                </div>
              )}
            </div>
          )}
        </div>

        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-3 py-1.5 rounded border border-slate-300 dark:border-slate-700 text-xs"
          >
            Close
          </button>
          <button
            type="button"
            onClick={() => {
              const res = solveGoalSeek(
                workbook,
                workbook.activeSheetId,
                setCell,
                Number(toValue),
                changingCell
              );
              setResult(res);
              if (res.success && res.foundValue !== undefined) {
                onApplyValue(changingCell.toUpperCase(), res.foundValue);
              }
            }}
            className="px-3.5 py-1.5 rounded bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-medium"
          >
            Solve & Apply
          </button>
        </div>
      </div>
    </div>
  );
}

const FUNCTION_GROUPS = [
  {
    category: 'Basic & Math',
    items: [
      { name: 'SUM', syntax: '=SUM(A2:A10)', desc: 'Add numeric values in a range' },
      { name: 'AVERAGE', syntax: '=AVERAGE(A2:A10)', desc: 'Mean of numeric cells' },
      { name: 'MIN / MAX', syntax: '=MAX(A2:A10)', desc: 'Smallest or largest number' },
      { name: 'COUNT / COUNTA', syntax: '=COUNTA(A2:A10)', desc: 'Count numbers vs non-empty cells' },
      { name: 'ROUND / ABS', syntax: '=ROUND(A2, 2)', desc: 'Round decimals or get absolute value' },
    ],
  },
  {
    category: 'Logical',
    items: [
      { name: 'IF', syntax: '=IF(B2>=100, "Pass", "Review")', desc: 'Conditional branch' },
      { name: 'IFS', syntax: '=IFS(B2>=90,"A", B2>=80,"B", TRUE,"C")', desc: 'Multiple conditions cleanly' },
      { name: 'AND / OR / NOT', syntax: '=IF(AND(B2>0, C2="Paid"), 1, 0)', desc: 'Combine boolean tests' },
      { name: 'IFERROR / IFNA', syntax: '=IFERROR(A2/B2, 0)', desc: 'Graceful fallback on formula errors' },
    ],
  },
  {
    category: 'Lookup & Dynamic Arrays',
    items: [
      { name: 'XLOOKUP', syntax: '=XLOOKUP(D2, Products!A2:A7, Products!D2:D7, 0)', desc: 'Modern exact/range lookup' },
      { name: 'VLOOKUP / HLOOKUP', syntax: '=VLOOKUP(D2, Products!A2:F7, 4, FALSE)', desc: 'Classic vertical/horizontal lookup' },
      { name: 'INDEX + MATCH / XMATCH', syntax: '=INDEX(D2:D7, XMATCH(G2, A2:A7))', desc: 'Flexible position-based lookup' },
      { name: 'FILTER / SORT / UNIQUE', syntax: '=SORT(UNIQUE(E2:E13))', desc: 'Dynamic array spilling formulas' },
      { name: 'SEQUENCE', syntax: '=SEQUENCE(5, 1, 1, 1)', desc: 'Generate numeric sequence array' },
    ],
  },
  {
    category: 'Conditional Aggregation',
    items: [
      { name: 'SUMIF / SUMIFS', syntax: '=SUMIFS(J2:J13, E2:E13, "North", F2:F13, "Online")', desc: 'Sum by 1 or more conditions' },
      { name: 'COUNTIF / COUNTIFS', syntax: '=COUNTIFS(E2:E13, "East")', desc: 'Count rows matching criteria' },
      { name: 'AVERAGEIF / AVERAGEIFS', syntax: '=AVERAGEIFS(J2:J13, E2:E13, "West")', desc: 'Average rows matching criteria' },
    ],
  },
  {
    category: 'Text & Date',
    items: [
      { name: 'TRIM / PROPER / UPPER / LOWER', syntax: '=PROPER(TRIM(B2))', desc: 'Clean whitespace and standardize casing' },
      { name: 'LEFT / RIGHT / MID / LEN', syntax: '=LEFT(A2, 3)', desc: 'Extract substrings and check length' },
      { name: 'CONCAT / TEXTJOIN / SUBSTITUTE', syntax: '=TEXTJOIN(" - ", TRUE, A2:C2)', desc: 'Combine or replace text' },
      { name: 'FIND / SEARCH / TEXT', syntax: '=TEXT(B2, "yyyy-mm")', desc: 'Locate characters or format values' },
      { name: 'DATE / YEAR / MONTH / DAY', syntax: '=YEAR(B2)', desc: 'Construct or parse dates' },
      { name: 'DATEDIF / EOMONTH / NETWORKDAYS', syntax: '=NETWORKDAYS(B2, C2)', desc: 'Date differences, month ends, workdays' },
    ],
  },
];

export function FunctionHelperModal({
  onClose,
  onInsertTemplate,
}: {
  onClose: () => void;
  onInsertTemplate: (syntax: string) => void;
}) {
  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
      <div className="w-full max-w-2xl max-h-[82vh] flex flex-col rounded-lg bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <h2 className="font-display font-semibold text-sm flex items-center gap-2">
            <FunctionSquare className="w-4 h-4 text-emerald-500" /> Excel Formula Reference & Engine Notes
          </h2>
          <button type="button" onClick={onClose}>
            <X className="w-4 h-4 text-slate-400" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-4 text-xs">
          <div className="p-3 rounded bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 leading-relaxed">
            Calculations run in real time using the <strong>HyperFormula</strong> spreadsheet engine
            with custom Excel extensions for <code className="font-mono">XLOOKUP</code>,{' '}
            <code className="font-mono">XMATCH</code>, <code className="font-mono">CONCAT</code>,{' '}
            <code className="font-mono">AVERAGEIFS</code>, dynamic arrays (
            <code className="font-mono">FILTER</code>, <code className="font-mono">SORT</code>,{' '}
            <code className="font-mono">UNIQUE</code>, <code className="font-mono">SEQUENCE</code>),
            and structured table references. Browser limitations: desktop-only features like Power
            Pivot DAX, external ODBC links, and native ActiveX/COM VBA require desktop Microsoft
            Excel (simulated separately in Power Query Lab & VBA Lab).
          </div>

          {FUNCTION_GROUPS.map((grp) => (
            <div key={grp.category} className="space-y-1.5">
              <h3 className="font-display font-semibold text-xs text-slate-800 dark:text-slate-200">
                {grp.category}
              </h3>
              <div className="divide-y divide-slate-100 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded">
                {grp.items.map((fn) => (
                  <div
                    key={fn.name}
                    className="px-3 py-2 flex flex-wrap items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <div className="font-semibold text-slate-800 dark:text-slate-100">{fn.name}</div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">{fn.desc}</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        onInsertTemplate(fn.syntax);
                        onClose();
                      }}
                      className="px-2.5 py-1 rounded bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 font-mono text-[11px] hover:bg-emerald-500/20"
                    >
                      {fn.syntax}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
