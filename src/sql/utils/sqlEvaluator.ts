import { sqliteEngine } from '../db/sqliteEngine';
import type { AttemptScores, SqlPrimitive } from '../db/types';

export interface EvaluationResult {
  passed: boolean;
  scores: AttemptScores;
  feedback: string[];
  userRowCount: number;
  expectedRowCount: number;
  userColumns: string[];
  expectedColumns: string[];
  alternativeApproachAccepted?: string;
}

export interface ExpectedPreview {
  columns: string[];
  sampleRows: SqlPrimitive[][];
  rowCount: number;
}

function normalizeCell(val: SqlPrimitive): string {
  if (val === null || val === undefined) return '__NULL__';
  if (typeof val === 'number') {
    return Number.isInteger(val) ? String(val) : val.toFixed(4);
  }
  if (val instanceof Uint8Array) return `__BLOB_${val.byteLength}__`;
  return String(val).trim();
}

function rowSignature(row: SqlPrimitive[]): string {
  return JSON.stringify(row.map(normalizeCell));
}

function detectConceptUsage(sql: string, concept: string): boolean {
  const upper = sql.toUpperCase();
  const c = concept.toLowerCase();
  if (c.includes('join')) return /\bJOIN\b/.test(upper);
  if (c.includes('left')) return /\bLEFT\s+(OUTER\s+)?JOIN\b/.test(upper);
  if (c.includes('group')) return /\bGROUP\s+BY\b/.test(upper);
  if (c.includes('having')) return /\bHAVING\b/.test(upper);
  if (c.includes('where')) return /\bWHERE\b/.test(upper);
  if (c.includes('order')) return /\bORDER\s+BY\b/.test(upper);
  if (c.includes('limit')) return /\bLIMIT\b/.test(upper);
  if (c.includes('distinct')) return /\bDISTINCT\b/.test(upper);
  if (c.includes('case')) return /\bCASE\b[\s\S]*\bEND\b/.test(upper);
  if (c.includes('cte') || c.includes('with')) return /\bWITH\b/.test(upper);
  if (c.includes('window') || c.includes('over')) return /\bOVER\s*\(/.test(upper);
  if (c.includes('rank') || c.includes('row_number')) {
    return /\b(ROW_NUMBER|RANK|DENSE_RANK)\s*\(/.test(upper);
  }
  if (c.includes('lag') || c.includes('lead')) return /\b(LAG|LEAD)\s*\(/.test(upper);
  if (c.includes('subquery')) return /\(\s*SELECT\b/.test(upper);
  if (c.includes('coalesce') || c.includes('null')) return /\b(COALESCE|IS\s+NULL|IS\s+NOT\s+NULL)\b/.test(upper);
  if (c.includes('date') || c.includes('strftime')) return /\b(STRFTIME|DATE|JULIANDAY|SUBSTR)\s*\(/.test(upper);
  if (c.includes('aggregate') || c.includes('sum') || c.includes('count') || c.includes('avg')) {
    return /\b(SUM|COUNT|AVG|MIN|MAX)\s*\(/.test(upper);
  }
  return true;
}

export function getChallengeExpectedPreview(
  databaseName: string,
  solutionSql: string
): ExpectedPreview | null {
  const res = sqliteEngine.executeQuery(databaseName, solutionSql);
  if (!res.success) return null;
  const lastSelect = [...res.statementResults].reverse().find((s) => s.isSelect);
  if (!lastSelect) return null;
  return {
    columns: lastSelect.columns,
    sampleRows: lastSelect.rows.slice(0, 3),
    rowCount: lastSelect.rowCount,
  };
}

export function evaluateChallengeQuery(params: {
  databaseName: string;
  userSql: string;
  solutionSql: string;
  concepts: string[];
  requireOrder?: boolean;
}): EvaluationResult {
  const { databaseName, userSql, solutionSql, concepts, requireOrder = false } = params;

  const expectedExec = sqliteEngine.executeQuery(databaseName, solutionSql);
  const expectedStmt = [...expectedExec.statementResults].reverse().find((s) => s.isSelect);

  const expectedColumns = expectedStmt?.columns ?? [];
  const expectedRows = expectedStmt?.rows ?? [];

  const userExec = sqliteEngine.executeQuery(databaseName, userSql);
  if (!userExec.success) {
    return {
      passed: false,
      scores: {
        resultCorrectness: 0,
        conceptApplication: 0,
        queryStructure: 20,
        readability: 50,
        overall: 15,
      },
      feedback: [
        `SQLite execution error: ${userExec.errorMessage || 'Check SQL syntax and table/column names.'}`,
      ],
      userRowCount: 0,
      expectedRowCount: expectedRows.length,
      userColumns: [],
      expectedColumns,
    };
  }

  const userStmt = [...userExec.statementResults].reverse().find((s) => s.isSelect);
  if (!userStmt) {
    return {
      passed: false,
      scores: {
        resultCorrectness: 0,
        conceptApplication: 0,
        queryStructure: 20,
        readability: 50,
        overall: 15,
      },
      feedback: ['Your query did not return a SELECT result set.'],
      userRowCount: 0,
      expectedRowCount: expectedRows.length,
      userColumns: [],
      expectedColumns,
    };
  }

  const feedback: string[] = [];
  const userColsLower = userStmt.columns.map((c) => c.toLowerCase());
  const expColsLower = expectedColumns.map((c) => c.toLowerCase());

  const colCountMatch = userStmt.columns.length === expectedColumns.length;
  const exactColNamesMatch =
    colCountMatch && userColsLower.every((c, idx) => c === expColsLower[idx]);

  if (!colCountMatch) {
    feedback.push(
      `Expected ${expectedColumns.length} column(s) [${expectedColumns.join(', ')}], but got ${userStmt.columns.length} [${userStmt.columns.join(', ')}].`
    );
  } else if (!exactColNamesMatch) {
    feedback.push(
      `Column values look aligned in count, though expected column aliases are [${expectedColumns.join(', ')}].`
    );
  }

  let rowsMatch = false;
  let rowOverlapScore = 0;

  if (colCountMatch) {
    const userSigs = userStmt.rows.map(rowSignature);
    const expSigs = expectedRows.map(rowSignature);

    if (requireOrder) {
      rowsMatch =
        userSigs.length === expSigs.length && userSigs.every((sig, idx) => sig === expSigs[idx]);
      if (!rowsMatch && userSigs.length === expSigs.length) {
        const sortedMatch =
          [...userSigs].sort().join('|') === [...expSigs].sort().join('|');
        if (sortedMatch) {
          feedback.push('Row values match, but ORDER BY sequence differs from the requirement.');
          rowOverlapScore = 80;
        }
      }
    } else {
      const sortedUser = [...userSigs].sort();
      const sortedExp = [...expSigs].sort();
      rowsMatch =
        sortedUser.length === sortedExp.length &&
        sortedUser.every((sig, idx) => sig === sortedExp[idx]);
    }

    if (rowsMatch) {
      rowOverlapScore = 100;
    } else if (rowOverlapScore === 0) {
      const expSet = new Set(expSigs);
      const overlap = userSigs.filter((s) => expSet.has(s)).length;
      const denom = Math.max(expSigs.length, userSigs.length, 1);
      rowOverlapScore = Math.round((overlap / denom) * 85);
      feedback.push(
        `Row mismatch: expected ${expectedRows.length} row(s), got ${userStmt.rows.length} row(s).`
      );
    }
  }

  const matchedConcepts = concepts.filter((c) => detectConceptUsage(userSql, c));
  const conceptScore =
    concepts.length === 0 ? 100 : Math.round((matchedConcepts.length / concepts.length) * 100);
  if (conceptScore < 100) {
    const missing = concepts.filter((c) => !detectConceptUsage(userSql, c));
    feedback.push(`Consider practicing target concept(s): ${missing.join(', ')}.`);
  }

  const hasMultiline = userSql.trim().includes('\n') || userSql.trim().length > 25;
  const avoidsSelectStar = !/\bSELECT\s+\*\b/i.test(userSql) || /\bSELECT\s+\*\b/i.test(solutionSql);
  const queryStructure = colCountMatch ? (avoidsSelectStar ? 100 : 82) : 55;
  const readability = hasMultiline ? 95 : 80;
  const resultCorrectness = rowsMatch ? (exactColNamesMatch ? 100 : 92) : rowOverlapScore;

  const overall = Math.round(
    resultCorrectness * 0.65 +
      conceptScore * 0.15 +
      queryStructure * 0.1 +
      readability * 0.1
  );

  const passed = rowsMatch && colCountMatch;
  let alternativeApproachAccepted: string | undefined;

  if (passed) {
    feedback.unshift('Output rows and columns match the verified SQLite result set.');
    const userHasWith = /\bWITH\b/i.test(userSql);
    const solHasWith = /\bWITH\b/i.test(solutionSql);
    if (userHasWith !== solHasWith) {
      alternativeApproachAccepted =
        'Alternative valid SQL structure accepted (your query produces identical verified results).';
    }
  }

  return {
    passed,
    scores: {
      resultCorrectness,
      conceptApplication: conceptScore,
      queryStructure,
      readability,
      overall,
    },
    feedback,
    userRowCount: userStmt.rows.length,
    expectedRowCount: expectedRows.length,
    userColumns: userStmt.columns,
    expectedColumns,
    alternativeApproachAccepted,
  };
}
