import { evaluateWorkbook } from './excelEngine';
import type { WorkbookData } from './types';

export interface CellTargetCheck {
  sheetName?: string; // defaults to active sheet or first sheet
  cellKey: string; // e.g. "D2"
  expectedValue: string | number | boolean;
  tolerance?: number; // numeric tolerance e.g. 0.05
  requireFormula?: boolean; // default true unless checkStyleOrValueOnly
  requiredFunctionAnyOf?: string[]; // e.g. ["XLOOKUP", "VLOOKUP", "INDEX"]
  requireAbsoluteRef?: boolean; // checks for $ in formula
  caseSensitive?: boolean;
  description?: string;
}

export interface WorkbookArtifactCheck {
  minCharts?: number;
  minPivots?: number;
  minTables?: number;
  minConditionalFormats?: number;
  minValidations?: number;
  requireFreezeRow?: boolean;
}

export interface ExcelEvaluationSpec {
  targetCells: CellTargetCheck[];
  artifactCheck?: WorkbookArtifactCheck;
}

export interface ExcelEvaluationResult {
  passed: boolean;
  scores: {
    resultCorrectness: number;
    formulaLogic: number;
    functionMastery: number;
    structure: number;
    overall: number;
  };
  feedback: string[];
  cellDetails: Array<{
    cellKey: string;
    passed: boolean;
    actualDisplay: string;
    rawFormula: string;
    message: string;
  }>;
}

function valuesMatch(
  actualVal: string | number | boolean | null,
  actualDisplay: string,
  expected: string | number | boolean,
  tolerance = 0.05,
  caseSensitive = false
): boolean {
  if (typeof expected === 'number') {
    const num = typeof actualVal === 'number' ? actualVal : Number(actualVal);
    return Number.isFinite(num) && Math.abs(num - expected) <= tolerance;
  }
  if (typeof expected === 'boolean') {
    if (typeof actualVal === 'boolean') return actualVal === expected;
    return String(actualVal).toUpperCase() === String(expected).toUpperCase();
  }
  const expStr = String(expected).trim();
  const actStr = String(actualVal ?? actualDisplay ?? '').trim();
  if (caseSensitive) return actStr === expStr || actualDisplay.trim() === expStr;
  return (
    actStr.toLowerCase() === expStr.toLowerCase() ||
    actualDisplay.trim().toLowerCase() === expStr.toLowerCase()
  );
}

export function evaluateWorkbookTask(
  workbook: WorkbookData,
  spec: ExcelEvaluationSpec
): ExcelEvaluationResult {
  const evaluatedAll = evaluateWorkbook(workbook);
  const feedback: string[] = [];
  const cellDetails: ExcelEvaluationResult['cellDetails'] = [];

  let valuePasses = 0;
  let formulaPasses = 0;
  let functionPasses = 0;
  let structurePasses = 0;

  const totalChecks = Math.max(1, spec.targetCells.length);

  for (const check of spec.targetCells) {
    const sheet =
      (check.sheetName
        ? workbook.sheets.find((s) => s.name.toLowerCase() === check.sheetName!.toLowerCase())
        : workbook.sheets.find((s) => s.id === workbook.activeSheetId)) || workbook.sheets[0];

    const key = check.cellKey.toUpperCase();
    const sheetEval = (sheet && evaluatedAll[sheet.id]) || {};
    const ev = sheetEval[key];
    const storedRaw = sheet?.cells[key]?.raw;
    const rawStr = storedRaw !== null && storedRaw !== undefined ? String(storedRaw) : '';
    const isFormula = rawStr.startsWith('=');
    const actualDisplay = ev?.display ?? '';

    if (ev?.isError) {
      cellDetails.push({
        cellKey: key,
        passed: false,
        actualDisplay,
        rawFormula: rawStr,
        message: `${key} evaluated to error ${ev.errorCode}: ${ev.errorExplanation}`,
      });
      feedback.push(`Cell ${key} has formula error ${ev.errorCode}. ${ev.errorExplanation || ''}`);
      continue;
    }

    const valOk = ev
      ? valuesMatch(ev.value, ev.display, check.expectedValue, check.tolerance ?? 0.05, check.caseSensitive)
      : false;

    const needsFormula = check.requireFormula !== false;
    const formulaOk = !needsFormula || isFormula;

    let fnOk = true;
    if (check.requiredFunctionAnyOf && check.requiredFunctionAnyOf.length > 0) {
      const upper = rawStr.toUpperCase();
      fnOk = check.requiredFunctionAnyOf.some((fn) => upper.includes(fn.toUpperCase()));
    }

    let absOk = true;
    if (check.requireAbsoluteRef) {
      absOk = rawStr.includes('$');
    }

    if (valOk) valuePasses++;
    if (formulaOk) formulaPasses++;
    if (fnOk) functionPasses++;
    if (absOk) structurePasses++;

    const cellPassed = valOk && formulaOk && fnOk && absOk;
    let msg = '';
    if (!valOk) {
      msg = `Cell ${key}: expected "${check.expectedValue}", got "${actualDisplay || '(empty)'}".`;
    } else if (!formulaOk) {
      msg = `Cell ${key}: result matches, but you typed a static value instead of a live Excel formula starting with "=".`;
    } else if (!fnOk) {
      msg = `Cell ${key}: expected one of [${check.requiredFunctionAnyOf?.join(' / ')}] in your formula.`;
    } else if (!absOk) {
      msg = `Cell ${key}: use absolute cell locking ($) in your formula (e.g. $B$2) so it copies safely across rows.`;
    } else {
      msg = `Cell ${key}: Verified (${rawStr || actualDisplay} -> ${actualDisplay}).`;
    }

    cellDetails.push({
      cellKey: key,
      passed: cellPassed,
      actualDisplay,
      rawFormula: rawStr,
      message: msg,
    });
    if (!cellPassed) feedback.push(msg);
  }

  // Artifact checks (charts, pivots, tables, conditional formatting, etc.)
  let artifactPassed = true;
  if (spec.artifactCheck) {
    const a = spec.artifactCheck;
    const activeSheet =
      workbook.sheets.find((s) => s.id === workbook.activeSheetId) || workbook.sheets[0];
    if (a.minCharts && workbook.charts.length < a.minCharts) {
      artifactPassed = false;
      feedback.push(`Insert at least ${a.minCharts} chart(s) via Insert -> Insert Chart.`);
    }
    if (a.minPivots && workbook.pivots.length < a.minPivots) {
      artifactPassed = false;
      feedback.push(`Create at least ${a.minPivots} PivotTable(s) via Insert -> PivotTable.`);
    }
    if (a.minTables && workbook.tables.length < a.minTables) {
      artifactPassed = false;
      feedback.push(`Format a range as an Excel Table via Insert -> Format as Excel Table.`);
    }
    if (a.minConditionalFormats && (activeSheet?.conditionalFormats.length || 0) < a.minConditionalFormats) {
      artifactPassed = false;
      feedback.push(`Add at least ${a.minConditionalFormats} Conditional Formatting rule(s) from the Home tab.`);
    }
    if (a.minValidations && (activeSheet?.validations.length || 0) < a.minValidations) {
      artifactPassed = false;
      feedback.push(`Add a Data Validation rule from the Data tab.`);
    }
    if (a.requireFreezeRow && (activeSheet?.freezeRow || 0) < 1) {
      artifactPassed = false;
      feedback.push(`Freeze the header row via View -> Freeze Panes at Selection.`);
    }
  }

  const resultCorrectness = Math.round((valuePasses / totalChecks) * 100);
  const formulaLogic = Math.round((formulaPasses / totalChecks) * 100);
  const functionMastery = Math.round((functionPasses / totalChecks) * 100);
  const structure = Math.round(
    ((structurePasses / totalChecks) * 0.7 + (artifactPassed ? 0.3 : 0)) * 100
  );

  const overall = Math.round(
    resultCorrectness * 0.45 +
      formulaLogic * 0.25 +
      functionMastery * 0.2 +
      structure * 0.1
  );

  const passed =
    valuePasses === spec.targetCells.length &&
    formulaPasses === spec.targetCells.length &&
    functionPasses === spec.targetCells.length &&
    structurePasses === spec.targetCells.length &&
    artifactPassed;

  if (passed) {
    feedback.unshift('All target cells, formulas, and spreadsheet checks passed verification.');
  }

  return {
    passed,
    scores: {
      resultCorrectness,
      formulaLogic,
      functionMastery,
      structure,
      overall,
    },
    feedback,
    cellDetails,
  };
}
