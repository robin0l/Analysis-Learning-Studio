import { DetailedCellError, HyperFormula } from 'hyperformula';
import * as XLSX from 'xlsx';
import {
  ExcelExtendedFunctionsPlugin,
  ExcelExtendedFunctionsTranslations,
} from './hyperformulaPlugins';
import type {
  CellData,
  CellNumberFormat,
  CellStyle,
  EvaluatedCell,
  ExcelTableDef,
  PivotTableDef,
  WorkbookData,
  WorksheetData,
} from './types';

let pluginRegistered = false;
function ensurePluginRegistered() {
  if (pluginRegistered) return;
  pluginRegistered = true;
  HyperFormula.registerFunctionPlugin(
    ExcelExtendedFunctionsPlugin,
    ExcelExtendedFunctionsTranslations
  );
}

export function colIndexToLetter(col: number): string {
  let n = col;
  let result = '';
  while (n >= 0) {
    result = String.fromCharCode((n % 26) + 65) + result;
    n = Math.floor(n / 26) - 1;
  }
  return result;
}

export function colLetterToIndex(letters: string): number {
  let col = 0;
  const upper = letters.toUpperCase();
  for (let i = 0; i < upper.length; i++) {
    col = col * 26 + (upper.charCodeAt(i) - 64);
  }
  return col - 1;
}

export function toCellKey(row: number, col: number): string {
  return `${colIndexToLetter(col)}${row + 1}`;
}

export function parseCellKey(key: string): { row: number; col: number } | null {
  const m = key.trim().toUpperCase().match(/^\$?([A-Z]+)\$?(\d+)$/);
  if (!m) return null;
  const col = colLetterToIndex(m[1]);
  const row = parseInt(m[2], 10) - 1;
  if (row < 0 || col < 0) return null;
  return { row, col };
}

export function parseRangeRef(range: string): {
  startRow: number;
  startCol: number;
  endRow: number;
  endCol: number;
} | null {
  const clean = range.replace(/\$/g, '').trim();
  const parts = clean.split(':');
  if (parts.length === 1) {
    const p = parseCellKey(parts[0]);
    if (!p) return null;
    return { startRow: p.row, startCol: p.col, endRow: p.row, endCol: p.col };
  }
  if (parts.length === 2) {
    const a = parseCellKey(parts[0]);
    const b = parseCellKey(parts[1]);
    if (!a || !b) return null;
    return {
      startRow: Math.min(a.row, b.row),
      startCol: Math.min(a.col, b.col),
      endRow: Math.max(a.row, b.row),
      endCol: Math.max(a.col, b.col),
    };
  }
  return null;
}

export const EXCEL_ERROR_EXPLANATIONS: Record<string, string> = {
  '#N/A':
    'Value Not Available: A lookup function (VLOOKUP, XLOOKUP, MATCH) could not find the searched value. Check spelling, extra spaces (use TRIM), or number-vs-text formatting.',
  '#VALUE!':
    'Wrong Value Type: A formula expected a number or valid range but received text or incompatible data (e.g., adding text to a number).',
  '#REF!':
    'Invalid Reference: A formula points to a cell, row, column, or sheet that was deleted or shifted out of bounds.',
  '#DIV/0!':
    'Division by Zero: A formula attempted to divide by 0 or an empty cell. Wrap the formula in IFERROR(..., 0) or check the denominator.',
  '#NAME?':
    'Unrecognized Name: Excel did not recognize a function name, table name, or text without double quotes. Check spelling and ensure text literals use "quotes".',
  '#NUM!':
    'Invalid Numeric Value: A numeric calculation produced an impossible result (e.g., negative square root or invalid date).',
  '#CYCLE!':
    'Circular Reference: A formula directly or indirectly refers back to its own cell.',
  '#SPILL!':
    'Spill Blocked: A dynamic array formula (FILTER, SORT, UNIQUE, SEQUENCE) needs empty adjacent cells to output its results.',
  '#ERROR!':
    'Formula Syntax Error: Check parentheses, commas vs semicolons, and operator syntax.',
};

export function explainExcelError(code: string): string {
  const upper = code.toUpperCase();
  return (
    EXCEL_ERROR_EXPLANATIONS[upper] ||
    'Formula evaluation error. Inspect the formula bar syntax and referenced cell ranges.'
  );
}

// Convert Excel serial date (days since 1899-12-30) to YYYY-MM-DD
export function excelSerialToDateString(serial: number): string {
  if (!Number.isFinite(serial) || serial < 1 || serial > 2958465) {
    return String(serial);
  }
  const utcMs = Date.UTC(1899, 11, 30) + Math.round(serial) * 86400000;
  const d = new Date(utcMs);
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, '0');
  const day = String(d.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function formatCellValue(
  val: string | number | boolean | null,
  format?: CellNumberFormat
): string {
  if (val === null || val === undefined || val === '') return '';
  if (typeof val === 'boolean') return val ? 'TRUE' : 'FALSE';
  if (typeof val === 'string') return val;

  switch (format) {
    case 'currency':
      return new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency: 'USD',
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      }).format(val);
    case 'percentage':
      return `${(val * 100).toFixed(1)}%`;
    case 'number':
      return new Intl.NumberFormat('en-US', {
        maximumFractionDigits: 2,
      }).format(val);
    case 'date':
      return excelSerialToDateString(val);
    case 'text':
      return String(val);
    default: {
      if (Number.isInteger(val)) return String(val);
      const rounded = Number(val.toFixed(6));
      return String(rounded);
    }
  }
}

// Resolves Excel structured references like SalesTable[Revenue] or [@Price] into sheet ranges
export function resolveStructuredReferences(
  formula: string,
  currentSheetName: string,
  currentRow: number,
  tables: ExcelTableDef[]
): string {
  if (!formula.startsWith('=') || tables.length === 0) return formula;
  let out = formula;

  // 1. Table[Column]
  out = out.replace(/([A-Za-z_][A-Za-z0-9_]*)\[([A-Za-z0-9_ ]+)\]/g, (full, tblName, colName) => {
    const tbl = tables.find((t) => t.name.toLowerCase() === String(tblName).toLowerCase());
    if (!tbl) return full;
    const range = parseRangeRef(tbl.range);
    if (!range) return full;
    const colIdx = tbl.headers.findIndex(
      (h) => h.toLowerCase() === String(colName).trim().toLowerCase()
    );
    if (colIdx < 0) return full;
    const targetCol = colIndexToLetter(range.startCol + colIdx);
    const dataStartRow = range.startRow + 2; // 1-based row after header
    const dataEndRow = range.endRow + 1;
    const sheetPrefix = tbl.sheetName.includes(' ')
      ? `'${tbl.sheetName}'!`
      : `${tbl.sheetName}!`;
    return `${sheetPrefix}$${targetCol}$${dataStartRow}:$${targetCol}$${dataEndRow}`;
  });

  // 2. [@Column] row-level reference within table on currentSheet
  out = out.replace(/\[@([A-Za-z0-9_ ]+)\]/g, (full, colName) => {
    const sheetTables = tables.filter(
      (t) => t.sheetName.toLowerCase() === currentSheetName.toLowerCase()
    );
    for (const tbl of sheetTables) {
      const range = parseRangeRef(tbl.range);
      if (!range) continue;
      if (currentRow >= range.startRow + 1 && currentRow <= range.endRow) {
        const colIdx = tbl.headers.findIndex(
          (h) => h.toLowerCase() === String(colName).trim().toLowerCase()
        );
        if (colIdx >= 0) {
          return `${colIndexToLetter(range.startCol + colIdx)}${currentRow + 1}`;
        }
      }
    }
    return full;
  });

  return out;
}

// Convert ISO date string YYYY-MM-DD in raw cell to Excel formula/serial if numberFormat is date or formula uses date
function prepareRawForHyperFormula(
  raw: string | number | boolean | null,
  sheetName: string,
  row: number,
  tables: ExcelTableDef[]
): string | number | boolean | null {
  if (raw === null || raw === undefined || raw === '') return null;
  if (typeof raw === 'string') {
    if (raw.startsWith('=')) {
      return resolveStructuredReferences(raw, sheetName, row, tables);
    }
    // Keep ISO dates readable by HyperFormula date functions using DATE(y,m,d) or string
    if (/^\d{4}-\d{2}-\d{2}$/.test(raw.trim())) {
      return raw.trim();
    }
    const trimmed = raw.trim();
    if (trimmed !== '' && !Number.isNaN(Number(trimmed)) && !/^0\d+/.test(trimmed)) {
      return Number(trimmed);
    }
    return raw;
  }
  return raw;
}

export function getSheetBounds(sheet: WorksheetData, minRows = 40, minCols = 16) {
  let maxRow = minRows - 1;
  let maxCol = minCols - 1;
  for (const key of Object.keys(sheet.cells)) {
    const pos = parseCellKey(key);
    if (pos) {
      if (pos.row > maxRow) maxRow = pos.row;
      if (pos.col > maxCol) maxCol = pos.col;
    }
  }
  return {
    rows: Math.max(sheet.rowCount ?? minRows, maxRow + 1),
    cols: Math.max(sheet.colCount ?? minCols, maxCol + 1),
  };
}

export function evaluateWorkbook(
  workbook: WorkbookData
): Record<string, Record<string, EvaluatedCell>> {
  ensurePluginRegistered();

  const sheetInput: Record<string, (string | number | boolean | null)[][]> = {};
  const boundsBySheet = new Map<string, { rows: number; cols: number }>();

  for (const sheet of workbook.sheets) {
    const bounds = getSheetBounds(sheet, 45, 18);
    boundsBySheet.set(sheet.id, bounds);
    const matrix: (string | number | boolean | null)[][] = Array.from(
      { length: bounds.rows },
      () => Array(bounds.cols).fill(null)
    );

    for (const [key, cell] of Object.entries(sheet.cells)) {
      const pos = parseCellKey(key);
      if (!pos || pos.row >= bounds.rows || pos.col >= bounds.cols) continue;
      matrix[pos.row][pos.col] = prepareRawForHyperFormula(
        cell.raw,
        sheet.name,
        pos.row,
        workbook.tables
      );
    }
    sheetInput[sheet.name] = matrix;
  }

  let hf: HyperFormula;
  try {
    hf = HyperFormula.buildFromSheets(sheetInput, {
      licenseKey: 'gpl-v3',
      useArrayArithmetic: true,
      dateFormats: ['YYYY-MM-DD', 'MM/DD/YYYY', 'DD/MM/YYYY'],
    });
  } catch {
    // Fallback if a sheet name caused build issues
    const result: Record<string, Record<string, EvaluatedCell>> = {};
    for (const s of workbook.sheets) result[s.id] = {};
    return result;
  }

  const output: Record<string, Record<string, EvaluatedCell>> = {};

  for (const sheet of workbook.sheets) {
    const sheetIdNum = hf.getSheetId(sheet.name);
    const bounds = boundsBySheet.get(sheet.id) ?? { rows: 45, cols: 18 };
    const cellMap: Record<string, EvaluatedCell> = {};

    if (sheetIdNum !== undefined) {
      const values = hf.getSheetValues(sheetIdNum);
      for (let r = 0; r < bounds.rows; r++) {
        for (let c = 0; c < bounds.cols; c++) {
          const key = toCellKey(r, c);
          const stored = sheet.cells[key];
          const computed = values[r]?.[c] ?? null;

          // Include cell if it has stored data OR a spilled dynamic array value
          if (!stored && (computed === null || computed === undefined || computed === '')) {
            continue;
          }

          const raw = stored?.raw ?? null;
          const isFormula = typeof raw === 'string' && raw.startsWith('=');
          const style: CellStyle | undefined = stored?.style;

          if (computed instanceof DetailedCellError) {
            const errCode = computed.value || '#ERROR!';
            cellMap[key] = {
              raw,
              value: errCode,
              display: errCode,
              isFormula,
              isError: true,
              errorCode: errCode,
              errorExplanation: explainExcelError(errCode),
              style,
            };
          } else {
            const prim =
              computed === undefined ? null : (computed as string | number | boolean | null);
            const display = formatCellValue(prim, style?.numberFormat);
            cellMap[key] = {
              raw,
              value: prim,
              display,
              isFormula,
              isError: false,
              style,
            };
          }
        }
      }
    }
    output[sheet.id] = cellMap;
  }

  hf.destroy();
  return output;
}

export interface ComputedPivotResult {
  rowHeaders: string[];
  colHeaders: string[];
  matrix: Record<string, Record<string, number | null>>;
  rowTotals: Record<string, number>;
  colTotals: Record<string, number>;
  grandTotal: number;
  availableFields: string[];
  slicerOptions: string[];
}

function groupDateLabel(rawVal: string, grouping: PivotTableDef['dateGrouping']): string {
  if (!grouping || grouping === 'none') return rawVal;
  const d = new Date(rawVal);
  if (Number.isNaN(d.getTime())) return rawVal;
  const y = d.getUTCFullYear();
  const m = d.getUTCMonth() + 1;
  if (grouping === 'year') return String(y);
  if (grouping === 'quarter') return `${y} Q${Math.ceil(m / 3)}`;
  if (grouping === 'month') return `${y}-${String(m).padStart(2, '0')}`;
  return rawVal;
}

function aggregateNums(nums: number[], agg: PivotTableDef['aggregation']): number | null {
  if (nums.length === 0) return null;
  switch (agg) {
    case 'COUNT':
      return nums.length;
    case 'SUM':
      return nums.reduce((a, b) => a + b, 0);
    case 'AVERAGE':
      return nums.reduce((a, b) => a + b, 0) / nums.length;
    case 'MIN':
      return Math.min(...nums);
    case 'MAX':
      return Math.max(...nums);
  }
}

export function computePivotTable(
  workbook: WorkbookData,
  evaluated: Record<string, Record<string, EvaluatedCell>>,
  pivot: PivotTableDef
): ComputedPivotResult {
  const sheet = workbook.sheets.find((s) => s.name === pivot.sourceSheet) || workbook.sheets[0];
  const empty: ComputedPivotResult = {
    rowHeaders: [],
    colHeaders: [],
    matrix: {},
    rowTotals: {},
    colTotals: {},
    grandTotal: 0,
    availableFields: [],
    slicerOptions: [],
  };
  if (!sheet) return empty;

  const sheetEval = evaluated[sheet.id] || {};
  const bounds = parseRangeRef(pivot.sourceRange) || {
    startRow: 0,
    startCol: 0,
    endRow: 40,
    endCol: 12,
  };

  // Detect headers in first row of range
  const headers: Array<{ name: string; col: number }> = [];
  for (let c = bounds.startCol; c <= bounds.endCol; c++) {
    const hCell = sheetEval[toCellKey(bounds.startRow, c)];
    const hName = hCell?.display?.trim();
    if (hName) headers.push({ name: hName, col: c });
  }
  const availableFields = headers.map((h) => h.name);
  if (availableFields.length === 0) return empty;

  const findCol = (name?: string) =>
    headers.find((h) => h.name.toLowerCase() === (name || '').toLowerCase())?.col;

  const rowCol = findCol(pivot.rowField) ?? headers[0].col;
  const colCol = findCol(pivot.colField);
  const valCol = findCol(pivot.valueField) ?? headers[headers.length - 1].col;
  const filterCol = findCol(pivot.filterField);
  const slicerCol = findCol(pivot.slicerField);

  const slicerSet = new Set<string>();
  const records: Array<{ rowKey: string; colKey: string; val: number }> = [];

  for (let r = bounds.startRow + 1; r <= bounds.endRow; r++) {
    const rowCell = sheetEval[toCellKey(r, rowCol)];
    if (!rowCell || rowCell.display === '') continue;

    if (slicerCol !== undefined) {
      const sVal = sheetEval[toCellKey(r, slicerCol)]?.display ?? '(Blank)';
      slicerSet.add(sVal);
      if (pivot.slicerSelected && pivot.slicerSelected.length > 0 && !pivot.slicerSelected.includes(sVal)) {
        continue;
      }
    }

    if (filterCol !== undefined && pivot.filterValues && pivot.filterValues.length > 0) {
      const fVal = sheetEval[toCellKey(r, filterCol)]?.display ?? '(Blank)';
      if (!pivot.filterValues.includes(fVal)) continue;
    }

    const rowKey = groupDateLabel(rowCell.display, pivot.dateGrouping);
    const colKey =
      colCol !== undefined ? sheetEval[toCellKey(r, colCol)]?.display || '(Blank)' : 'Value';

    let numVal: number;
    if (pivot.calculatedField && pivot.calculatedField.formulaExpr.trim()) {
      // Evaluate simple field arithmetic e.g. "Revenue - Cost"
      let expr = pivot.calculatedField.formulaExpr;
      for (const h of headers) {
        const rawV = Number(sheetEval[toCellKey(r, h.col)]?.value ?? 0);
        const safeNum = Number.isFinite(rawV) ? rawV : 0;
        expr = expr.replace(new RegExp(`\\b${h.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'gi'), String(safeNum));
      }
      try {
        // Safe arithmetic evaluation only on numbers + operators
        if (/^[0-9+\-*/().\s]+$/.test(expr)) {
          numVal = Number(Function(`"use strict"; return (${expr});`)());
        } else {
          numVal = 0;
        }
      } catch {
        numVal = 0;
      }
    } else if (pivot.aggregation === 'COUNT') {
      const rawCell = sheetEval[toCellKey(r, valCol)];
      numVal = rawCell && rawCell.display !== '' ? 1 : 0;
    } else {
      const rawNum = Number(sheetEval[toCellKey(r, valCol)]?.value);
      if (!Number.isFinite(rawNum)) continue;
      numVal = rawNum;
    }

    records.push({ rowKey, colKey, val: numVal });
  }

  const rowHeaders = Array.from(new Set(records.map((r) => r.rowKey))).sort();
  const colHeaders = Array.from(new Set(records.map((r) => r.colKey))).sort();

  const buckets = new Map<string, number[]>();
  const rowBuckets = new Map<string, number[]>();
  const colBuckets = new Map<string, number[]>();
  const allVals: number[] = [];

  for (const rec of records) {
    const key = `${rec.rowKey}|||${rec.colKey}`;
    if (!buckets.has(key)) buckets.set(key, []);
    buckets.get(key)!.push(rec.val);

    if (!rowBuckets.has(rec.rowKey)) rowBuckets.set(rec.rowKey, []);
    rowBuckets.get(rec.rowKey)!.push(rec.val);

    if (!colBuckets.has(rec.colKey)) colBuckets.set(rec.colKey, []);
    colBuckets.get(rec.colKey)!.push(rec.val);

    allVals.push(rec.val);
  }

  const matrix: Record<string, Record<string, number | null>> = {};
  const rowTotals: Record<string, number> = {};
  const colTotals: Record<string, number> = {};

  for (const rh of rowHeaders) {
    matrix[rh] = {};
    for (const ch of colHeaders) {
      matrix[rh][ch] = aggregateNums(buckets.get(`${rh}|||${ch}`) || [], pivot.aggregation);
    }
    rowTotals[rh] = aggregateNums(rowBuckets.get(rh) || [], pivot.aggregation) ?? 0;
  }

  for (const ch of colHeaders) {
    colTotals[ch] = aggregateNums(colBuckets.get(ch) || [], pivot.aggregation) ?? 0;
  }

  return {
    rowHeaders,
    colHeaders,
    matrix,
    rowTotals,
    colTotals,
    grandTotal: aggregateNums(allVals, pivot.aggregation) ?? 0,
    availableFields,
    slicerOptions: Array.from(slicerSet).sort(),
  };
}

// Numerical Goal Seek solver against live HyperFormula workbook
export function solveGoalSeek(
  workbook: WorkbookData,
  sheetId: string,
  targetCellKey: string,
  desiredValue: number,
  changingCellKey: string
): { success: boolean; foundValue?: number; achievedTarget?: number; message: string } {
  const sheet = workbook.sheets.find((s) => s.id === sheetId);
  if (!sheet) return { success: false, message: 'Active sheet not found.' };

  const targetPos = parseCellKey(targetCellKey);
  const changingPos = parseCellKey(changingCellKey);
  if (!targetPos || !changingPos) {
    return { success: false, message: 'Invalid cell reference. Use format like B5.' };
  }

  const targetRaw = sheet.cells[targetCellKey.toUpperCase()]?.raw;
  if (typeof targetRaw !== 'string' || !targetRaw.startsWith('=')) {
    return { success: false, message: `Target cell ${targetCellKey} must contain a formula.` };
  }

  const evalWithGuess = (guess: number): number | null => {
    const clone: WorkbookData = {
      ...workbook,
      sheets: workbook.sheets.map((s) =>
        s.id === sheetId
          ? {
              ...s,
              cells: {
                ...s.cells,
                [changingCellKey.toUpperCase()]: {
                  ...(s.cells[changingCellKey.toUpperCase()] || {}),
                  raw: guess,
                },
              },
            }
          : s
      ),
    };
    const res = evaluateWorkbook(clone);
    const val = res[sheetId]?.[targetCellKey.toUpperCase()]?.value;
    return typeof val === 'number' && Number.isFinite(val) ? val : null;
  };

  let x = Number(sheet.cells[changingCellKey.toUpperCase()]?.raw ?? 0);
  if (!Number.isFinite(x)) x = 0;

  // Secant / finite-difference Newton method
  for (let iter = 0; iter < 40; iter++) {
    const fx = evalWithGuess(x);
    if (fx === null) {
      return { success: false, message: 'Target formula produced a non-numeric or error value.' };
    }
    const err = fx - desiredValue;
    if (Math.abs(err) < 1e-4) {
      return {
        success: true,
        foundValue: Number(x.toFixed(4)),
        achievedTarget: Number(fx.toFixed(4)),
        message: `Goal Seek converged in ${iter + 1} iterations.`,
      };
    }
    const delta = Math.max(1e-4, Math.abs(x) * 1e-4);
    const fxd = evalWithGuess(x + delta);
    if (fxd === null) break;
    const slope = (fxd - fx) / delta;
    if (Math.abs(slope) < 1e-9) {
      x += 1;
    } else {
      x = x - err / slope;
    }
  }

  const finalCheck = evalWithGuess(x);
  if (finalCheck !== null && Math.abs(finalCheck - desiredValue) < 0.05) {
    return {
      success: true,
      foundValue: Number(x.toFixed(4)),
      achievedTarget: Number(finalCheck.toFixed(4)),
      message: 'Goal Seek found an approximate solution.',
    };
  }

  return {
    success: false,
    message: `Could not converge to ${desiredValue}. Verify that ${targetCellKey} depends on ${changingCellKey}.`,
  };
}

// Import .xlsx or .xls workbook via SheetJS
export function importXlsxBuffer(buffer: ArrayBuffer, fileName: string): WorkbookData {
  const wb = XLSX.read(buffer, { type: 'array', cellFormula: true });
  const now = new Date().toISOString();
  const sheets: WorksheetData[] = wb.SheetNames.map((name, idx) => {
    const ws = wb.Sheets[name];
    const cells: Record<string, CellData> = {};
    const ref = ws['!ref'];
    if (ref) {
      const decoded = XLSX.utils.decode_range(ref);
      for (let r = decoded.s.r; r <= Math.min(decoded.e.r, 250); r++) {
        for (let c = decoded.s.c; c <= Math.min(decoded.e.c, 40); c++) {
          const addr = XLSX.utils.encode_cell({ r, c });
          const cell = ws[addr];
          if (!cell) continue;
          const raw = cell.f ? `=${cell.f}` : (cell.v ?? null);
          if (raw !== null && raw !== '') {
            cells[addr] = { raw: raw as string | number | boolean };
          }
        }
      }
    }
    return {
      id: `sheet_${Date.now()}_${idx}`,
      name,
      cells,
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
  });

  const cleanTitle = fileName.replace(/\.(xlsx|xls|csv)$/i, '');
  return {
    id: `wb_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    name: cleanTitle || 'Imported Workbook',
    description: `Imported from ${fileName}`,
    isSample: false,
    activeSheetId: sheets[0]?.id || 'sheet_1',
    sheets:
      sheets.length > 0
        ? sheets
        : [
            {
              id: 'sheet_1',
              name: 'Sheet1',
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
            },
          ],
    tables: [],
    charts: [],
    pivots: [],
    createdAt: now,
    updatedAt: now,
  };
}

export function exportWorkbookToXlsx(workbook: WorkbookData): Uint8Array {
  const evaluated = evaluateWorkbook(workbook);
  const outWb = XLSX.utils.book_new();

  for (const sheet of workbook.sheets) {
    const bounds = getSheetBounds(sheet, 1, 1);
    const aoa: (string | number | boolean | null)[][] = [];
    for (let r = 0; r < bounds.rows; r++) {
      const rowArr: (string | number | boolean | null)[] = [];
      for (let c = 0; c < bounds.cols; c++) {
        const key = toCellKey(r, c);
        const ev = evaluated[sheet.id]?.[key];
        const raw = sheet.cells[key]?.raw;
        rowArr.push(ev ? ev.value : raw ?? null);
      }
      // Trim trailing empty cells per row
      while (rowArr.length > 0 && (rowArr[rowArr.length - 1] === null || rowArr[rowArr.length - 1] === '')) {
        rowArr.pop();
      }
      aoa.push(rowArr);
    }
    while (aoa.length > 0 && aoa[aoa.length - 1].length === 0) {
      aoa.pop();
    }
    const ws = XLSX.utils.aoa_to_sheet(aoa);
    // Attach Excel formulas where present
    for (const [key, cell] of Object.entries(sheet.cells)) {
      if (typeof cell.raw === 'string' && cell.raw.startsWith('=')) {
        if (!ws[key]) ws[key] = { t: 'n', v: 0 };
        ws[key].f = cell.raw.slice(1);
      }
    }
    XLSX.utils.book_append_sheet(outWb, ws, sheet.name.slice(0, 31));
  }

  return XLSX.write(outWb, { type: 'array', bookType: 'xlsx' }) as Uint8Array;
}

export function exportSheetToCsv(workbook: WorkbookData, sheetId: string): string {
  const sheet = workbook.sheets.find((s) => s.id === sheetId) || workbook.sheets[0];
  if (!sheet) return '';
  const evaluated = evaluateWorkbook(workbook)[sheet.id] || {};
  const bounds = getSheetBounds(sheet, 1, 1);
  const lines: string[] = [];
  for (let r = 0; r < bounds.rows; r++) {
    const cols: string[] = [];
    let hasContent = false;
    for (let c = 0; c < bounds.cols; c++) {
      const display = evaluated[toCellKey(r, c)]?.display ?? '';
      if (display !== '') hasContent = true;
      const escaped = display.includes(',') || display.includes('"') || display.includes('\n')
        ? `"${display.replace(/"/g, '""')}"`
        : display;
      cols.push(escaped);
    }
    if (hasContent) lines.push(cols.join(','));
  }
  return lines.join('\n');
}

export function getWorkbookSummaryForAi(workbook: WorkbookData): string {
  const evaluated = evaluateWorkbook(workbook);
  const lines: string[] = [`Workbook: ${workbook.name} (${workbook.sheets.length} sheets)`];
  for (const sheet of workbook.sheets) {
    const cellEntries = Object.entries(sheet.cells);
    const sheetEval = evaluated[sheet.id] || {};
    const bounds = getSheetBounds(sheet, 1, 1);
    const maxR = Math.min(bounds.rows, 15);
    const maxC = Math.min(bounds.cols, 12);
    lines.push(`\nSheet "${sheet.name}" (${cellEntries.length} populated cells):`);
    for (let r = 0; r < maxR; r++) {
      const rowVals: string[] = [];
      let nonEmpty = false;
      for (let c = 0; c < maxC; c++) {
        const key = toCellKey(r, c);
        const ev = sheetEval[key];
        if (ev && (ev.display !== '' || ev.isFormula)) {
          nonEmpty = true;
          rowVals.push(ev.isFormula ? `${key}:${ev.raw}=>${ev.display}` : `${key}:${ev.display}`);
        }
      }
      if (nonEmpty) lines.push(`  Row ${r + 1}: ${rowVals.join(' | ')}`);
    }
  }
  return lines.join('\n');
}
