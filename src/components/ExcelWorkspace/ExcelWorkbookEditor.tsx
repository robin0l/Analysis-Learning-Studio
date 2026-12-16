import { useCallback, useMemo, useRef, useState } from 'react';
import { BarChart3, ChevronDown, ChevronUp, Sparkles, Table2, X } from 'lucide-react';
import {
  colIndexToLetter,
  evaluateWorkbook,
  exportSheetToCsv,
  exportWorkbookToXlsx,
  getSheetBounds,
  importXlsxBuffer,
  parseRangeRef,
  toCellKey,
} from '../../excel/excelEngine';
import type {
  CellData,
  CellStyle,
  ConditionalFormatRule,
  DataValidationRule,
  ExcelChartDef,
  PivotTableDef,
  WorkbookData,
  WorksheetData,
} from '../../excel/types';
import { ChartBuilderModal, ExcelChartCard } from './ExcelCharts';
import { ExcelRibbonToolbar } from './ExcelRibbonToolbar';
import {
  ConditionalFormatModal,
  DataValidationModal,
  FindReplaceModal,
  FunctionHelperModal,
  GoalSeekModal,
  TextToColumnsModal,
} from './ExcelToolsModals';
import { PivotBuilderModal, PivotTableCard } from './PivotTablePanel';
import {
  selectionToRangeString,
  SpreadsheetGrid,
  type SelectionRange,
} from './SpreadsheetGrid';

interface ExcelWorkbookEditorProps {
  workbook: WorkbookData;
  onChangeWorkbook: (next: WorkbookData) => void;
  onImportNewWorkbook?: (wb: WorkbookData) => void;
  highlightedCells?: string[];
  showFormulaBar?: boolean;
  showGridlines?: boolean;
  fontSize?: number;
  compact?: boolean;
  heightClass?: string;
  onAskMentor?: (cellKey: string, formula: string, errorOrNote: string) => void;
}

function inferFlashFillValue(
  sheet: WorksheetData,
  evaluatedSheet: Record<string, { display: string }>,
  row: number,
  col: number
): string | null {
  if (row < 2 || col < 1) return null;
  // Compare row-1 (example) against left adjacent cell row-1, col-1
  const exOut = String(sheet.cells[toCellKey(row - 1, col)]?.raw ?? '').trim();
  const exIn = evaluatedSheet[toCellKey(row - 1, col - 1)]?.display?.trim() || '';
  const targetIn = evaluatedSheet[toCellKey(row, col - 1)]?.display?.trim() || '';
  if (!exOut || !exIn || !targetIn) return null;

  if (exOut === exIn.toUpperCase()) return targetIn.toUpperCase();
  if (exOut === exIn.toLowerCase()) return targetIn.toLowerCase();

  const wordsEx = exIn.split(/\s+/);
  const wordsTarget = targetIn.split(/\s+/);
  if (wordsEx[0] && exOut.toLowerCase() === wordsEx[0].toLowerCase()) {
    const first = wordsTarget[0] || '';
    return exOut[0] === exOut[0].toUpperCase()
      ? first.charAt(0).toUpperCase() + first.slice(1).toLowerCase()
      : first;
  }
  if (wordsEx.length > 1 && exOut.toLowerCase() === wordsEx[wordsEx.length - 1].toLowerCase()) {
    return wordsTarget[wordsTarget.length - 1] || '';
  }
  if (exIn.includes('@') && exOut === exIn.split('@')[0]) {
    return targetIn.split('@')[0] || '';
  }
  if (exIn.includes('@') && exOut === exIn.split('@')[1]) {
    return targetIn.split('@')[1] || '';
  }
  if (exIn.startsWith(exOut)) {
    return targetIn.slice(0, exOut.length);
  }
  return null;
}

export function ExcelWorkbookEditor({
  workbook,
  onChangeWorkbook,
  onImportNewWorkbook,
  highlightedCells = [],
  showFormulaBar = true,
  showGridlines = true,
  fontSize = 13,
  compact = false,
  heightClass = 'h-full',
  onAskMentor,
}: ExcelWorkbookEditorProps) {
  const [selection, setSelection] = useState<SelectionRange>({
    startRow: 0,
    startCol: 0,
    endRow: 0,
    endCol: 0,
  });
  const [undoStack, setUndoStack] = useState<WorkbookData[]>([]);
  const [redoStack, setRedoStack] = useState<WorkbookData[]>([]);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);

  const [showFindReplace, setShowFindReplace] = useState(false);
  const [showCondFormat, setShowCondFormat] = useState(false);
  const [showDataValidation, setShowDataValidation] = useState(false);
  const [showTextToCols, setShowTextToCols] = useState(false);
  const [showChartBuilder, setShowChartBuilder] = useState(false);
  const [showPivotBuilder, setShowPivotBuilder] = useState(false);
  const [showGoalSeek, setShowGoalSeek] = useState(false);
  const [showFunctionHelper, setShowFunctionHelper] = useState(false);
  const [analyticsOpen, setAnalyticsOpen] = useState(
    !compact && (workbook.charts.length > 0 || workbook.pivots.length > 0)
  );

  const copiedRangeRef = useRef<{
    rows: CellData[][];
    originRow: number;
    originCol: number;
  } | null>(null);

  const activeSheet: WorksheetData = useMemo(
    () => workbook.sheets.find((s) => s.id === workbook.activeSheetId) || workbook.sheets[0],
    [workbook.activeSheetId, workbook.sheets]
  );

  const notify = (msg: string) => {
    setStatusNotice(msg);
  };

  const commitWorkbookChange = useCallback(
    (next: WorkbookData, recordUndo = true) => {
      if (recordUndo) {
        setUndoStack((prev) => [...prev.slice(-39), workbook]);
        setRedoStack([]);
      }
      onChangeWorkbook(next);
    },
    [onChangeWorkbook, workbook]
  );

  const handleUndo = () => {
    if (undoStack.length === 0) return;
    const prev = undoStack[undoStack.length - 1];
    setUndoStack((u) => u.slice(0, -1));
    setRedoStack((r) => [...r, workbook]);
    onChangeWorkbook(prev);
  };

  const handleRedo = () => {
    if (redoStack.length === 0) return;
    const next = redoStack[redoStack.length - 1];
    setRedoStack((r) => r.slice(0, -1));
    setUndoStack((u) => [...u, workbook]);
    onChangeWorkbook(next);
  };

  const updateActiveSheet = (nextSheet: WorksheetData, recordUndo = true) => {
    commitWorkbookChange(
      {
        ...workbook,
        updatedAt: new Date().toISOString(),
        sheets: workbook.sheets.map((s) => (s.id === nextSheet.id ? nextSheet : s)),
      },
      recordUndo
    );
  };

  const selR1 = Math.min(selection.startRow, selection.endRow);
  const selR2 = Math.max(selection.startRow, selection.endRow);
  const selC1 = Math.min(selection.startCol, selection.endCol);
  const selC2 = Math.max(selection.startCol, selection.endCol);

  const activeCellKey = toCellKey(selection.startRow, selection.startCol);
  const activeStyle = activeSheet.cells[activeCellKey]?.style;

  const handleApplyStyle = (patch: Partial<CellStyle>) => {
    const nextCells = { ...activeSheet.cells };
    for (let r = selR1; r <= selR2; r++) {
      for (let c = selC1; c <= selC2; c++) {
        const key = toCellKey(r, c);
        const existing = nextCells[key] || { raw: null };
        nextCells[key] = {
          ...existing,
          style: {
            ...(existing.style || {}),
            ...patch,
          },
        };
      }
    }
    updateActiveSheet({ ...activeSheet, cells: nextCells });
  };

  const handleToggleBorderAll = () => {
    const hasBorder = Boolean(activeStyle?.borders?.bottom);
    handleApplyStyle({
      borders: hasBorder
        ? { top: false, bottom: false, left: false, right: false }
        : { top: true, bottom: true, left: true, right: true },
    });
  };

  const handleMergeToggle = () => {
    if (selR1 === selR2 && selC1 === selC2) {
      // Unmerge if active cell is part of a merge
      const remaining = activeSheet.merges.filter(
        (m) =>
          !(
            selR1 >= m.startRow &&
            selR1 <= m.endRow &&
            selC1 >= m.startCol &&
            selC1 <= m.endCol
          )
      );
      if (remaining.length !== activeSheet.merges.length) {
        updateActiveSheet({ ...activeSheet, merges: remaining });
        notify('Unmerged cells.');
      }
      return;
    }

    const exists = activeSheet.merges.some(
      (m) =>
        m.startRow === selR1 &&
        m.endRow === selR2 &&
        m.startCol === selC1 &&
        m.endCol === selC2
    );
    if (exists) {
      updateActiveSheet({
        ...activeSheet,
        merges: activeSheet.merges.filter(
          (m) =>
            !(
              m.startRow === selR1 &&
              m.endRow === selR2 &&
              m.startCol === selC1 &&
              m.endCol === selC2
            )
        ),
      });
      notify('Unmerged selection.');
    } else {
      updateActiveSheet({
        ...activeSheet,
        merges: [
          ...activeSheet.merges,
          { startRow: selR1, startCol: selC1, endRow: selR2, endCol: selC2 },
        ],
      });
      notify(`Merged ${selectionToRangeString(selection)}.`);
    }
  };

  const handleFillDown = () => {
    if (selR2 <= selR1) {
      notify('Select at least 2 rows to Fill Down from the top selected row.');
      return;
    }
    const nextCells = { ...activeSheet.cells };
    for (let c = selC1; c <= selC2; c++) {
      const src = activeSheet.cells[toCellKey(selR1, c)];
      if (!src) continue;
      for (let r = selR1 + 1; r <= selR2; r++) {
        const delta = r - selR1;
        let nextRaw = src.raw;
        if (typeof nextRaw === 'string' && nextRaw.startsWith('=')) {
          nextRaw = nextRaw.replace(
            /(\$?)([A-Z]+)(\$?)(\d+)/g,
            (_m, colLock, colLet, rowLock, rowNum) => {
              if (rowLock === '$') return `${colLock}${colLet}${rowLock}${rowNum}`;
              return `${colLock}${colLet}${parseInt(rowNum, 10) + delta}`;
            }
          );
        } else if (typeof nextRaw === 'number') {
          nextRaw = nextRaw + delta;
        }
        nextCells[toCellKey(r, c)] = {
          raw: nextRaw,
          style: src.style ? { ...src.style } : undefined,
        };
      }
    }
    updateActiveSheet({ ...activeSheet, cells: nextCells });
    notify(`Filled down ${selR2 - selR1} row(s).`);
  };

  const handleCopyRange = () => {
    const rows: CellData[][] = [];
    for (let r = selR1; r <= selR2; r++) {
      const rowArr: CellData[] = [];
      for (let c = selC1; c <= selC2; c++) {
        rowArr.push(activeSheet.cells[toCellKey(r, c)] || { raw: null });
      }
      rows.push(rowArr);
    }
    copiedRangeRef.current = { rows, originRow: selR1, originCol: selC1 };
    notify(`Copied ${selectionToRangeString(selection)}. Press Ctrl+V to paste.`);
  };

  const handleSortColumn = (dir: 'asc' | 'desc') => {
    const bounds = getSheetBounds(activeSheet, 1, 1);
    const sortCol = selection.startCol;
    const evaluated = evaluateWorkbook(workbook)[activeSheet.id] || {};

    // Determine contiguous table row bounds starting at row 1 (keep row 0 as header)
    const dataRows: Array<{
      rowIdx: number;
      cells: Record<number, CellData>;
      sortVal: string | number;
    }> = [];

    for (let r = 1; r < bounds.rows; r++) {
      let rowHasData = false;
      const rowMap: Record<number, CellData> = {};
      for (let c = 0; c < bounds.cols; c++) {
        const cell = activeSheet.cells[toCellKey(r, c)];
        if (cell && cell.raw !== null && cell.raw !== '') {
          rowHasData = true;
          rowMap[c] = cell;
        }
      }
      if (rowHasData) {
        const ev = evaluated[toCellKey(r, sortCol)];
        const val =
          typeof ev?.value === 'number'
            ? ev.value
            : (ev?.display ?? '').toLowerCase();
        dataRows.push({ rowIdx: r, cells: rowMap, sortVal: val });
      }
    }

    dataRows.sort((a, b) => {
      if (typeof a.sortVal === 'number' && typeof b.sortVal === 'number') {
        return dir === 'asc' ? a.sortVal - b.sortVal : b.sortVal - a.sortVal;
      }
      return dir === 'asc'
        ? String(a.sortVal).localeCompare(String(b.sortVal))
        : String(b.sortVal).localeCompare(String(a.sortVal));
    });

    const nextCells: Record<string, CellData> = {};
    // Keep header row 0 untouched
    for (let c = 0; c < bounds.cols; c++) {
      const h = activeSheet.cells[toCellKey(0, c)];
      if (h) nextCells[toCellKey(0, c)] = h;
    }
    dataRows.forEach((item, idx) => {
      const targetRow = idx + 1;
      for (const [colKey, cellData] of Object.entries(item.cells)) {
        nextCells[toCellKey(targetRow, Number(colKey))] = cellData;
      }
    });

    updateActiveSheet({ ...activeSheet, cells: nextCells });
    notify(`Sorted column ${colIndexToLetter(sortCol)} (${dir.toUpperCase()}).`);
  };

  const handleToggleAutoFilter = () => {
    if (activeSheet.autoFilter) {
      updateActiveSheet({ ...activeSheet, autoFilter: undefined });
      notify('AutoFilter cleared.');
      return;
    }
    const bounds = getSheetBounds(activeSheet, 2, 2);
    let maxR = 1;
    let maxC = 0;
    for (const key of Object.keys(activeSheet.cells)) {
      const rr = parseRangeRef(key);
      if (rr) {
        if (rr.startRow > maxR) maxR = rr.startRow;
        if (rr.startCol > maxC) maxC = rr.startCol;
      }
    }
    const rangeStr = `A1:${toCellKey(Math.min(maxR, bounds.rows - 1), Math.min(maxC, bounds.cols - 1))}`;
    updateActiveSheet({
      ...activeSheet,
      autoFilter: { range: rangeStr, columnFilters: {} },
    });
    notify(`AutoFilter enabled on ${rangeStr}. Click header chevron to filter values.`);
  };

  const handleRemoveDuplicates = () => {
    const bounds = getSheetBounds(activeSheet, 1, 1);
    const seen = new Set<string>();
    const keptRows: Record<number, CellData>[] = [];
    let removed = 0;

    for (let r = 1; r < bounds.rows; r++) {
      const rowMap: Record<number, CellData> = {};
      const sigParts: string[] = [];
      let nonEmpty = false;
      for (let c = 0; c < bounds.cols; c++) {
        const cell = activeSheet.cells[toCellKey(r, c)];
        const val = cell?.raw !== null && cell?.raw !== undefined ? String(cell.raw).trim() : '';
        if (val !== '') nonEmpty = true;
        if (cell) rowMap[c] = cell;
        sigParts.push(val.toLowerCase());
      }
      if (!nonEmpty) continue;
      const sig = sigParts.join('||');
      if (seen.has(sig)) {
        removed++;
      } else {
        seen.add(sig);
        keptRows.push(rowMap);
      }
    }

    const nextCells: Record<string, CellData> = {};
    for (let c = 0; c < bounds.cols; c++) {
      const h = activeSheet.cells[toCellKey(0, c)];
      if (h) nextCells[toCellKey(0, c)] = h;
    }
    keptRows.forEach((rowMap, idx) => {
      for (const [colIdx, cell] of Object.entries(rowMap)) {
        nextCells[toCellKey(idx + 1, Number(colIdx))] = cell;
      }
    });

    updateActiveSheet({ ...activeSheet, cells: nextCells });
    notify(`Removed ${removed} duplicate row(s).`);
  };

  const handleFlashFill = () => {
    const evaluated = evaluateWorkbook(workbook)[activeSheet.id] || {};
    const bounds = getSheetBounds(activeSheet, 1, 1);
    const col = selection.startCol;
    const startRow = Math.max(2, selection.startRow + 1);
    const nextCells = { ...activeSheet.cells };
    let filled = 0;

    for (let r = startRow; r < bounds.rows; r++) {
      if (col === 0) break;
      const leftVal = evaluated[toCellKey(r, col - 1)]?.display;
      if (!leftVal) continue;
      const inferred = inferFlashFillValue(activeSheet, evaluated, r, col);
      if (inferred !== null) {
        nextCells[toCellKey(r, col)] = {
          raw: inferred,
          style: activeSheet.cells[toCellKey(r - 1, col)]?.style,
        };
        filled++;
      }
    }

    if (filled > 0) {
      updateActiveSheet({ ...activeSheet, cells: nextCells });
      notify(`Flash Fill populated ${filled} cell(s) in column ${colIndexToLetter(col)}.`);
    } else {
      notify(
        'Place an example output in the cell above (e.g. first word or UPPERCASE of the column to the left), select it, and click Flash Fill.'
      );
    }
  };

  const handleHideSelection = (mode: 'row' | 'col') => {
    if (mode === 'row') {
      const set = new Set(activeSheet.hiddenRows);
      for (let r = selR1; r <= selR2; r++) set.add(r);
      updateActiveSheet({ ...activeSheet, hiddenRows: Array.from(set) });
    } else {
      const set = new Set(activeSheet.hiddenCols);
      for (let c = selC1; c <= selC2; c++) set.add(c);
      updateActiveSheet({ ...activeSheet, hiddenCols: Array.from(set) });
    }
  };

  const handleUnhideAll = () => {
    updateActiveSheet({ ...activeSheet, hiddenRows: [], hiddenCols: [] });
    notify('All hidden rows and columns restored.');
  };

  const handleFreezeAtSelection = () => {
    updateActiveSheet({
      ...activeSheet,
      freezeRow: selection.startRow,
      freezeCol: selection.startCol,
    });
    notify(`Froze panes at ${activeCellKey}.`);
  };

  const handleUnfreeze = () => {
    updateActiveSheet({ ...activeSheet, freezeRow: 0, freezeCol: 0 });
    notify('Unfroze panes.');
  };

  const handleConvertToTable = () => {
    const rangeStr = selectionToRangeString(selection);
    const rr = parseRangeRef(rangeStr);
    if (!rr || rr.endRow <= rr.startRow) {
      notify('Select a table range with headers and data rows (e.g. A1:E10) first.');
      return;
    }
    const evaluated = evaluateWorkbook(workbook)[activeSheet.id] || {};
    const headers: string[] = [];
    const nextCells = { ...activeSheet.cells };
    for (let c = rr.startCol; c <= rr.endCol; c++) {
      const hKey = toCellKey(rr.startRow, c);
      headers.push(evaluated[hKey]?.display || `Col${c + 1}`);
      nextCells[hKey] = {
        ...(nextCells[hKey] || { raw: headers[headers.length - 1] }),
        style: {
          ...(nextCells[hKey]?.style || {}),
          bold: true,
          bgColor: '#065F46',
          fontColor: '#ECFDF5',
        },
      };
    }

    const tblName = `Table${workbook.tables.length + 1}`;
    const nextTable = {
      id: `tbl_${Date.now()}`,
      name: tblName,
      sheetName: activeSheet.name,
      range: rangeStr,
      headers,
    };

    commitWorkbookChange({
      ...workbook,
      tables: [...workbook.tables, nextTable],
      sheets: workbook.sheets.map((s) =>
        s.id === activeSheet.id ? { ...s, cells: nextCells } : s
      ),
      updatedAt: new Date().toISOString(),
    });
    notify(`Created Excel Table "${tblName}" (${rangeStr}). Supports ${tblName}[Column] formulas.`);
  };

  const handleReplaceAll = (findText: string, replaceText: string, matchCase: boolean): number => {
    const nextCells = { ...activeSheet.cells };
    let count = 0;
    const flags = matchCase ? 'g' : 'gi';
    const escaped = findText.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(escaped, flags);

    for (const [key, cell] of Object.entries(nextCells)) {
      if (cell.raw === null || cell.raw === undefined) continue;
      const str = String(cell.raw);
      if (regex.test(str)) {
        const replaced = str.replace(regex, replaceText);
        nextCells[key] = { ...cell, raw: replaced };
        count++;
      }
    }
    if (count > 0) updateActiveSheet({ ...activeSheet, cells: nextCells });
    return count;
  };

  const handleTextToColumns = (rangeStr: string, delimiter: string) => {
    const rr = parseRangeRef(rangeStr);
    if (!rr) return;
    const evaluated = evaluateWorkbook(workbook)[activeSheet.id] || {};
    const nextCells = { ...activeSheet.cells };
    let splitRows = 0;
    for (let r = rr.startRow; r <= rr.endRow; r++) {
      const txt = evaluated[toCellKey(r, rr.startCol)]?.display ?? '';
      if (!txt) continue;
      const parts = txt.split(delimiter).map((p) => p.trim());
      parts.forEach((p, idx) => {
        nextCells[toCellKey(r, rr.startCol + idx)] = {
          raw: p,
          style: activeSheet.cells[toCellKey(r, rr.startCol + idx)]?.style,
        };
      });
      splitRows++;
    }
    updateActiveSheet({ ...activeSheet, cells: nextCells });
    notify(`Split ${splitRows} row(s) using delimiter "${delimiter}".`);
  };

  const handleInsertQuickSum = () => {
    const r = selection.startRow;
    const c = selection.startCol;
    const startCell = toCellKey(1, c);
    const endCell = toCellKey(Math.max(1, r - 1), c);
    const formula = `=SUM(${startCell}:${endCell})`;
    const nextCells = {
      ...activeSheet.cells,
      [activeCellKey]: {
        raw: formula,
        style: { ...(activeSheet.cells[activeCellKey]?.style || {}), bold: true },
      },
    };
    updateActiveSheet({ ...activeSheet, cells: nextCells });
  };

  const handleImportFile = async (file: File) => {
    try {
      const buf = await file.arrayBuffer();
      const imported = importXlsxBuffer(buf, file.name);
      if (onImportNewWorkbook) {
        onImportNewWorkbook(imported);
      } else {
        commitWorkbookChange({
          ...workbook,
          sheets: [...workbook.sheets, ...imported.sheets],
          activeSheetId: imported.sheets[0]?.id || workbook.activeSheetId,
          updatedAt: new Date().toISOString(),
        });
      }
      notify(`Imported "${file.name}" (${imported.sheets.length} sheet(s)).`);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to parse spreadsheet file.');
    }
  };

  const handleExportXlsx = () => {
    const bytes = exportWorkbookToXlsx(workbook);
    const blob = new Blob([bytes.buffer as ArrayBuffer], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${workbook.name.replace(/[^a-z0-9_-]/gi, '_')}.xlsx`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportCsv = () => {
    const csv = exportSheetToCsv(workbook, activeSheet.id);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${activeSheet.name.replace(/[^a-z0-9_-]/gi, '_')}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleAddConditionalRule = (rule: ConditionalFormatRule) => {
    updateActiveSheet({
      ...activeSheet,
      conditionalFormats: [...activeSheet.conditionalFormats, rule],
    });
    notify(`Applied Conditional Formatting rule to ${rule.range}.`);
  };

  const handleAddValidationRule = (rule: DataValidationRule) => {
    updateActiveSheet({
      ...activeSheet,
      validations: [...activeSheet.validations, rule],
    });
    notify(`Saved Data Validation rule on ${rule.range}.`);
  };

  const handleInsertChart = (chart: ExcelChartDef) => {
    commitWorkbookChange({
      ...workbook,
      charts: [...workbook.charts, chart],
      updatedAt: new Date().toISOString(),
    });
    setAnalyticsOpen(true);
    notify(`Inserted chart "${chart.title}".`);
  };

  const handleInsertPivot = (pivot: PivotTableDef) => {
    commitWorkbookChange({
      ...workbook,
      pivots: [...workbook.pivots, pivot],
      updatedAt: new Date().toISOString(),
    });
    setAnalyticsOpen(true);
    notify(`Created PivotTable "${pivot.name}".`);
  };

  const selectionRangeStr = selectionToRangeString(selection);

  return (
    <div className={`flex flex-col border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden bg-white dark:bg-[#0B1120] ${heightClass}`}>
      <ExcelRibbonToolbar
        canUndo={undoStack.length > 0}
        canRedo={redoStack.length > 0}
        onUndo={handleUndo}
        onRedo={handleRedo}
        activeStyle={activeStyle}
        onApplyStyle={handleApplyStyle}
        onToggleBorderAll={handleToggleBorderAll}
        onMergeToggle={handleMergeToggle}
        onFillDown={handleFillDown}
        onCopyRange={handleCopyRange}
        onSortColumn={handleSortColumn}
        onToggleAutoFilter={handleToggleAutoFilter}
        autoFilterActive={Boolean(activeSheet.autoFilter)}
        onRemoveDuplicates={handleRemoveDuplicates}
        onFlashFill={handleFlashFill}
        onHideSelection={handleHideSelection}
        onUnhideAll={handleUnhideAll}
        onFreezeAtSelection={handleFreezeAtSelection}
        onUnfreeze={handleUnfreeze}
        onConvertToTable={handleConvertToTable}
        onOpenFindReplace={() => setShowFindReplace(true)}
        onOpenConditionalFormat={() => setShowCondFormat(true)}
        onOpenDataValidation={() => setShowDataValidation(true)}
        onOpenTextToColumns={() => setShowTextToCols(true)}
        onOpenChartBuilder={() => setShowChartBuilder(true)}
        onOpenPivotBuilder={() => setShowPivotBuilder(true)}
        onOpenGoalSeek={() => setShowGoalSeek(true)}
        onOpenFunctionHelper={() => setShowFunctionHelper(true)}
        onInsertQuickSum={handleInsertQuickSum}
        onImportFile={handleImportFile}
        onExportXlsx={handleExportXlsx}
        onExportCsv={handleExportCsv}
      />

      {statusNotice && (
        <div className="px-3 py-1 bg-emerald-500/10 border-b border-emerald-500/20 flex items-center justify-between gap-2 text-[11px] text-emerald-700 dark:text-emerald-300 shrink-0">
          <span className="flex items-center gap-1.5">
            <Sparkles className="w-3 h-3 shrink-0" />
            {statusNotice}
          </span>
          <button type="button" onClick={() => setStatusNotice(null)}>
            <X className="w-3 h-3" />
          </button>
        </div>
      )}

      {/* Spreadsheet Grid */}
      <div className="flex-1 min-h-0 flex flex-col">
        <SpreadsheetGrid
          workbook={workbook}
          onChangeWorkbook={commitWorkbookChange}
          selection={selection}
          onSelectionChange={setSelection}
          highlightedCells={highlightedCells}
          showFormulaBar={showFormulaBar}
          showGridlines={showGridlines}
          fontSize={fontSize}
          compact={compact}
          maxHeightClass="flex-1 min-h-0"
          onOpenFunctionHelper={() => setShowFunctionHelper(true)}
          onAskMentorAboutError={(cellKey, formula, errorCode) => {
            onAskMentor?.(cellKey, formula, `Help me understand and fix this Excel error (${errorCode}) in cell ${cellKey}.`);
          }}
        />
      </div>

      {/* Collapsible Embedded Charts & PivotTables Tray */}
      {(workbook.charts.length > 0 || workbook.pivots.length > 0) && (
        <div className="border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0F172A] shrink-0">
          <button
            type="button"
            onClick={() => setAnalyticsOpen((o) => !o)}
            className="w-full px-3 py-1.5 flex items-center justify-between text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800/60"
          >
            <span className="flex items-center gap-2">
              <BarChart3 className="w-3.5 h-3.5 text-emerald-500" />
              <span>
                Workbook PivotTables & Charts · {workbook.pivots.length} PivotTable(s) · {workbook.charts.length} Chart(s)
              </span>
            </span>
            {analyticsOpen ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronUp className="w-3.5 h-3.5" />}
          </button>

          {analyticsOpen && (
            <div className="p-3 max-h-80 overflow-y-auto grid grid-cols-1 lg:grid-cols-2 gap-3 border-t border-slate-200 dark:border-slate-800">
              {workbook.pivots.map((piv) => (
                <PivotTableCard
                  key={piv.id}
                  pivot={piv}
                  workbook={workbook}
                  onUpdatePivot={(nextPiv) =>
                    commitWorkbookChange({
                      ...workbook,
                      pivots: workbook.pivots.map((p) => (p.id === nextPiv.id ? nextPiv : p)),
                      updatedAt: new Date().toISOString(),
                    })
                  }
                  onDeletePivot={() =>
                    commitWorkbookChange({
                      ...workbook,
                      pivots: workbook.pivots.filter((p) => p.id !== piv.id),
                      updatedAt: new Date().toISOString(),
                    })
                  }
                />
              ))}
              {workbook.charts.map((ch) => (
                <ExcelChartCard
                  key={ch.id}
                  chart={ch}
                  workbook={workbook}
                  onDelete={() =>
                    commitWorkbookChange({
                      ...workbook,
                      charts: workbook.charts.filter((c) => c.id !== ch.id),
                      updatedAt: new Date().toISOString(),
                    })
                  }
                />
              ))}
            </div>
          )}
        </div>
      )}

      {/* Excel Tables summary strip if any */}
      {workbook.tables.length > 0 && !compact && (
        <div className="px-3 py-1 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 flex flex-wrap items-center gap-3 text-[11px] text-slate-500 dark:text-slate-400 shrink-0">
          <span className="flex items-center gap-1 font-medium text-slate-700 dark:text-slate-300">
            <Table2 className="w-3 h-3 text-emerald-500" /> Tables:
          </span>
          {workbook.tables.map((t) => (
            <span key={t.id} className="font-mono">
              {t.name} ({t.sheetName}!{t.range})
            </span>
          ))}
        </div>
      )}

      {/* Modals */}
      {showFindReplace && (
        <FindReplaceModal
          onClose={() => setShowFindReplace(false)}
          onReplaceAll={handleReplaceAll}
        />
      )}
      {showCondFormat && (
        <ConditionalFormatModal
          defaultRange={selectionRangeStr}
          onClose={() => setShowCondFormat(false)}
          onAddRule={handleAddConditionalRule}
        />
      )}
      {showDataValidation && (
        <DataValidationModal
          defaultRange={selectionRangeStr}
          onClose={() => setShowDataValidation(false)}
          onAddRule={handleAddValidationRule}
        />
      )}
      {showTextToCols && (
        <TextToColumnsModal
          defaultRange={selectionRangeStr}
          onClose={() => setShowTextToCols(false)}
          onApply={handleTextToColumns}
        />
      )}
      {showChartBuilder && (
        <ChartBuilderModal
          workbook={workbook}
          defaultRange={selectionRangeStr}
          onClose={() => setShowChartBuilder(false)}
          onInsertChart={handleInsertChart}
        />
      )}
      {showPivotBuilder && (
        <PivotBuilderModal
          workbook={workbook}
          defaultRange={selectionRangeStr}
          onClose={() => setShowPivotBuilder(false)}
          onInsertPivot={handleInsertPivot}
        />
      )}
      {showGoalSeek && (
        <GoalSeekModal
          workbook={workbook}
          onClose={() => setShowGoalSeek(false)}
          onApplyValue={(cellKey, val) => {
            updateActiveSheet({
              ...activeSheet,
              cells: {
                ...activeSheet.cells,
                [cellKey]: {
                  ...(activeSheet.cells[cellKey] || {}),
                  raw: val,
                },
              },
            });
            notify(`Goal Seek applied ${val} to ${cellKey}.`);
          }}
        />
      )}
      {showFunctionHelper && (
        <FunctionHelperModal
          onClose={() => setShowFunctionHelper(false)}
          onInsertTemplate={(syntax) => {
            updateActiveSheet({
              ...activeSheet,
              cells: {
                ...activeSheet.cells,
                [activeCellKey]: {
                  ...(activeSheet.cells[activeCellKey] || {}),
                  raw: syntax,
                },
              },
            });
            notify(`Inserted template ${syntax} into ${activeCellKey}. Edit references as needed.`);
          }}
        />
      )}
    </div>
  );
}
