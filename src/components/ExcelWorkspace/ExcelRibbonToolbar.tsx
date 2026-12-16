import { useState } from 'react';
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  ArrowDownAZ,
  ArrowUpZA,
  BarChart3,
  Bold,
  ChevronDown,
  Columns,
  Copy,
  Download,
  EyeOff,
  Filter,
  FunctionSquare,
  Italic,
  ListChecks,
  Merge,
  PaintBucket,
  Redo2,
  Search,
  Snowflake,
  Sparkles,
  Table2,
  Target,
  Trash2,
  Undo2,
  Upload,
} from 'lucide-react';
import type { CellNumberFormat, CellStyle } from '../../excel/types';

type RibbonTab = 'home' | 'insert' | 'data' | 'formulas' | 'view';

interface ExcelRibbonToolbarProps {
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  activeStyle?: CellStyle;
  onApplyStyle: (patch: Partial<CellStyle>) => void;
  onToggleBorderAll: () => void;
  onMergeToggle: () => void;
  onFillDown: () => void;
  onCopyRange: () => void;
  onSortColumn: (dir: 'asc' | 'desc') => void;
  onToggleAutoFilter: () => void;
  autoFilterActive: boolean;
  onRemoveDuplicates: () => void;
  onFlashFill: () => void;
  onHideSelection: (mode: 'row' | 'col') => void;
  onUnhideAll: () => void;
  onFreezeAtSelection: () => void;
  onUnfreeze: () => void;
  onConvertToTable: () => void;
  onOpenFindReplace: () => void;
  onOpenConditionalFormat: () => void;
  onOpenDataValidation: () => void;
  onOpenTextToColumns: () => void;
  onOpenChartBuilder: () => void;
  onOpenPivotBuilder: () => void;
  onOpenGoalSeek: () => void;
  onOpenFunctionHelper: () => void;
  onInsertQuickSum: () => void;
  onImportFile: (file: File) => void;
  onExportXlsx: () => void;
  onExportCsv: () => void;
}

export function ExcelRibbonToolbar(props: ExcelRibbonToolbarProps) {
  const [tab, setTab] = useState<RibbonTab>('home');

  return (
    <div className="border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] shrink-0">
      {/* Ribbon Tabs */}
      <div className="px-3 pt-1.5 flex items-center justify-between border-b border-slate-200 dark:border-slate-800/80 text-xs">
        <div className="flex items-center gap-1">
          {(
            [
              { id: 'home', label: 'Home' },
              { id: 'insert', label: 'Insert' },
              { id: 'data', label: 'Data' },
              { id: 'formulas', label: 'Formulas' },
              { id: 'view', label: 'View' },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`px-3 py-1.5 font-medium border-b-2 transition-colors whitespace-nowrap ${
                tab === t.id
                  ? 'border-emerald-500 text-emerald-700 dark:text-emerald-300'
                  : 'border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1.5 pb-1">
          <label className="px-2.5 py-1 rounded border border-slate-300 dark:border-slate-700 text-[11px] text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer flex items-center gap-1">
            <Upload className="w-3 h-3 text-emerald-500" /> Import .xlsx/.csv
            <input
              type="file"
              accept=".xlsx,.xls,.csv"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) props.onImportFile(f);
                e.target.value = '';
              }}
            />
          </label>
          <button
            type="button"
            onClick={props.onExportXlsx}
            className="px-2.5 py-1 rounded border border-slate-300 dark:border-slate-700 text-[11px] text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-1"
          >
            <Download className="w-3 h-3 text-sky-500" /> Export .xlsx
          </button>
          <button
            type="button"
            onClick={props.onExportCsv}
            className="px-2 py-1 rounded border border-slate-300 dark:border-slate-700 text-[11px] text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            CSV
          </button>
        </div>
      </div>

      {/* Ribbon Controls Row */}
      <div className="px-3 py-1.5 flex flex-wrap items-center gap-2 text-xs min-h-[42px]">
        {/* Undo/Redo always handy */}
        <div className="flex items-center gap-0.5 pr-2 border-r border-slate-200 dark:border-slate-800">
          <button
            type="button"
            onClick={props.onUndo}
            disabled={!props.canUndo}
            title="Undo"
            className="p-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-35"
          >
            <Undo2 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={props.onRedo}
            disabled={!props.canRedo}
            title="Redo"
            className="p-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-35"
          >
            <Redo2 className="w-3.5 h-3.5" />
          </button>
        </div>

        {tab === 'home' && (
          <>
            {/* Font & Text Styling */}
            <div className="flex items-center gap-1 pr-2 border-r border-slate-200 dark:border-slate-800">
              <select
                aria-label="Font size"
                value={props.activeStyle?.fontSize || 13}
                onChange={(e) => props.onApplyStyle({ fontSize: Number(e.target.value) })}
                className="px-1.5 py-1 rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-[11px]"
              >
                {[11, 12, 13, 14, 16, 18].map((sz) => (
                  <option key={sz} value={sz}>
                    {sz}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => props.onApplyStyle({ bold: !props.activeStyle?.bold })}
                title="Bold"
                className={`p-1.5 rounded ${
                  props.activeStyle?.bold
                    ? 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-300'
                    : 'hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                <Bold className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => props.onApplyStyle({ italic: !props.activeStyle?.italic })}
                title="Italic"
                className={`p-1.5 rounded ${
                  props.activeStyle?.italic
                    ? 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-300'
                    : 'hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                <Italic className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={props.onToggleBorderAll}
                title="Toggle All Borders"
                className="px-2 py-1 rounded border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-[11px]"
              >
                Borders
              </button>
              <label title="Fill color" className="flex items-center gap-1 px-1.5 py-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer">
                <span className="text-[11px]">Fill</span>
                <input
                  type="color"
                  value={props.activeStyle?.bgColor || '#0F172A'}
                  onChange={(e) => props.onApplyStyle({ bgColor: e.target.value })}
                  className="w-4 h-4 rounded cursor-pointer border-0 bg-transparent"
                />
              </label>
              <label title="Font color" className="flex items-center gap-1 px-1.5 py-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer">
                <span className="text-[11px]">Text</span>
                <input
                  type="color"
                  value={props.activeStyle?.fontColor || '#E2E8F0'}
                  onChange={(e) => props.onApplyStyle({ fontColor: e.target.value })}
                  className="w-4 h-4 rounded cursor-pointer border-0 bg-transparent"
                />
              </label>
            </div>

            {/* Alignment & Merge */}
            <div className="flex items-center gap-0.5 pr-2 border-r border-slate-200 dark:border-slate-800">
              <button
                type="button"
                onClick={() => props.onApplyStyle({ align: 'left' })}
                title="Align Left"
                className="p-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <AlignLeft className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => props.onApplyStyle({ align: 'center' })}
                title="Align Center"
                className="p-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <AlignCenter className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => props.onApplyStyle({ align: 'right' })}
                title="Align Right"
                className="p-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <AlignRight className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={props.onMergeToggle}
                title="Merge or Unmerge selected cells"
                className="px-2 py-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-1 text-[11px]"
              >
                <Merge className="w-3.5 h-3.5" /> Merge
              </button>
            </div>

            {/* Number Format */}
            <div className="flex items-center gap-1 pr-2 border-r border-slate-200 dark:border-slate-800">
              <select
                aria-label="Number Format"
                value={props.activeStyle?.numberFormat || 'general'}
                onChange={(e) =>
                  props.onApplyStyle({ numberFormat: e.target.value as CellNumberFormat })
                }
                className="px-2 py-1 rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-[11px]"
              >
                <option value="general">General</option>
                <option value="number">Number (1,234)</option>
                <option value="currency">Currency ($)</option>
                <option value="percentage">Percentage (%)</option>
                <option value="date">Date (YYYY-MM-DD)</option>
                <option value="text">Text</option>
              </select>
            </div>

            {/* Quick Home Actions */}
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={props.onCopyRange}
                className="px-2 py-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-1 text-[11px]"
              >
                <Copy className="w-3 h-3" /> Copy
              </button>
              <button
                type="button"
                onClick={props.onFillDown}
                className="px-2 py-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-1 text-[11px]"
              >
                <ChevronDown className="w-3 h-3" /> Fill Down
              </button>
              <button
                type="button"
                onClick={props.onOpenConditionalFormat}
                className="px-2 py-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-1 text-[11px]"
              >
                <PaintBucket className="w-3 h-3 text-amber-500" /> Conditional Format
              </button>
              <button
                type="button"
                onClick={props.onOpenFindReplace}
                className="px-2 py-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-1 text-[11px]"
              >
                <Search className="w-3 h-3" /> Find & Replace
              </button>
            </div>
          </>
        )}

        {tab === 'insert' && (
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={props.onOpenPivotBuilder}
              className="px-2.5 py-1.5 rounded border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-1.5"
            >
              <Table2 className="w-3.5 h-3.5 text-emerald-500" /> PivotTable
            </button>
            <button
              type="button"
              onClick={props.onConvertToTable}
              className="px-2.5 py-1.5 rounded border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-1.5"
            >
              <Table2 className="w-3.5 h-3.5 text-sky-500" /> Format as Excel Table
            </button>
            <button
              type="button"
              onClick={props.onOpenChartBuilder}
              className="px-2.5 py-1.5 rounded border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-1.5"
            >
              <BarChart3 className="w-3.5 h-3.5 text-violet-500" /> Insert Chart
            </button>
          </div>
        )}

        {tab === 'data' && (
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => props.onSortColumn('asc')}
              className="px-2.5 py-1 rounded border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-1"
            >
              <ArrowDownAZ className="w-3.5 h-3.5 text-emerald-500" /> Sort A-Z
            </button>
            <button
              type="button"
              onClick={() => props.onSortColumn('desc')}
              className="px-2.5 py-1 rounded border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-1"
            >
              <ArrowUpZA className="w-3.5 h-3.5 text-sky-500" /> Sort Z-A
            </button>
            <button
              type="button"
              onClick={props.onToggleAutoFilter}
              className={`px-2.5 py-1 rounded border flex items-center gap-1 ${
                props.autoFilterActive
                  ? 'bg-emerald-600 text-white border-emerald-600'
                  : 'border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <Filter className="w-3.5 h-3.5" /> Filter
            </button>
            <button
              type="button"
              onClick={props.onRemoveDuplicates}
              className="px-2.5 py-1 rounded border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-1"
            >
              <Trash2 className="w-3.5 h-3.5 text-amber-500" /> Remove Duplicates
            </button>
            <button
              type="button"
              onClick={props.onOpenTextToColumns}
              className="px-2.5 py-1 rounded border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-1"
            >
              <Columns className="w-3.5 h-3.5" /> Text to Columns
            </button>
            <button
              type="button"
              onClick={props.onFlashFill}
              className="px-2.5 py-1 rounded border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-1"
            >
              <Sparkles className="w-3.5 h-3.5 text-violet-500" /> Flash Fill
            </button>
            <button
              type="button"
              onClick={props.onOpenDataValidation}
              className="px-2.5 py-1 rounded border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-1"
            >
              <ListChecks className="w-3.5 h-3.5 text-emerald-500" /> Data Validation
            </button>
            <button
              type="button"
              onClick={props.onOpenGoalSeek}
              className="px-2.5 py-1 rounded border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-1"
            >
              <Target className="w-3.5 h-3.5 text-rose-500" /> Goal Seek
            </button>
          </div>
        )}

        {tab === 'formulas' && (
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={props.onInsertQuickSum}
              className="px-2.5 py-1 rounded border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-1"
            >
              <FunctionSquare className="w-3.5 h-3.5 text-emerald-500" /> AutoSum (=SUM)
            </button>
            <button
              type="button"
              onClick={props.onOpenFunctionHelper}
              className="px-2.5 py-1 rounded border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-1"
            >
              <FunctionSquare className="w-3.5 h-3.5 text-sky-500" /> Insert Function & Compatibility Guide
            </button>
          </div>
        )}

        {tab === 'view' && (
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={props.onFreezeAtSelection}
              className="px-2.5 py-1 rounded border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-1"
            >
              <Snowflake className="w-3.5 h-3.5 text-sky-500" /> Freeze Panes at Selection
            </button>
            <button
              type="button"
              onClick={props.onUnfreeze}
              className="px-2.5 py-1 rounded border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              Unfreeze Panes
            </button>
            <button
              type="button"
              onClick={() => props.onHideSelection('row')}
              className="px-2.5 py-1 rounded border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-1"
            >
              <EyeOff className="w-3.5 h-3.5" /> Hide Selected Rows
            </button>
            <button
              type="button"
              onClick={() => props.onHideSelection('col')}
              className="px-2.5 py-1 rounded border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-1"
            >
              <EyeOff className="w-3.5 h-3.5" /> Hide Selected Cols
            </button>
            <button
              type="button"
              onClick={props.onUnhideAll}
              className="px-2.5 py-1 rounded border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              Unhide All Rows & Cols
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
