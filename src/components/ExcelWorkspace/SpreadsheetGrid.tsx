import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  FunctionSquare,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import {
  colIndexToLetter,
  evaluateWorkbook,
  getSheetBounds,
  parseCellKey,
  parseRangeRef,
  toCellKey,
} from '../../excel/excelEngine';
import type {
  CellData,
  ConditionalFormatRule,
  DataValidationRule,
  EvaluatedCell,
  WorkbookData,
  WorksheetData,
} from '../../excel/types';

export interface SelectionRange {
  startRow: number;
  startCol: number;
  endRow: number;
  endCol: number;
}

export function selectionToRangeString(sel: SelectionRange): string {
  const r1 = Math.min(sel.startRow, sel.endRow);
  const r2 = Math.max(sel.startRow, sel.endRow);
  const c1 = Math.min(sel.startCol, sel.endCol);
  const c2 = Math.max(sel.startCol, sel.endCol);
  const a = toCellKey(r1, c1);
  const b = toCellKey(r2, c2);
  return a === b ? a : `${a}:${b}`;
}

interface SpreadsheetGridProps {
  workbook: WorkbookData;
  onChangeWorkbook: (next: WorkbookData, recordUndo?: boolean) => void;
  selection: SelectionRange;
  onSelectionChange: (sel: SelectionRange) => void;
  highlightedCells?: string[];
  showFormulaBar?: boolean;
  showGridlines?: boolean;
  fontSize?: number;
  maxHeightClass?: string;
  compact?: boolean;
  onOpenFunctionHelper?: () => void;
  onAskMentorAboutError?: (cellKey: string, formula: string, errorCode: string) => void;
}

function matchesConditionalRule(
  rule: ConditionalFormatRule,
  cell: EvaluatedCell | undefined,
  allCells: Record<string, EvaluatedCell>,
  colValues: Record<number, string[]>,
  colIdx: number
): boolean {
  if (!cell || cell.display === '') return false;
  const num = typeof cell.value === 'number' ? cell.value : Number(cell.value);
  const v1 = Number(rule.value1);
  const v2 = Number(rule.value2);

  switch (rule.type) {
    case 'greaterThan':
      return Number.isFinite(num) && Number.isFinite(v1) && num > v1;
    case 'lessThan':
      return Number.isFinite(num) && Number.isFinite(v1) && num < v1;
    case 'between':
      return (
        Number.isFinite(num) &&
        Number.isFinite(v1) &&
        Number.isFinite(v2) &&
        num >= Math.min(v1, v2) &&
        num <= Math.max(v1, v2)
      );
    case 'equalTo':
      return (
        cell.display.toLowerCase() === String(rule.value1 ?? '').toLowerCase() ||
        (Number.isFinite(num) && Number.isFinite(v1) && num === v1)
      );
    case 'textContains':
      return cell.display.toLowerCase().includes(String(rule.value1 ?? '').toLowerCase());
    case 'duplicates': {
      const vals = colValues[colIdx] || [];
      return vals.filter((x) => x === cell.display).length > 1;
    }
    case 'top10': {
      const range = parseRangeRef(rule.range);
      if (!range || !Number.isFinite(num)) return false;
      const nums: number[] = [];
      for (let r = range.startRow; r <= range.endRow; r++) {
        for (let c = range.startCol; c <= range.endCol; c++) {
          const ev = allCells[toCellKey(r, c)];
          if (ev && typeof ev.value === 'number') nums.push(ev.value);
        }
      }
      nums.sort((a, b) => b - a);
      const topLimit = Math.max(1, Math.ceil(nums.length * 0.25));
      const threshold = nums[Math.min(topLimit - 1, nums.length - 1)];
      return num >= threshold;
    }
    default:
      return false;
  }
}

export function SpreadsheetGrid({
  workbook,
  onChangeWorkbook,
  selection,
  onSelectionChange,
  highlightedCells = [],
  showFormulaBar = true,
  showGridlines = true,
  fontSize = 13,
  maxHeightClass = 'h-full',
  compact = false,
  onOpenFunctionHelper,
  onAskMentorAboutError,
}: SpreadsheetGridProps) {
  const activeSheet: WorksheetData = useMemo(
    () => workbook.sheets.find((s) => s.id === workbook.activeSheetId) || workbook.sheets[0],
    [workbook.activeSheetId, workbook.sheets]
  );

  const evaluatedAll = useMemo(() => evaluateWorkbook(workbook), [workbook]);
  const evaluatedSheet = evaluatedAll[activeSheet.id] || {};

  const bounds = useMemo(
    () => getSheetBounds(activeSheet, compact ? 22 : 40, compact ? 12 : 16),
    [activeSheet, compact]
  );

  const [editingKey, setEditingKey] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState<string>('');
  const [nameBoxText, setNameBoxText] = useState<string>('A1');
  const [isDragging, setIsDragging] = useState(false);
  const [fillDragging, setFillDragging] = useState(false);
  const [fillTargetEndRow, setFillTargetEndRow] = useState<number | null>(null);
  const [renamingSheetId, setRenamingSheetId] = useState<string | null>(null);
  const [renameDraft, setRenameDraft] = useState('');
  const [filterMenuCol, setFilterMenuCol] = useState<number | null>(null);
  const [validationErrorMsg, setValidationErrorMsg] = useState<string | null>(null);
  const [clipboardCells, setClipboardCells] = useState<{
    rows: CellData[][];
    originRow: number;
    originCol: number;
  } | null>(null);

  const editInputRef = useRef<HTMLInputElement | null>(null);
  const gridContainerRef = useRef<HTMLDivElement | null>(null);

  const activeCellKey = toCellKey(selection.startRow, selection.startCol);
  const activeEval = evaluatedSheet[activeCellKey];
  const activeRaw = activeSheet.cells[activeCellKey]?.raw;
  const formulaBarValue =
    editingKey === activeCellKey
      ? editDraft
      : activeRaw !== null && activeRaw !== undefined
      ? String(activeRaw)
      : '';

  useEffect(() => {
    setNameBoxText(selectionToRangeString(selection));
  }, [selection]);

  useEffect(() => {
    if (editingKey && editInputRef.current) {
      editInputRef.current.focus();
    }
  }, [editingKey]);

  useEffect(() => {
    const onMouseUp = () => {
      if (fillDragging && fillTargetEndRow !== null) {
        // Execute Fill Down from selection rows down to fillTargetEndRow
        const rStart = Math.min(selection.startRow, selection.endRow);
        const rEnd = Math.max(selection.startRow, selection.endRow);
        const cStart = Math.min(selection.startCol, selection.endCol);
        const cEnd = Math.max(selection.startCol, selection.endCol);
        if (fillTargetEndRow > rEnd) {
          const nextCells = { ...activeSheet.cells };
          for (let c = cStart; c <= cEnd; c++) {
            const sourceCell = activeSheet.cells[toCellKey(rEnd, c)];
            if (!sourceCell) continue;
            for (let r = rEnd + 1; r <= fillTargetEndRow; r++) {
              const delta = r - rEnd;
              let nextRaw = sourceCell.raw;
              if (typeof nextRaw === 'string' && nextRaw.startsWith('=')) {
                // Shift relative row references ($Row stays fixed, Row shifts by delta)
                nextRaw = nextRaw.replace(
                  /(\$?)([A-Z]+)(\$?)(\d+)/g,
                  (_m, colLock, colLet, rowLock, rowNum) => {
                    if (rowLock === '$') return `${colLock}${colLet}${rowLock}${rowNum}`;
                    return `${colLock}${colLet}${parseInt(rowNum, 10) + delta}`;
                  }
                );
              } else if (typeof nextRaw === 'number') {
                const prevCell = rEnd > rStart ? activeSheet.cells[toCellKey(rEnd - 1, c)] : null;
                const step =
                  prevCell && typeof prevCell.raw === 'number' ? nextRaw - prevCell.raw : 0;
                nextRaw = nextRaw + step * delta;
              }
              nextCells[toCellKey(r, c)] = {
                raw: nextRaw,
                style: sourceCell.style ? { ...sourceCell.style } : undefined,
              };
            }
          }
          updateActiveSheet({ ...activeSheet, cells: nextCells });
          onSelectionChange({ startRow: rStart, startCol: cStart, endRow: fillTargetEndRow, endCol: cEnd });
        }
      }
      setIsDragging(false);
      setFillDragging(false);
      setFillTargetEndRow(null);
    };
    window.addEventListener('mouseup', onMouseUp);
    return () => window.removeEventListener('mouseup', onMouseUp);
  });

  const updateActiveSheet = useCallback(
    (nextSheet: WorksheetData, recordUndo = true) => {
      onChangeWorkbook(
        {
          ...workbook,
          updatedAt: new Date().toISOString(),
          sheets: workbook.sheets.map((s) => (s.id === nextSheet.id ? nextSheet : s)),
        },
        recordUndo
      );
    },
    [onChangeWorkbook, workbook]
  );

  const validateValueForCell = useCallback(
    (key: string, valStr: string): string | null => {
      const pos = parseCellKey(key);
      if (!pos || valStr.startsWith('=')) return null;
      for (const rule of activeSheet.validations) {
        const range = parseRangeRef(rule.range);
        if (!range) continue;
        if (
          pos.row >= range.startRow &&
          pos.row <= range.endRow &&
          pos.col >= range.startCol &&
          pos.col <= range.endCol
        ) {
          if (valStr.trim() === '') return null;
          if (rule.type === 'list' && rule.options && !rule.options.includes(valStr)) {
            return `Value "${valStr}" is not in allowed dropdown list: ${rule.options.join(', ')}`;
          }
          if (rule.type === 'numberBetween') {
            const n = Number(valStr);
            if (!Number.isFinite(n) || (rule.min !== undefined && n < rule.min) || (rule.max !== undefined && n > rule.max)) {
              return `Value must be a number between ${rule.min ?? '-∞'} and ${rule.max ?? '∞'}.`;
            }
          }
          if (rule.type === 'wholeNumber') {
            const n = Number(valStr);
            if (!Number.isInteger(n)) {
              return 'Data Validation requires a whole integer.';
            }
          }
        }
      }
      return null;
    },
    [activeSheet.validations]
  );

  const commitCellEdit = useCallback(
    (key: string, valueText: string) => {
      const valErr = validateValueForCell(key, valueText);
      if (valErr) {
        setValidationErrorMsg(valErr);
        setEditingKey(null);
        return;
      }
      setValidationErrorMsg(null);
      const nextCells = { ...activeSheet.cells };
      const existing = nextCells[key];
      const trimmed = valueText;
      if (trimmed === '') {
        if (existing?.style) {
          nextCells[key] = { raw: null, style: existing.style };
        } else {
          delete nextCells[key];
        }
      } else {
        let parsedRaw: string | number | boolean = trimmed;
        if (!trimmed.startsWith('=')) {
          if (trimmed.toUpperCase() === 'TRUE') parsedRaw = true;
          else if (trimmed.toUpperCase() === 'FALSE') parsedRaw = false;
          else if (!Number.isNaN(Number(trimmed)) && trimmed.trim() !== '' && !/^0\d+/.test(trimmed)) {
            parsedRaw = Number(trimmed);
          }
        }
        nextCells[key] = {
          raw: parsedRaw,
          style: existing?.style,
        };
      }
      updateActiveSheet({ ...activeSheet, cells: nextCells });
      setEditingKey(null);
    },
    [activeSheet, updateActiveSheet, validateValueForCell]
  );

  const startEditing = (key: string, initialText?: string) => {
    const raw = activeSheet.cells[key]?.raw;
    setEditingKey(key);
    setEditDraft(
      initialText !== undefined
        ? initialText
        : raw !== null && raw !== undefined
        ? String(raw)
        : ''
    );
  };

  // AutoFilter row visibility check
  const hiddenByFilterRows = useMemo(() => {
    const hidden = new Set<number>(activeSheet.hiddenRows || []);
    const af = activeSheet.autoFilter;
    if (!af) return hidden;
    const afRange = parseRangeRef(af.range);
    if (!afRange) return hidden;
    for (let r = afRange.startRow + 1; r <= afRange.endRow; r++) {
      for (const [colKey, allowed] of Object.entries(af.columnFilters || {})) {
        const col = Number(colKey);
        const val = evaluatedSheet[toCellKey(r, col)]?.display ?? '(Blank)';
        const normalizedVal = val === '' ? '(Blank)' : val;
        if (allowed.length > 0 && !allowed.includes(normalizedVal)) {
          hidden.add(r);
        }
      }
    }
    return hidden;
  }, [activeSheet.autoFilter, activeSheet.hiddenRows, evaluatedSheet]);

  const hiddenColsSet = useMemo(() => new Set(activeSheet.hiddenCols || []), [activeSheet.hiddenCols]);
  const highlightedSet = useMemo(() => new Set(highlightedCells.map((c) => c.toUpperCase())), [highlightedCells]);

  // Precompute column values for conditional formatting duplicate checks
  const colValuesForCf = useMemo(() => {
    const map: Record<number, string[]> = {};
    if (activeSheet.conditionalFormats.some((cf) => cf.type === 'duplicates')) {
      for (let c = 0; c < bounds.cols; c++) {
        map[c] = [];
        for (let r = 0; r < bounds.rows; r++) {
          const d = evaluatedSheet[toCellKey(r, c)]?.display;
          if (d) map[c].push(d);
        }
      }
    }
    return map;
  }, [activeSheet.conditionalFormats, bounds.cols, bounds.rows, evaluatedSheet]);

  const getValidationForCell = (r: number, c: number): DataValidationRule | null => {
    for (const rule of activeSheet.validations) {
      const range = parseRangeRef(rule.range);
      if (!range) continue;
      if (r >= range.startRow && r <= range.endRow && c >= range.startCol && c <= range.endCol) {
        return rule;
      }
    }
    return null;
  };

  // Merge helpers
  const mergeMap = useMemo(() => {
    const topLeft = new Map<string, { rowSpan: number; colSpan: number }>();
    const covered = new Set<string>();
    for (const m of activeSheet.merges) {
      topLeft.set(toCellKey(m.startRow, m.startCol), {
        rowSpan: m.endRow - m.startRow + 1,
        colSpan: m.endCol - m.startCol + 1,
      });
      for (let r = m.startRow; r <= m.endRow; r++) {
        for (let c = m.startCol; c <= m.endCol; c++) {
          if (r === m.startRow && c === m.startCol) continue;
          covered.add(toCellKey(r, c));
        }
      }
    }
    return { topLeft, covered };
  }, [activeSheet.merges]);

  const handleGridKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (editingKey) {
      if (e.key === 'Enter') {
        e.preventDefault();
        commitCellEdit(editingKey, editDraft);
        const nextRow = Math.min(bounds.rows - 1, selection.startRow + 1);
        onSelectionChange({ startRow: nextRow, startCol: selection.startCol, endRow: nextRow, endCol: selection.startCol });
      } else if (e.key === 'Tab') {
        e.preventDefault();
        commitCellEdit(editingKey, editDraft);
        const nextCol = Math.min(bounds.cols - 1, selection.startCol + 1);
        onSelectionChange({ startRow: selection.startRow, startCol: nextCol, endRow: selection.startRow, endCol: nextCol });
      } else if (e.key === 'Escape') {
        e.preventDefault();
        setEditingKey(null);
      }
      return;
    }

    // Navigation & shortcuts when not editing
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      const nr = Math.min(bounds.rows - 1, selection.startRow + 1);
      onSelectionChange({
        startRow: nr,
        startCol: selection.startCol,
        endRow: e.shiftKey ? selection.endRow : nr,
        endCol: e.shiftKey ? selection.endCol : selection.startCol,
      });
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      const nr = Math.max(0, selection.startRow - 1);
      onSelectionChange({
        startRow: nr,
        startCol: selection.startCol,
        endRow: e.shiftKey ? selection.endRow : nr,
        endCol: e.shiftKey ? selection.endCol : selection.startCol,
      });
    } else if (e.key === 'ArrowRight' || e.key === 'Tab') {
      e.preventDefault();
      const nc = Math.min(bounds.cols - 1, selection.startCol + 1);
      onSelectionChange({
        startRow: selection.startRow,
        startCol: nc,
        endRow: e.shiftKey ? selection.endRow : selection.startRow,
        endCol: e.shiftKey ? selection.endCol : nc,
      });
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      const nc = Math.max(0, selection.startCol - 1);
      onSelectionChange({
        startRow: selection.startRow,
        startCol: nc,
        endRow: e.shiftKey ? selection.endRow : selection.startRow,
        endCol: e.shiftKey ? selection.endCol : nc,
      });
    } else if (e.key === 'Enter' || e.key === 'F2') {
      e.preventDefault();
      startEditing(activeCellKey);
    } else if (e.key === 'Delete' || e.key === 'Backspace') {
      e.preventDefault();
      const r1 = Math.min(selection.startRow, selection.endRow);
      const r2 = Math.max(selection.startRow, selection.endRow);
      const c1 = Math.min(selection.startCol, selection.endCol);
      const c2 = Math.max(selection.startCol, selection.endCol);
      const nextCells = { ...activeSheet.cells };
      for (let r = r1; r <= r2; r++) {
        for (let c = c1; c <= c2; c++) {
          const k = toCellKey(r, c);
          if (nextCells[k]?.style) {
            nextCells[k] = { raw: null, style: nextCells[k].style };
          } else {
            delete nextCells[k];
          }
        }
      }
      updateActiveSheet({ ...activeSheet, cells: nextCells });
    } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'c') {
      e.preventDefault();
      const r1 = Math.min(selection.startRow, selection.endRow);
      const r2 = Math.max(selection.startRow, selection.endRow);
      const c1 = Math.min(selection.startCol, selection.endCol);
      const c2 = Math.max(selection.startCol, selection.endCol);
      const rows: CellData[][] = [];
      for (let r = r1; r <= r2; r++) {
        const rowArr: CellData[] = [];
        for (let c = c1; c <= c2; c++) {
          rowArr.push(activeSheet.cells[toCellKey(r, c)] || { raw: null });
        }
        rows.push(rowArr);
      }
      setClipboardCells({ rows, originRow: r1, originCol: c1 });
    } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'v' && clipboardCells) {
      e.preventDefault();
      const nextCells = { ...activeSheet.cells };
      const dr = selection.startRow - clipboardCells.originRow;
      const dc = selection.startCol - clipboardCells.originCol;
      for (let r = 0; r < clipboardCells.rows.length; r++) {
        for (let c = 0; c < clipboardCells.rows[r].length; c++) {
          const src = clipboardCells.rows[r][c];
          let raw = src.raw;
          if (typeof raw === 'string' && raw.startsWith('=')) {
            raw = raw.replace(/(\$?)([A-Z]+)(\$?)(\d+)/g, (_m, colLock, colLet, rowLock, rowNum) => {
              const targetCol =
                colLock === '$'
                  ? colLet
                  : colIndexToLetter(Math.max(0, parseCellKey(`${colLet}1`)!.col + dc));
              const targetRow =
                rowLock === '$' ? rowNum : String(Math.max(1, parseInt(rowNum, 10) + dr));
              return `${colLock}${targetCol}${rowLock}${targetRow}`;
            });
          }
          const destKey = toCellKey(selection.startRow + r, selection.startCol + c);
          if (raw === null && !src.style) delete nextCells[destKey];
          else nextCells[destKey] = { raw, style: src.style ? { ...src.style } : undefined };
        }
      }
      updateActiveSheet({ ...activeSheet, cells: nextCells });
    } else if (!e.ctrlKey && !e.metaKey && !e.altKey && e.key.length === 1) {
      e.preventDefault();
      startEditing(activeCellKey, e.key);
    }
  };

  // Column drag resize
  const handleColResizeStart = (colIdx: number, e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();
    const startX = e.clientX;
    const startW = activeSheet.colWidths[colIdx] ?? 108;
    const onMove = (mv: MouseEvent) => {
      const nextW = Math.max(46, Math.min(420, startW + (mv.clientX - startX)));
      updateActiveSheet(
        {
          ...activeSheet,
          colWidths: { ...activeSheet.colWidths, [colIdx]: nextW },
        },
        false
      );
    };
    const onUp = () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  };

  // Row drag resize
  const handleRowResizeStart = (rowIdx: number, e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();
    const startY = e.clientY;
    const startH = activeSheet.rowHeights[rowIdx] ?? 26;
    const onMove = (mv: MouseEvent) => {
      const nextH = Math.max(20, Math.min(160, startH + (mv.clientY - startY)));
      updateActiveSheet(
        {
          ...activeSheet,
          rowHeights: { ...activeSheet.rowHeights, [rowIdx]: nextH },
        },
        false
      );
    };
    const onUp = () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  };

  // Worksheet management
  const handleAddSheet = () => {
    const n = workbook.sheets.length + 1;
    let candidate = `Sheet${n}`;
    let i = n;
    while (workbook.sheets.some((s) => s.name.toLowerCase() === candidate.toLowerCase())) {
      i++;
      candidate = `Sheet${i}`;
    }
    const newSheet: WorksheetData = {
      id: `sh_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
      name: candidate,
      cells: {},
      colWidths: {},
      rowHeights: {},
      hiddenCols: [],
      hiddenRows: [],
      merges: [],
      freezeRow: 0,
      freezeCol: 0,
      conditionalFormats: [],
      validations: [],
    };
    onChangeWorkbook({
      ...workbook,
      activeSheetId: newSheet.id,
      sheets: [...workbook.sheets, newSheet],
      updatedAt: new Date().toISOString(),
    });
  };

  const handleRenameSheetCommit = (sheetId: string) => {
    const clean = renameDraft.trim().slice(0, 31);
    setRenamingSheetId(null);
    if (!clean) return;
    if (workbook.sheets.some((s) => s.id !== sheetId && s.name.toLowerCase() === clean.toLowerCase())) {
      return;
    }
    const oldSheet = workbook.sheets.find((s) => s.id === sheetId);
    if (!oldSheet || oldSheet.name === clean) return;
    onChangeWorkbook({
      ...workbook,
      sheets: workbook.sheets.map((s) => (s.id === sheetId ? { ...s, name: clean } : s)),
      updatedAt: new Date().toISOString(),
    });
  };

  const handleMoveSheet = (sheetId: string, dir: -1 | 1) => {
    const idx = workbook.sheets.findIndex((s) => s.id === sheetId);
    const target = idx + dir;
    if (idx < 0 || target < 0 || target >= workbook.sheets.length) return;
    const copy = [...workbook.sheets];
    const [moved] = copy.splice(idx, 1);
    copy.splice(target, 0, moved);
    onChangeWorkbook({ ...workbook, sheets: copy, updatedAt: new Date().toISOString() });
  };

  const handleDeleteSheet = (sheetId: string) => {
    if (workbook.sheets.length <= 1) return;
    const remaining = workbook.sheets.filter((s) => s.id !== sheetId);
    const nextActive =
      workbook.activeSheetId === sheetId ? remaining[0].id : workbook.activeSheetId;
    onChangeWorkbook({
      ...workbook,
      activeSheetId: nextActive,
      sheets: remaining,
      updatedAt: new Date().toISOString(),
    });
  };

  const selR1 = Math.min(selection.startRow, selection.endRow);
  const selR2 = Math.max(selection.startRow, selection.endRow);
  const selC1 = Math.min(selection.startCol, selection.endCol);
  const selC2 = Math.max(selection.startCol, selection.endCol);

  // Selected cells quick stats (SUM, AVG, COUNT) like Excel status bar
  const selectionStats = useMemo(() => {
    let count = 0;
    let numCount = 0;
    let sum = 0;
    for (let r = selR1; r <= selR2; r++) {
      for (let c = selC1; c <= selC2; c++) {
        const ev = evaluatedSheet[toCellKey(r, c)];
        if (ev && ev.display !== '') {
          count++;
          if (typeof ev.value === 'number' && Number.isFinite(ev.value)) {
            numCount++;
            sum += ev.value;
          }
        }
      }
    }
    return {
      count,
      numCount,
      sum,
      avg: numCount > 0 ? sum / numCount : 0,
    };
  }, [evaluatedSheet, selC1, selC2, selR1, selR2]);

  const afRange = activeSheet.autoFilter ? parseRangeRef(activeSheet.autoFilter.range) : null;

  return (
    <div className={`flex flex-col border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1120] overflow-hidden ${maxHeightClass}`}>
      {/* Formula Bar & Name Box */}
      {showFormulaBar && (
        <div className="flex items-center gap-2 px-2.5 py-1.5 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0F172A] shrink-0">
          <input
            type="text"
            value={nameBoxText}
            onChange={(e) => setNameBoxText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                const parsed = parseRangeRef(nameBoxText);
                if (parsed) {
                  onSelectionChange({
                    startRow: parsed.startRow,
                    startCol: parsed.startCol,
                    endRow: parsed.endRow,
                    endCol: parsed.endCol,
                  });
                  gridContainerRef.current?.focus();
                }
              }
            }}
            aria-label="Name Box cell address"
            title="Name Box — type a cell or range (e.g. D4 or A1:C5) and press Enter"
            className="w-24 px-2 py-1 text-xs font-mono font-semibold text-center rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 focus:outline-none focus:border-emerald-500"
          />

          <button
            type="button"
            onClick={onOpenFunctionHelper}
            title="Insert Excel Function Reference"
            className="p-1 rounded text-emerald-600 dark:text-emerald-400 hover:bg-slate-200 dark:hover:bg-slate-800 shrink-0"
          >
            <FunctionSquare className="w-4 h-4" />
          </button>

          <input
            type="text"
            value={formulaBarValue}
            onFocus={() => {
              if (editingKey !== activeCellKey) {
                startEditing(activeCellKey);
              }
            }}
            onChange={(e) => {
              if (editingKey !== activeCellKey) {
                setEditingKey(activeCellKey);
              }
              setEditDraft(e.target.value);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                commitCellEdit(activeCellKey, editDraft);
                gridContainerRef.current?.focus();
              } else if (e.key === 'Escape') {
                setEditingKey(null);
                gridContainerRef.current?.focus();
              }
            }}
            placeholder="Enter value or Excel formula starting with = (e.g. =SUM(G2:G13) or =XLOOKUP(...))"
            aria-label="Formula bar"
            className="flex-1 min-w-0 px-2.5 py-1 text-xs font-mono rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-none focus:border-emerald-500"
          />

          {activeEval?.isError && (
            <div className="flex items-center gap-1.5 text-[11px] text-rose-600 dark:text-rose-400 shrink-0">
              <AlertCircle className="w-3.5 h-3.5" />
              <span className="font-mono font-semibold">{activeEval.errorCode}</span>
              {onAskMentorAboutError && (
                <button
                  type="button"
                  onClick={() =>
                    onAskMentorAboutError(
                      activeCellKey,
                      String(activeRaw ?? ''),
                      activeEval.errorCode || '#ERROR!'
                    )
                  }
                  className="underline hover:text-rose-500"
                >
                  Explain
                </button>
              )}
            </div>
          )}
        </div>
      )}

      {/* Validation or Formula Error Banner */}
      {(validationErrorMsg || (activeEval?.isError && activeEval.errorExplanation)) && (
        <div className="px-3 py-1.5 bg-amber-500/10 border-b border-amber-500/30 flex items-center justify-between gap-2 text-xs text-amber-800 dark:text-amber-200 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <AlertCircle className="w-3.5 h-3.5 text-amber-500 shrink-0" />
            <span className="truncate">
              {validationErrorMsg || `${activeCellKey} (${activeEval?.errorCode}): ${activeEval?.errorExplanation}`}
            </span>
          </div>
          {validationErrorMsg && (
            <button type="button" onClick={() => setValidationErrorMsg(null)}>
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      )}

      {/* Main Scrollable Spreadsheet Grid */}
      <div
        ref={gridContainerRef}
        tabIndex={0}
        onKeyDown={handleGridKeyDown}
        className="flex-1 overflow-auto relative focus:outline-none select-none"
      >
        <table className="border-collapse table-fixed">
          <thead>
            <tr>
              {/* Top-left corner select-all cell */}
              <th
                onClick={() =>
                  onSelectionChange({
                    startRow: 0,
                    startCol: 0,
                    endRow: bounds.rows - 1,
                    endCol: bounds.cols - 1,
                  })
                }
                className="sticky top-0 left-0 z-30 w-11 min-w-[44px] h-7 bg-slate-100 dark:bg-slate-900 border-r border-b border-slate-300 dark:border-slate-700 text-[10px] text-slate-500 cursor-pointer"
                title="Select all cells"
              />
              {Array.from({ length: bounds.cols }, (_, c) => {
                if (hiddenColsSet.has(c)) return null;
                const width = activeSheet.colWidths[c] ?? 108;
                const isColSelected = c >= selC1 && c <= selC2;
                const isFrozenCol = c < activeSheet.freezeCol;
                const hasFilter =
                  afRange &&
                  c >= afRange.startCol &&
                  c <= afRange.endCol &&
                  activeSheet.autoFilter;

                // Collect unique values in filtered range for dropdown menu
                const filterUniqueVals =
                  filterMenuCol === c && afRange
                    ? Array.from(
                        new Set(
                          Array.from(
                            { length: afRange.endRow - afRange.startRow },
                            (_, idx) => {
                              const d =
                                evaluatedSheet[toCellKey(afRange.startRow + 1 + idx, c)]?.display ??
                                '';
                              return d === '' ? '(Blank)' : d;
                            }
                          )
                        )
                      ).sort()
                    : [];

                return (
                  <th
                    key={c}
                    style={{ width, minWidth: width, maxWidth: width }}
                    onClick={() =>
                      onSelectionChange({
                        startRow: 0,
                        startCol: c,
                        endRow: bounds.rows - 1,
                        endCol: c,
                      })
                    }
                    className={`sticky top-0 ${isFrozenCol ? 'z-30' : 'z-20'} h-7 px-1 text-[11px] font-mono font-semibold border-r border-b border-slate-300 dark:border-slate-700 relative cursor-pointer ${
                      isColSelected
                        ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                        : 'bg-slate-100 dark:bg-slate-900 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    <div className="flex items-center justify-center gap-1">
                      <span>{colIndexToLetter(c)}</span>
                      {hasFilter && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setFilterMenuCol(filterMenuCol === c ? null : c);
                          }}
                          className="p-0.5 rounded hover:bg-slate-200 dark:hover:bg-slate-800"
                          title="Filter column"
                        >
                          <ChevronDown className="w-3 h-3 text-emerald-500" />
                        </button>
                      )}
                    </div>

                    {/* AutoFilter Popover */}
                    {filterMenuCol === c && activeSheet.autoFilter && (
                      <div
                        onClick={(e) => e.stopPropagation()}
                        className="absolute top-7 left-0 w-48 max-h-56 overflow-y-auto bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded shadow-lg p-2 z-50 text-left font-sans font-normal text-xs space-y-1.5"
                      >
                        <div className="flex items-center justify-between pb-1 border-b border-slate-200 dark:border-slate-800">
                          <span className="font-semibold">Filter {colIndexToLetter(c)}</span>
                          <button
                            type="button"
                            onClick={() => {
                              const nextAf = { ...activeSheet.autoFilter! };
                              delete nextAf.columnFilters[c];
                              updateActiveSheet({ ...activeSheet, autoFilter: nextAf });
                              setFilterMenuCol(null);
                            }}
                            className="text-sky-600 dark:text-sky-400 text-[11px]"
                          >
                            Clear
                          </button>
                        </div>
                        {filterUniqueVals.map((val) => {
                          const currentAllowed = activeSheet.autoFilter?.columnFilters[c] || [];
                          const checked =
                            currentAllowed.length === 0 || currentAllowed.includes(val);
                          return (
                            <label key={val} className="flex items-center gap-1.5 cursor-pointer truncate">
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={() => {
                                  const nextAllowed =
                                    currentAllowed.length === 0
                                      ? filterUniqueVals.filter((x) => x !== val)
                                      : checked
                                      ? currentAllowed.filter((x) => x !== val)
                                      : [...currentAllowed, val];
                                  updateActiveSheet({
                                    ...activeSheet,
                                    autoFilter: {
                                      ...activeSheet.autoFilter!,
                                      columnFilters: {
                                        ...activeSheet.autoFilter!.columnFilters,
                                        [c]: nextAllowed,
                                      },
                                    },
                                  });
                                }}
                              />
                              <span className="truncate">{val}</span>
                            </label>
                          );
                        })}
                      </div>
                    )}

                    {/* Column resize handle */}
                    <div
                      onMouseDown={(e) => handleColResizeStart(c, e)}
                      className="absolute top-0 right-0 w-1.5 h-full cursor-col-resize hover:bg-emerald-500/60"
                    />
                  </th>
                );
              })}
            </tr>
          </thead>

          <tbody>
            {Array.from({ length: bounds.rows }, (_, r) => {
              if (hiddenByFilterRows.has(r)) return null;
              const rowH = activeSheet.rowHeights[r] ?? 26;
              const isRowSelected = r >= selR1 && r <= selR2;
              const isFrozenRow = r < activeSheet.freezeRow;

              return (
                <tr key={r} style={{ height: rowH }}>
                  {/* Row number header */}
                  <th
                    onClick={() =>
                      onSelectionChange({
                        startRow: r,
                        startCol: 0,
                        endRow: r,
                        endCol: bounds.cols - 1,
                      })
                    }
                    className={`sticky left-0 ${isFrozenRow ? 'z-20' : 'z-10'} w-11 min-w-[44px] text-[11px] font-mono font-normal border-r border-b border-slate-300 dark:border-slate-700 relative cursor-pointer ${
                      isRowSelected
                        ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 font-semibold'
                        : 'bg-slate-100 dark:bg-slate-900 text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    {r + 1}
                    <div
                      onMouseDown={(e) => handleRowResizeStart(r, e)}
                      className="absolute bottom-0 left-0 w-full h-1 cursor-row-resize hover:bg-emerald-500/60"
                    />
                  </th>

                  {Array.from({ length: bounds.cols }, (_, c) => {
                    if (hiddenColsSet.has(c)) return null;
                    const key = toCellKey(r, c);
                    if (mergeMap.covered.has(key)) return null;

                    const mergeSpan = mergeMap.topLeft.get(key);
                    const ev = evaluatedSheet[key];
                    const style = ev?.style || activeSheet.cells[key]?.style;
                    const isActive = r === selection.startRow && c === selection.startCol;
                    const inSelection = r >= selR1 && r <= selR2 && c >= selC1 && c <= selC2;
                    const isFillPreview =
                      fillDragging &&
                      fillTargetEndRow !== null &&
                      r > selR2 &&
                      r <= fillTargetEndRow &&
                      c >= selC1 &&
                      c <= selC2;
                    const isHighlighted = highlightedSet.has(key);
                    const isEditing = editingKey === key;
                    const validation = getValidationForCell(r, c);

                    // Conditional formatting check
                    let cfBg: string | undefined;
                    let cfFg: string | undefined;
                    for (const rule of activeSheet.conditionalFormats) {
                      const rr = parseRangeRef(rule.range);
                      if (
                        rr &&
                        r >= rr.startRow &&
                        r <= rr.endRow &&
                        c >= rr.startCol &&
                        c <= rr.endCol &&
                        matchesConditionalRule(rule, ev, evaluatedSheet, colValuesForCf, c)
                      ) {
                        cfBg = rule.bgColor;
                        cfFg = rule.fontColor;
                      }
                    }

                    const bgColor = cfBg || style?.bgColor;
                    const fontColor = cfFg || style?.fontColor;
                    const alignClass =
                      style?.align === 'center'
                        ? 'text-center'
                        : style?.align === 'right'
                        ? 'text-right'
                        : style?.align === 'left'
                        ? 'text-left'
                        : typeof ev?.value === 'number'
                        ? 'text-right'
                        : 'text-left';

                    const borderClasses = [
                      style?.borders?.top ? 'border-t-2 border-t-slate-500 dark:border-t-slate-400' : '',
                      style?.borders?.bottom ? 'border-b-2 border-b-slate-500 dark:border-b-slate-400' : '',
                      style?.borders?.left ? 'border-l-2 border-l-slate-500 dark:border-l-slate-400' : '',
                      style?.borders?.right ? 'border-r-2 border-r-slate-500 dark:border-r-slate-400' : '',
                    ].join(' ');

                    const isNumeric = typeof ev?.value === 'number';
                    const isFillHandleCorner = r === selR2 && c === selC2 && !isEditing;

                    return (
                      <td
                        key={c}
                        rowSpan={mergeSpan?.rowSpan}
                        colSpan={mergeSpan?.colSpan}
                        onMouseDown={(e) => {
                          if (isEditing) return;
                          gridContainerRef.current?.focus();
                          if (e.shiftKey) {
                            onSelectionChange({ ...selection, endRow: r, endCol: c });
                          } else {
                            if (editingKey && editingKey !== key) {
                              commitCellEdit(editingKey, editDraft);
                            }
                            onSelectionChange({ startRow: r, startCol: c, endRow: r, endCol: c });
                            setIsDragging(true);
                          }
                        }}
                        onMouseEnter={() => {
                          if (isDragging) {
                            onSelectionChange({ ...selection, endRow: r, endCol: c });
                          } else if (fillDragging) {
                            setFillTargetEndRow(r);
                          }
                        }}
                        onDoubleClick={() => startEditing(key)}
                        style={{
                          fontSize: `${style?.fontSize || fontSize}px`,
                          backgroundColor: bgColor,
                          color: ev?.isError ? '#F43F5E' : fontColor,
                        }}
                        className={`relative px-1.5 py-0.5 truncate ${
                          showGridlines
                            ? 'border-r border-b border-slate-200 dark:border-slate-800/80'
                            : ''
                        } ${borderClasses} ${alignClass} ${
                          isNumeric ? 'font-mono tabular-nums' : ''
                        } ${style?.bold ? 'font-bold' : ''} ${style?.italic ? 'italic' : ''} ${
                          isActive
                            ? 'outline-2 outline-emerald-500 -outline-offset-2 z-10'
                            : inSelection
                            ? 'bg-emerald-500/12'
                            : isFillPreview
                            ? 'bg-sky-500/15 outline-1 outline-dashed outline-sky-500'
                            : isHighlighted
                            ? 'ring-2 ring-inset ring-amber-400/80 bg-amber-500/10'
                            : ''
                        }`}
                      >
                        {isEditing ? (
                          validation?.type === 'list' && validation.options?.length ? (
                            <select
                              autoFocus
                              value={editDraft}
                              onChange={(e) => commitCellEdit(key, e.target.value)}
                              onBlur={() => setEditingKey(null)}
                              className="w-full h-full bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 text-xs focus:outline-none"
                            >
                              <option value="">-- Select --</option>
                              {validation.options.map((opt) => (
                                <option key={opt} value={opt}>
                                  {opt}
                                </option>
                              ))}
                            </select>
                          ) : (
                            <input
                              ref={editInputRef}
                              type="text"
                              value={editDraft}
                              onChange={(e) => setEditDraft(e.target.value)}
                              onBlur={() => commitCellEdit(key, editDraft)}
                              className="w-full h-full bg-transparent text-slate-900 dark:text-slate-100 font-mono text-xs focus:outline-none"
                            />
                          )
                        ) : (
                          <div className="flex items-center justify-between gap-1 truncate">
                            <span className="truncate w-full">{ev?.display ?? ''}</span>
                            {isActive && validation?.type === 'list' && (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  startEditing(key);
                                }}
                                className="text-slate-400 hover:text-emerald-500 shrink-0"
                                title="Open dropdown list"
                              >
                                <ChevronDown className="w-3 h-3" />
                              </button>
                            )}
                          </div>
                        )}

                        {/* Excel Fill Handle */}
                        {isFillHandleCorner && (
                          <div
                            onMouseDown={(e) => {
                              e.stopPropagation();
                              setFillDragging(true);
                              setFillTargetEndRow(selR2);
                            }}
                            title="Drag down to AutoFill / copy formula"
                            className="absolute -bottom-1 -right-1 w-2.5 h-2.5 bg-emerald-600 border border-white dark:border-slate-950 cursor-crosshair z-20"
                          />
                        )}
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Bottom Worksheet Tabs & Status Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-2 py-1.5 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0F172A] text-xs shrink-0">
        <div className="flex items-center gap-1 overflow-x-auto max-w-full">
          {workbook.sheets.map((s, idx) => {
            const isActive = s.id === activeSheet.id;
            return (
              <div
                key={s.id}
                className={`group flex items-center gap-1 px-2.5 py-1 rounded border text-xs transition-colors ${
                  isActive
                    ? 'bg-white dark:bg-slate-900 border-emerald-500 text-emerald-700 dark:text-emerald-300 font-semibold'
                    : 'border-transparent text-slate-600 dark:text-slate-400 hover:bg-slate-200/60 dark:hover:bg-slate-800/60'
                }`}
              >
                {renamingSheetId === s.id ? (
                  <input
                    autoFocus
                    value={renameDraft}
                    onChange={(e) => setRenameDraft(e.target.value)}
                    onBlur={() => handleRenameSheetCommit(s.id)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') handleRenameSheetCommit(s.id);
                      if (e.key === 'Escape') setRenamingSheetId(null);
                    }}
                    className="w-24 px-1 bg-transparent border-b border-emerald-500 focus:outline-none text-xs"
                  />
                ) : (
                  <button
                    type="button"
                    onClick={() =>
                      onChangeWorkbook({ ...workbook, activeSheetId: s.id }, false)
                    }
                    onDoubleClick={() => {
                      setRenamingSheetId(s.id);
                      setRenameDraft(s.name);
                    }}
                    title="Click to switch sheet · Double-click to rename"
                    className="whitespace-nowrap"
                  >
                    {s.name}
                  </button>
                )}

                {isActive && (
                  <div className="flex items-center gap-0.5 ml-1">
                    {idx > 0 && (
                      <button
                        type="button"
                        onClick={() => handleMoveSheet(s.id, -1)}
                        title="Move sheet left"
                        className="p-0.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                      >
                        <ChevronLeft className="w-3 h-3" />
                      </button>
                    )}
                    {idx < workbook.sheets.length - 1 && (
                      <button
                        type="button"
                        onClick={() => handleMoveSheet(s.id, 1)}
                        title="Move sheet right"
                        className="p-0.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                      >
                        <ChevronRight className="w-3 h-3" />
                      </button>
                    )}
                    {workbook.sheets.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleDeleteSheet(s.id)}
                        title="Delete sheet"
                        className="p-0.5 text-slate-400 hover:text-rose-500"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                )}
              </div>
            );
          })}

          <button
            type="button"
            onClick={handleAddSheet}
            title="Add new worksheet"
            className="p-1 rounded text-slate-500 hover:text-emerald-600 dark:hover:text-emerald-400 hover:bg-slate-200 dark:hover:bg-slate-800"
          >
            <Plus className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Excel Live Selection Summary (Count, Average, Sum) */}
        <div className="flex items-center gap-3 text-[11px] font-mono text-slate-500 dark:text-slate-400 tabular-nums shrink-0">
          {selectionStats.count > 1 && (
            <>
              <span>Count: {selectionStats.count}</span>
              {selectionStats.numCount > 0 && (
                <>
                  <span>Avg: {selectionStats.avg.toFixed(2)}</span>
                  <span>Sum: {selectionStats.sum.toFixed(2)}</span>
                </>
              )}
            </>
          )}
          <span>Ready</span>
        </div>
      </div>
    </div>
  );
}
