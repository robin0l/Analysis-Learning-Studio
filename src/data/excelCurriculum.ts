import { makeSheetFromRows } from '../excel/sampleWorkbooks';
import type { ExcelEvaluationSpec } from '../excel/excelEvaluator';
import type { SkillDomain, WorkbookData } from '../excel/types';

export interface ExcelTaskItem {
  id: string;
  title: string;
  prompt: string;
  targetCells: string[];
  hints: string[]; // 3 progressive hints
  solutionNote: string;
  createWorkbook: () => WorkbookData;
  evalSpec: ExcelEvaluationSpec;
}

export interface ExcelLesson {
  id: string;
  levelNumber: number;
  title: string;
  domain: SkillDomain;
  estimatedMinutes: number;
  summary: string;
  keyTakeaways: string[];
  pitfalls: string[];
  checkQuestion: {
    prompt: string;
    options: string[];
    correctIndex: number;
    explanation: string;
  };
  task?: ExcelTaskItem;
  labRedirect?: {
    nav: 'power-query' | 'vba-lab' | 'projects';
    label: string;
  };
}

export interface ExcelLevelModule {
  levelNumber: number;
  id: string;
  title: string;
  goal: string;
  domain: SkillDomain;
  topics: string[];
  lessons: ExcelLesson[];
}

function makeTaskWorkbook(
  id: string,
  name: string,
  sheetName: string,
  rows: (string | number | boolean | null)[][],
  colWidths?: Record<number, number>,
  extraSheets?: Array<{ name: string; rows: (string | number | boolean | null)[][]; colWidths?: Record<number, number> }>
): WorkbookData {
  const now = new Date().toISOString();
  const mainSheet = makeSheetFromRows(`sh_${id}_main`, sheetName, rows, {
    headerBg: '#065F46',
    colWidths,
  });
  const extras = (extraSheets || []).map((es, idx) =>
    makeSheetFromRows(`sh_${id}_ex_${idx}`, es.name, es.rows, {
      headerBg: '#1E293B',
      colWidths: es.colWidths,
    })
  );
  return {
    id: `task_wb_${id}`,
    name,
    description: `Interactive lesson workbook: ${name}`,
    isSample: false,
    activeSheetId: mainSheet.id,
    sheets: [mainSheet, ...extras],
    tables: [],
    charts: [],
    pivots: [],
    createdAt: now,
    updatedAt: now,
  };
}

export const EXCEL_CURRICULUM: ExcelLevelModule[] = [
  {
    levelNumber: 1,
    id: 'lvl_1',
    title: 'Level 1 — Excel Fundamentals',
    goal: 'Understand workbooks, worksheets, cell addresses, ranges, data entry, formatting, and sorting from absolute zero.',
    domain: 'Excel Fundamentals',
    topics: [
      'Workbooks, worksheets, rows, columns & cell addresses',
      'Entering & editing data, copy/paste, autofill',
      'Formatting (currency, percentage, dates, borders, alignment)',
      'Basic sorting, filtering & keyboard shortcuts',
    ],
    lessons: [
      {
        id: 'l1_basics',
        levelNumber: 1,
        title: '1.1 Grid Anatomy, Cell Addresses & Monthly Expense Tracker',
        domain: 'Excel Fundamentals',
        estimatedMinutes: 12,
        summary:
          'Every Excel workbook holds one or more worksheets. Columns use letters (A, B, C) and rows use numbers (1, 2, 3), forming cell addresses like B4 or ranges like B2:B6. Every calculation begins with an equals sign (=).',
        keyTakeaways: [
          'A single cell is addressed as Column + Row (e.g. C5); a rectangular range uses a colon (B2:B5).',
          'Use the Name Box (top-left) to jump directly to any cell or range.',
          'Always separate raw inputs (amounts, dates) from calculated totals using =SUM(...).',
        ],
        pitfalls: [
          'Typing "$450" as text with spaces instead of numeric 450 formatted as Currency prevents formulas from summing it.',
          'Forgetting the leading "=" turns a formula into plain text.',
        ],
        checkQuestion: {
          prompt: 'Which cell reference represents the rectangular block from column B row 2 down to column B row 10?',
          options: ['B2-B10', 'B2:B10', 'B2,B10', '2B:10B'],
          correctIndex: 1,
          explanation: 'Excel ranges always use a colon (:) between the top-left and bottom-right cells: B2:B10.',
        },
        task: {
          id: 't_l1_expense',
          title: 'Complete the Monthly Expense Tracker',
          prompt:
            'In the Expenses sheet, enter the missing Rent amount (1450) in C2, calculate Total Monthly Expenses in C6 using =SUM(C2:C5), and compute Remaining Budget (Budget minus Total) in C8.',
          targetCells: ['C2', 'C6', 'C8'],
          hints: [
            'Click C2 and type 1450 directly, then press Enter.',
            'Click C6 and write =SUM(C2:C5) so it adds all 4 expense categories.',
            'In C8, subtract C6 (Total Expenses) from C7 (Monthly Budget): =C7-C6.',
          ],
          solutionNote: 'C2 = 1450 | C6 = =SUM(C2:C5) -> 2440 | C8 = =C7-C6 -> 1560',
          createWorkbook: () =>
            makeTaskWorkbook(
              'l1_exp',
              'Monthly Expense Tracker',
              'Expenses',
              [
                ['Category', 'Frequency', 'Amount'],
                ['Rent', 'Monthly', null],
                ['Groceries', 'Monthly', 520],
                ['Utilities', 'Monthly', 190],
                ['Internet & Transit', 'Monthly', 280],
                ['Total Expenses', '', null],
                ['Monthly Budget', '', 4000],
                ['Remaining Budget', '', null],
              ],
              { 0: 175, 1: 110, 2: 120 }
            ),
          evalSpec: {
            targetCells: [
              { cellKey: 'C2', expectedValue: 1450, requireFormula: false },
              { cellKey: 'C6', expectedValue: 2440, requireFormula: true, requiredFunctionAnyOf: ['SUM'] },
              { cellKey: 'C8', expectedValue: 1560, requireFormula: true },
            ],
          },
        },
      },
      {
        id: 'l1_employee_db',
        levelNumber: 1,
        title: '1.2 Employee Directory, Formatting & Freeze Panes',
        domain: 'Excel Fundamentals',
        estimatedMinutes: 10,
        summary:
          'Business spreadsheets combine clean tabular layout with headers frozen at the top, proper currency/date formatting, and quick summary metrics for managers.',
        keyTakeaways: [
          'Keep row 1 as clean, unique column headers with Freeze Row enabled so headers stay visible while scrolling.',
          'Apply Currency formatting from the Home tab instead of manually typing "$" symbols.',
          'Use COUNTA to count non-empty text records (like employee names).',
        ],
        pitfalls: [
          'Using COUNT on text columns (names) returns 0—COUNT only counts numbers; use COUNTA for text.',
        ],
        checkQuestion: {
          prompt: 'Which function counts how many employees have a name entered in column B (B2:B6)?',
          options: ['=COUNT(B2:B6)', '=COUNTA(B2:B6)', '=SUM(B2:B6)', '=LEN(B2:B6)'],
          correctIndex: 1,
          explanation: 'COUNTA counts all non-empty cells (text or numbers), whereas COUNT counts numeric cells only.',
        },
        task: {
          id: 't_l1_emp',
          title: 'Build Employee Headcount & Payroll Total',
          prompt:
            'In the Staff sheet, compute Total Headcount in B8 using COUNTA on B2:B6, calculate Total Payroll in D8 using SUM on D2:D6, and freeze Row 1 (View -> Freeze Panes at row 2, or keep default header freeze).',
          targetCells: ['B8', 'D8'],
          hints: [
            'Select B8 and use =COUNTA(...) over the employee name range B2:B6.',
            'Select D8 and sum the Salary column D2:D6.',
            'Check the View tab -> Freeze Panes if row 1 is not already frozen.',
          ],
          solutionNote: 'B8 = =COUNTA(B2:B6) | D8 = =SUM(D2:D6)',
          createWorkbook: () =>
            makeTaskWorkbook(
              'l1_emp',
              'Employee Directory',
              'Staff',
              [
                ['EmpID', 'EmployeeName', 'Department', 'Salary'],
                ['E-01', 'Maya Lin', 'Analytics', 86000],
                ['E-02', 'Carlos Ruiz', 'Sales', 74000],
                ['E-03', 'Nadia Patel', 'Finance', 92000],
                ['E-04', 'Owen Brooks', 'Operations', 68000],
                ['E-05', 'Hana Sato', 'Analytics', 95000],
                [null, null, null, null],
                ['Headcount:', null, 'Total Payroll:', null],
              ],
              { 1: 160, 2: 120, 3: 115 }
            ),
          evalSpec: {
            targetCells: [
              { cellKey: 'B8', expectedValue: 5, requireFormula: true, requiredFunctionAnyOf: ['COUNTA'] },
              { cellKey: 'D8', expectedValue: 415000, requireFormula: true, requiredFunctionAnyOf: ['SUM'] },
            ],
            artifactCheck: { requireFreezeRow: true },
          },
        },
      },
    ],
  },
  {
    levelNumber: 2,
    id: 'lvl_2',
    title: 'Level 2 — Essential Excel Formulas',
    goal: 'Master relative vs $ absolute references, arithmetic, basic aggregations, logical IF/AND/OR/IFERROR, and SUMIF/COUNTIF.',
    domain: 'Essential Formulas',
    topics: [
      'Relative vs Absolute ($) & Mixed References',
      'SUM, AVERAGE, MIN, MAX, COUNT, COUNTA, ROUND, ABS',
      'IF, AND, OR, NOT, IFERROR',
      'SUMIF, SUMIFS, COUNTIF, COUNTIFS',
    ],
    lessons: [
      {
        id: 'l2_abs_refs',
        levelNumber: 2,
        title: '2.1 Relative vs Absolute ($) References & Commissions',
        domain: 'Essential Formulas',
        estimatedMinutes: 14,
        summary:
          'When you drag or copy a formula down a column, relative references (like B2) shift automatically to B3, B4. Adding a dollar sign locks a column or row (e.g. $F$2) so every row divides or multiplies by the exact same rate cell.',
        keyTakeaways: [
          'Relative (B2): shifts row and column when copied.',
          'Absolute ($F$2): locks both column F and row 2 everywhere.',
          'Mixed ($F2 or F$2): locks only column or only row—essential for pricing matrices.',
        ],
        pitfalls: [
          'Forgetting $ on a single tax/commission rate cell causes row 2 to work and rows 3+ to multiply by empty cells (=0).',
        ],
        checkQuestion: {
          prompt: 'If cell F2 holds a fixed 8% commission rate, how should you reference it in C2 before filling down to C10?',
          options: ['F2', '$F$2', 'F:2', '#F#2'],
          correctIndex: 1,
          explanation: '$F$2 locks both column F and row 2 so filling down preserves the reference to F2.',
        },
        task: {
          id: 't_l2_comm',
          title: 'Calculate Sales Commissions with $ Locking',
          prompt:
            'Cell F2 contains the Commission Rate (0.08). In C2:C5, write a formula multiplying each rep\'s Sales (B2:B5) by $F$2 using an absolute reference, and round to 2 decimals or compute exact product. Then sum total commissions in C6.',
          targetCells: ['C2', 'C3', 'C4', 'C5', 'C6'],
          hints: [
            'In C2, multiply B2 by $F$2 (make sure the $ signs lock F2).',
            'Use the Fill Handle (bottom-right square of C2) or Ctrl+C / Ctrl+V down to C5.',
            'In C6, calculate =SUM(C2:C5).',
          ],
          solutionNote: 'C2 = =B2*$F$2 (filled down to C5) | C6 = =SUM(C2:C5)',
          createWorkbook: () =>
            makeTaskWorkbook(
              'l2_comm',
              'Sales Commission Calculator',
              'Commissions',
              [
                ['SalesRep', 'SalesAmount', 'Commission', '', 'Setting', 'Rate'],
                ['Alicia', 18500, null, '', 'Commission Rate', 0.08],
                ['Ben', 24000, null, '', '', null],
                ['Chloe', 15200, null, '', '', null],
                ['Devon', 31000, null, '', '', null],
                ['Total Commissions', null, null, '', '', null],
              ],
              { 0: 145, 1: 120, 2: 120, 4: 135 }
            ),
          evalSpec: {
            targetCells: [
              { cellKey: 'C2', expectedValue: 1480, requireFormula: true, requireAbsoluteRef: true },
              { cellKey: 'C3', expectedValue: 1920, requireFormula: true, requireAbsoluteRef: true },
              { cellKey: 'C4', expectedValue: 1216, requireFormula: true, requireAbsoluteRef: true },
              { cellKey: 'C5', expectedValue: 2480, requireFormula: true, requireAbsoluteRef: true },
              { cellKey: 'C6', expectedValue: 7096, requireFormula: true, requiredFunctionAnyOf: ['SUM'] },
            ],
          },
        },
      },
      {
        id: 'l2_logic_sumifs',
        levelNumber: 2,
        title: '2.2 Conditional Logic (IF, IFERROR) & SUMIFS / COUNTIFS',
        domain: 'Essential Formulas',
        estimatedMinutes: 15,
        summary:
          'Business analysts rarely just sum an entire column—they slice revenue by region, status, and threshold using SUMIFS, COUNTIFS, IF, and guard against division errors with IFERROR.',
        keyTakeaways: [
          'SUMIFS(sum_range, criteria_range1, criteria1, ...) puts the sum_range FIRST.',
          'Wrap ratios like Revenue/Orders in IFERROR(..., 0) to prevent #DIV/0! errors.',
          'IF(test, value_if_true, value_if_false) categorizes rows dynamically.',
        ],
        pitfalls: [
          'Reversing SUMIF vs SUMIFS argument order: SUMIF puts sum_range last, while SUMIFS puts sum_range first.',
        ],
        checkQuestion: {
          prompt: 'Which formula safely avoids #DIV/0! when calculating margin (D2/C2) if C2 might be zero?',
          options: ['=IF(D2/C2)', '=IFERROR(D2/C2, 0)', '=ROUND(D2/C2, 0)', '=ABS(D2/C2)'],
          correctIndex: 1,
          explanation: 'IFERROR catches #DIV/0! (and other errors) and returns the clean fallback value 0.',
        },
        task: {
          id: 't_l2_sumifs',
          title: 'Regional Revenue Summary with SUMIFS & IF',
          prompt:
            'In F2, calculate total "North" + "Paid" Revenue using SUMIFS. In F3, count how many "Paid" orders exist using COUNTIF. In E2:E5, write an IF formula returning "High" if Amount >= 1000, else "Standard".',
          targetCells: ['E2', 'E3', 'E4', 'E5', 'F2', 'F3'],
          hints: [
            'In E2: =IF(C2>=1000,"High","Standard"), then copy down to E5.',
            'In F2: =SUMIFS(C2:C5, B2:B5, "North", D2:D5, "Paid").',
            'In F3: =COUNTIF(D2:D5, "Paid").',
          ],
          solutionNote: 'E2 = =IF(C2>=1000,"High","Standard") | F2 = =SUMIFS(C2:C5,B2:B5,"North",D2:D5,"Paid") | F3 = =COUNTIF(D2:D5,"Paid")',
          createWorkbook: () =>
            makeTaskWorkbook(
              'l2_sumifs',
              'Regional Paid Revenue',
              'Deals',
              [
                ['DealID', 'Region', 'Amount', 'Status', 'Tier', 'KPI Value'],
                ['D-101', 'North', 1400, 'Paid', null, null],
                ['D-102', 'South', 850, 'Paid', null, null],
                ['D-103', 'North', 2200, 'Pending', null, null],
                ['D-104', 'North', 1100, 'Paid', null, null],
              ],
              { 4: 115, 5: 130 }
            ),
          evalSpec: {
            targetCells: [
              { cellKey: 'E2', expectedValue: 'High', requireFormula: true, requiredFunctionAnyOf: ['IF'] },
              { cellKey: 'E3', expectedValue: 'Standard', requireFormula: true, requiredFunctionAnyOf: ['IF'] },
              { cellKey: 'E4', expectedValue: 'High', requireFormula: true, requiredFunctionAnyOf: ['IF'] },
              { cellKey: 'E5', expectedValue: 'High', requireFormula: true, requiredFunctionAnyOf: ['IF'] },
              { cellKey: 'F2', expectedValue: 2500, requireFormula: true, requiredFunctionAnyOf: ['SUMIFS'] },
              { cellKey: 'F3', expectedValue: 3, requireFormula: true, requiredFunctionAnyOf: ['COUNTIF', 'COUNTIFS'] },
            ],
          },
        },
      },
    ],
  },
  {
    levelNumber: 3,
    id: 'lvl_3',
    title: 'Level 3 — Data Cleaning & Preparation',
    goal: 'Clean messy strings, parse dates, deduplicate records, validate inputs, and normalize inconsistent text.',
    domain: 'Data Cleaning',
    topics: [
      'TRIM, PROPER, UPPER, LOWER',
      'LEFT, RIGHT, MID, LEN, FIND, SEARCH, SUBSTITUTE',
      'CONCAT, TEXTJOIN, TEXT',
      'DATE, YEAR, MONTH, DAY, DATEDIF, EOMONTH, NETWORKDAYS',
      'Remove Duplicates, Text to Columns, Flash Fill & Data Validation',
    ],
    lessons: [
      {
        id: 'l3_text_clean',
        levelNumber: 3,
        title: '3.1 Cleaning Names & Emails with TRIM, PROPER & LOWER',
        domain: 'Data Cleaning',
        estimatedMinutes: 14,
        summary:
          'Real CRM exports contain extra spaces, mixed casing, and inconsistent delimiters. Excel text functions let you standardize names, normalize emails, and build clean composite labels.',
        keyTakeaways: [
          'TRIM removes leading, trailing, and repeated internal spaces.',
          'PROPER capitalizes the first letter of each word; LOWER forces lowercase for email joins.',
          'SUBSTITUTE(text, old, new) replaces unwanted characters cleanly.',
        ],
        pitfalls: [
          'Lookup formulas fail with #N/A if one sheet has trailing spaces ("North ") and the other does not ("North").',
        ],
        checkQuestion: {
          prompt: 'Which nested formula turns "  alice   SMITH " into "Alice Smith"?',
          options: [
            '=UPPER(TRIM(A2))',
            '=PROPER(TRIM(A2))',
            '=SUBSTITUTE(A2, " ", "")',
            '=LEFT(A2, 11)',
          ],
          correctIndex: 1,
          explanation: 'TRIM collapses extra spaces first, and PROPER formats the words in Title Case.',
        },
        task: {
          id: 't_l3_clean',
          title: 'Standardize Messy Customer Names & Emails',
          prompt:
            'In column C (C2:C4), clean DirtyName (A2:A4) using TRIM and PROPER. In column D (D2:D4), normalize RawEmail (B2:B4) using TRIM and LOWER. In E2, extract the 3-letter domain extension or email domain after "@" using MID/FIND or RIGHT.',
          targetCells: ['C2', 'C3', 'C4', 'D2', 'D3', 'D4'],
          hints: [
            'In C2: =PROPER(TRIM(A2)), then copy down to C4.',
            'In D2: =LOWER(TRIM(B2)), then copy down to D4.',
            'Double-check that TRIM wraps the cell reference inside PROPER/LOWER.',
          ],
          solutionNote: 'C2 = =PROPER(TRIM(A2)) | D2 = =LOWER(TRIM(B2))',
          createWorkbook: () =>
            makeTaskWorkbook(
              'l3_clean',
              'Customer Data Cleaning',
              'Cleaning',
              [
                ['DirtyName', 'RawEmail', 'CleanName', 'CleanEmail'],
                ['  alice   johnson ', 'ALICE@GMAIL.COM ', null, null],
                ['BOB   smith', ' Bob.Smith@Yahoo.Com', null, null],
                ['  carol davis  ', 'CAROL.D@OUTLOOK.COM', null, null],
              ],
              { 0: 170, 1: 195, 2: 165, 3: 195 }
            ),
          evalSpec: {
            targetCells: [
              { cellKey: 'C2', expectedValue: 'Alice Johnson', requireFormula: true, requiredFunctionAnyOf: ['PROPER'], caseSensitive: true },
              { cellKey: 'C3', expectedValue: 'Bob Smith', requireFormula: true, requiredFunctionAnyOf: ['PROPER'], caseSensitive: true },
              { cellKey: 'C4', expectedValue: 'Carol Davis', requireFormula: true, requiredFunctionAnyOf: ['PROPER'], caseSensitive: true },
              { cellKey: 'D2', expectedValue: 'alice@gmail.com', requireFormula: true, requiredFunctionAnyOf: ['LOWER'], caseSensitive: true },
              { cellKey: 'D3', expectedValue: 'bob.smith@yahoo.com', requireFormula: true, requiredFunctionAnyOf: ['LOWER'], caseSensitive: true },
              { cellKey: 'D4', expectedValue: 'carol.d@outlook.com', requireFormula: true, requiredFunctionAnyOf: ['LOWER'], caseSensitive: true },
            ],
          },
        },
      },
      {
        id: 'l3_dates',
        levelNumber: 3,
        title: '3.2 Date Calculations: EOMONTH, DATEDIF & NETWORKDAYS',
        domain: 'Data Cleaning',
        estimatedMinutes: 12,
        summary:
          'Finance and Operations teams rely on date math to compute billing month-ends (EOMONTH), tenure/age (DATEDIF), and business working days excluding weekends (NETWORKDAYS).',
        keyTakeaways: [
          'EOMONTH(start_date, 0) returns the last day of that date\'s month.',
          'NETWORKDAYS(start_date, end_date) counts Monday–Friday business days.',
          'YEAR(), MONTH(), and DAY() extract numeric calendar components.',
        ],
        pitfalls: [
          'Subtracting two dates directly counts calendar days including weekends—use NETWORKDAYS for SLA business days.',
        ],
        checkQuestion: {
          prompt: 'Which function calculates the number of Monday–Friday working days between two dates?',
          options: ['DATEDIF', 'EOMONTH', 'NETWORKDAYS', 'TODAY'],
          correctIndex: 2,
          explanation: 'NETWORKDAYS(start, end) counts business workdays excluding Saturdays and Sundays.',
        },
        task: {
          id: 't_l3_dates',
          title: 'Project SLA & Workdays Calculation',
          prompt:
            'In C2:C3, calculate the number of working days between StartDate (A2:A3) and EndDate (B2:B3) using NETWORKDAYS. In D2:D3, extract the start Year using YEAR(A2).',
          targetCells: ['C2', 'C3', 'D2', 'D3'],
          hints: [
            'In C2: =NETWORKDAYS(A2, B2)',
            'In D2: =YEAR(A2)',
            'Copy both formulas down to row 3.',
          ],
          solutionNote: 'C2 = =NETWORKDAYS(A2,B2) -> 5 | D2 = =YEAR(A2) -> 2026',
          createWorkbook: () =>
            makeTaskWorkbook(
              'l3_dates',
              'SLA Date Math',
              'Projects',
              [
                ['StartDate', 'EndDate', 'WorkDays', 'StartYear'],
                ['2026-01-05', '2026-01-09', null, null],
                ['2026-02-02', '2026-02-13', null, null],
              ],
              { 0: 120, 1: 120, 2: 105, 3: 105 }
            ),
          evalSpec: {
            targetCells: [
              { cellKey: 'C2', expectedValue: 5, requireFormula: true, requiredFunctionAnyOf: ['NETWORKDAYS'] },
              { cellKey: 'C3', expectedValue: 10, requireFormula: true, requiredFunctionAnyOf: ['NETWORKDAYS'] },
              { cellKey: 'D2', expectedValue: 2026, requireFormula: true, requiredFunctionAnyOf: ['YEAR'] },
              { cellKey: 'D3', expectedValue: 2026, requireFormula: true, requiredFunctionAnyOf: ['YEAR'] },
            ],
          },
        },
      },
    ],
  },
  {
    levelNumber: 4,
    id: 'lvl_4',
    title: 'Level 4 — Lookup & Advanced Formulas',
    goal: 'Master VLOOKUP, XLOOKUP, INDEX+MATCH, XMATCH, IFS, AVERAGEIFS, and dynamic array formulas (FILTER, SORT, UNIQUE, SEQUENCE).',
    domain: 'Lookup Functions',
    topics: [
      'VLOOKUP & HLOOKUP (and column index pitfalls)',
      'XLOOKUP (exact match, left lookup, custom fallback)',
      'INDEX + MATCH & XMATCH',
      'Dynamic Arrays: FILTER, SORT, UNIQUE, SEQUENCE',
      'IFS & AVERAGEIFS',
    ],
    lessons: [
      {
        id: 'l4_xlookup',
        levelNumber: 4,
        title: '4.1 XLOOKUP, VLOOKUP & INDEX/MATCH Across Sheets',
        domain: 'Lookup Functions',
        estimatedMinutes: 16,
        summary:
          'Lookup functions connect separate tables—like pulling Product Price or Category from a Products sheet into an Orders sheet without copy-pasting.',
        keyTakeaways: [
          'XLOOKUP(lookup_val, lookup_array, return_array, [if_not_found]) defaults to exact match and works left or right.',
          'VLOOKUP(val, table, col_num, FALSE) requires the lookup key in column 1 and FALSE for exact match.',
          'INDEX(return_col, MATCH(val, lookup_col, 0)) is the classic flexible alternative.',
        ],
        pitfalls: [
          'Leaving out FALSE (or 0) in VLOOKUP performs an approximate match and returns wrong values on unsorted keys.',
          'Forgetting $ locks on lookup ranges causes the lookup table to shift down when copied.',
        ],
        checkQuestion: {
          prompt: 'Why is XLOOKUP generally preferred over VLOOKUP in modern Excel?',
          options: [
            'XLOOKUP only works on sorted columns',
            'XLOOKUP defaults to exact match, can look left, and does not break if columns are inserted',
            'XLOOKUP converts numbers to text automatically',
            'VLOOKUP cannot work across sheets',
          ],
          correctIndex: 1,
          explanation: 'XLOOKUP defaults to exact match, selects independent lookup/return arrays, and handles missing values cleanly.',
        },
        task: {
          id: 't_l4_lookup',
          title: 'Enrich Orders from the Products Sheet',
          prompt:
            'Use XLOOKUP (or VLOOKUP / INDEX+MATCH) in Orders!C2:C4 to pull UnitPrice from the Products sheet matching ProductID (B2:B4). Then compute LineTotal (=D2*C2) in E2:E4.',
          targetCells: ['C2', 'C3', 'C4', 'E2', 'E3', 'E4'],
          hints: [
            'Switch to the Products tab briefly to inspect its columns: A is ProductID, C is UnitPrice.',
            'In Orders!C2: =XLOOKUP(B2, Products!$A$2:$A$5, Products!$C$2:$C$5, 0)',
            'In Orders!E2: =C2*D2, then copy both formulas down to row 4.',
          ],
          solutionNote: 'C2 = =XLOOKUP(B2,Products!$A$2:$A$5,Products!$C$2:$C$5,0) | E2 = =C2*D2',
          createWorkbook: () =>
            makeTaskWorkbook(
              'l4_lookup',
              'Cross-Sheet Lookup',
              'Orders',
              [
                ['OrderID', 'ProductID', 'UnitPrice', 'Qty', 'LineTotal'],
                ['O-1', 'P-102', null, 3, null],
                ['O-2', 'P-104', null, 2, null],
                ['O-3', 'P-101', null, 5, null],
              ],
              { 2: 110, 4: 115 },
              [
                {
                  name: 'Products',
                  rows: [
                    ['ProductID', 'ProductName', 'UnitPrice'],
                    ['P-101', 'Wireless Mouse', 40],
                    ['P-102', '4K Monitor', 320],
                    ['P-103', 'USB-C Hub', 55],
                    ['P-104', 'Mechanical Keyboard', 95],
                  ],
                  colWidths: { 1: 165 },
                },
              ]
            ),
          evalSpec: {
            targetCells: [
              { sheetName: 'Orders', cellKey: 'C2', expectedValue: 320, requireFormula: true, requiredFunctionAnyOf: ['XLOOKUP', 'VLOOKUP', 'INDEX'] },
              { sheetName: 'Orders', cellKey: 'C3', expectedValue: 95, requireFormula: true, requiredFunctionAnyOf: ['XLOOKUP', 'VLOOKUP', 'INDEX'] },
              { sheetName: 'Orders', cellKey: 'C4', expectedValue: 40, requireFormula: true, requiredFunctionAnyOf: ['XLOOKUP', 'VLOOKUP', 'INDEX'] },
              { sheetName: 'Orders', cellKey: 'E2', expectedValue: 960, requireFormula: true },
              { sheetName: 'Orders', cellKey: 'E3', expectedValue: 190, requireFormula: true },
              { sheetName: 'Orders', cellKey: 'E4', expectedValue: 200, requireFormula: true },
            ],
          },
        },
      },
      {
        id: 'l4_dynamic_arrays',
        levelNumber: 4,
        title: '4.2 Dynamic Arrays: UNIQUE, SORT & FILTER',
        domain: 'Lookup Functions',
        estimatedMinutes: 14,
        summary:
          'Modern Excel formulas return entire arrays that spill automatically into neighboring cells. Combine SORT and UNIQUE to generate dynamic category lists, or FILTER to extract live subsets.',
        keyTakeaways: [
          'UNIQUE(range) extracts distinct values without manual Remove Duplicates.',
          'SORT(UNIQUE(range)) keeps dropdown or summary lists alphabetized automatically.',
          'FILTER(array, condition_range=value) spills matching rows dynamically.',
        ],
        pitfalls: [
          'Placing text or numbers in cells below a dynamic array formula blocks the spill and causes #SPILL!.',
        ],
        checkQuestion: {
          prompt: 'What causes an Excel #SPILL! error when using FILTER or UNIQUE?',
          options: [
            'The range has duplicate values',
            'One or more cells in the output spill area are not empty',
            'You forgot an equals sign',
            'The sheet is frozen',
          ],
          correctIndex: 1,
          explanation: 'Dynamic arrays need clear empty cells below/right to write their output values.',
        },
        task: {
          id: 't_l4_dyn',
          title: 'Build a Dynamic Sorted Region List',
          prompt:
            'In cell D2, write =SORT(UNIQUE(B2:B6)) so the distinct Regions spill down D2:D4 alphabetically. In E2:E4, compute SUMIF of Sales (C2:C6) for each spilled region in D2:D4.',
          targetCells: ['D2', 'D3', 'D4', 'E2', 'E3', 'E4'],
          hints: [
            'Click D2 and enter =SORT(UNIQUE(B2:B6)). It will spill East, North, West into D2:D4.',
            'In E2: =SUMIF($B$2:$B$6, D2, $C$2:$C$6), then copy down to E4.',
            'Notice how $B$2:$B$6 and $C$2:$C$6 are locked while D2 shifts down.',
          ],
          solutionNote: 'D2 = =SORT(UNIQUE(B2:B6)) | E2 = =SUMIF($B$2:$B$6,D2,$C$2:$C$6)',
          createWorkbook: () =>
            makeTaskWorkbook(
              'l4_dyn',
              'Dynamic Array Region Summary',
              'Sales',
              [
                ['Order', 'Region', 'Revenue', 'UniqueRegions', 'TotalRevenue'],
                ['A1', 'West', 500, null, null],
                ['A2', 'East', 700, null, null],
                ['A3', 'West', 300, null, null],
                ['A4', 'North', 900, null, null],
                ['A5', 'East', 400, null, null],
              ],
              { 3: 135, 4: 130 }
            ),
          evalSpec: {
            targetCells: [
              { cellKey: 'D2', expectedValue: 'East', requireFormula: true, requiredFunctionAnyOf: ['UNIQUE', 'SORT'] },
              { cellKey: 'D3', expectedValue: 'North', requireFormula: false },
              { cellKey: 'D4', expectedValue: 'West', requireFormula: false },
              { cellKey: 'E2', expectedValue: 1100, requireFormula: true, requiredFunctionAnyOf: ['SUMIF', 'SUMIFS'] },
              { cellKey: 'E3', expectedValue: 900, requireFormula: true, requiredFunctionAnyOf: ['SUMIF', 'SUMIFS'] },
              { cellKey: 'E4', expectedValue: 800, requireFormula: true, requiredFunctionAnyOf: ['SUMIF', 'SUMIFS'] },
            ],
          },
        },
      },
    ],
  },
  {
    levelNumber: 5,
    id: 'lvl_5',
    title: 'Level 5 — PivotTables & PivotCharts',
    goal: 'Summarize thousands of rows instantly with PivotTables, slicers, date grouping, calculated fields, and PivotCharts.',
    domain: 'PivotTables',
    topics: [
      'Rows, Columns, Values & Filters wells',
      'Value Field Settings (SUM, COUNT, AVERAGE, MIN, MAX)',
      'Grouping dates by Month / Quarter / Year',
      'Interactive Slicers, Calculated Fields & PivotCharts',
    ],
    lessons: [
      {
        id: 'l5_pivot',
        levelNumber: 5,
        title: '5.1 Building Multi-Dimensional PivotTables & Slicers',
        domain: 'PivotTables',
        estimatedMinutes: 14,
        summary:
          'PivotTables transform flat transaction tables into executive cross-tab summaries in seconds—letting you drag fields between Rows, Columns, and Values, group dates by month/quarter, and attach visual Slicers.',
        keyTakeaways: [
          'Always ensure your source data has a single header row with no merged headers.',
          'Use Rows + Columns to create a 2D matrix (e.g. Region × Channel).',
          'Add a Calculated Field (e.g. Revenue - Cost) inside the PivotTable without altering raw source columns.',
        ],
        pitfalls: [
          'Forgetting to refresh a PivotTable after updating underlying worksheet cells.',
        ],
        checkQuestion: {
          prompt: 'Which PivotTable feature adds an interactive clickable button panel to filter both the PivotTable and PivotChart?',
          options: ['Conditional Formatting', 'Slicer', 'Goal Seek', 'Freeze Panes'],
          correctIndex: 1,
          explanation: 'Slicers provide visual one-click filtering buttons tied to a PivotTable field.',
        },
        task: {
          id: 't_l5_pivot',
          title: 'Create a Regional Sales PivotTable',
          prompt:
            'Open Insert -> PivotTable on range A1:E7. Set Rows = Region, Columns = Channel, Values = Revenue (SUM), and optionally attach a Slicer on Region. Also calculate Grand Total Revenue in cell G2 using =SUM(E2:E7).',
          targetCells: ['G2'],
          hints: [
            'In cell G2, enter =SUM(E2:E7) to verify total revenue = 6000.',
            'Click Insert tab -> PivotTable, verify source range A1:E7, choose Rows = Region and Values = Revenue.',
            'Click Create PivotTable and toggle the PivotChart button in the bottom tray to inspect the chart.',
          ],
          solutionNote: 'G2 = =SUM(E2:E7) -> 6000 + 1 PivotTable built on A1:E7',
          createWorkbook: () =>
            makeTaskWorkbook(
              'l5_piv',
              'PivotTable Sales Lab',
              'Transactions',
              [
                ['Date', 'Region', 'Channel', 'Units', 'Revenue', '', 'GrandTotal'],
                ['2026-01-10', 'North', 'Online', 5, 1200, '', null],
                ['2026-01-18', 'West', 'Direct', 3, 900, '', null],
                ['2026-02-04', 'North', 'Direct', 4, 1100, '', null],
                ['2026-02-19', 'South', 'Online', 6, 1500, '', null],
                ['2026-03-02', 'West', 'Online', 2, 600, '', null],
                ['2026-03-14', 'South', 'Direct', 3, 700, '', null],
              ],
              { 0: 110, 6: 120 }
            ),
          evalSpec: {
            targetCells: [
              { cellKey: 'G2', expectedValue: 6000, requireFormula: true, requiredFunctionAnyOf: ['SUM'] },
            ],
            artifactCheck: { minPivots: 1 },
          },
        },
      },
    ],
  },
  {
    levelNumber: 6,
    id: 'lvl_6',
    title: 'Level 6 — Data Visualization & Dashboards',
    goal: 'Select the right chart type, apply conditional formatting, and design crisp KPI dashboards.',
    domain: 'Data Visualization',
    topics: [
      'Column, Bar, Line, Pie/Doughnut, Scatter, Combo, Waterfall & Histogram charts',
      'Conditional Formatting (Thresholds, Top 25%, Duplicates)',
      'Executive KPI summary cards & dashboard layout',
    ],
    lessons: [
      {
        id: 'l6_charts',
        levelNumber: 6,
        title: '6.1 Choosing Charts & Conditional Formatting KPIs',
        domain: 'Data Visualization',
        estimatedMinutes: 14,
        summary:
          'Great analyst dashboards match chart types to the question: Line charts for trends over time, Column/Bar charts for category comparisons, Combo charts for two scales (Spend vs Revenue), and Waterfall charts for sequential profit bridges.',
        keyTakeaways: [
          'Use Line charts for time series (Jan -> Jun) and Horizontal Bar charts for long category labels.',
          'Never use a Pie chart with more than 5–6 slices; use a sorted Bar chart instead.',
          'Pair KPI summary cells with Conditional Formatting so outliers jump off the page.',
        ],
        pitfalls: [
          'Plotting cumulative totals and monthly values on the same bar scale without a Combo chart.',
        ],
        checkQuestion: {
          prompt: 'Which chart best shows how positive revenue and negative cost steps bridge from Opening Profit to Net Profit?',
          options: ['Pie Chart', 'Scatter Plot', 'Waterfall Chart', 'Doughnut Chart'],
          correctIndex: 2,
          explanation: 'A Waterfall chart visualizes cumulative positive and negative contributions across sequential steps.',
        },
        task: {
          id: 't_l6_dash',
          title: 'Build a Monthly Revenue Chart & Variance KPI',
          prompt:
            'In D2:D5, calculate Target Variance (=B2-C2) for each month. Apply a Conditional Formatting rule on D2:D5 (e.g. Greater Than 0 -> Green), and insert at least 1 Chart (Insert -> Insert Chart) visualizing Months (A2:A5) vs Revenue (B2:B5).',
          targetCells: ['D2', 'D3', 'D4', 'D5'],
          hints: [
            'In D2: =B2-C2, then copy down to D5.',
            'Select D2:D5 -> Home tab -> Conditional Format -> Greater Than 0 -> Green.',
            'Click Insert tab -> Insert Chart, Labels = A2:A5, Values = B2:B5.',
          ],
          solutionNote: 'D2:D5 = =B2-C2 | Conditional Format rule on D2:D5 | 1 inserted chart',
          createWorkbook: () =>
            makeTaskWorkbook(
              'l6_dash',
              'Monthly KPI Dashboard',
              'KPIs',
              [
                ['Month', 'ActualRev', 'TargetRev', 'Variance'],
                ['2026-01', 42000, 40000, null],
                ['2026-02', 38500, 41000, null],
                ['2026-03', 49000, 44000, null],
                ['2026-04', 53500, 48000, null],
              ],
              { 0: 110, 1: 110, 2: 110, 3: 110 }
            ),
          evalSpec: {
            targetCells: [
              { cellKey: 'D2', expectedValue: 2000, requireFormula: true },
              { cellKey: 'D3', expectedValue: -2500, requireFormula: true },
              { cellKey: 'D4', expectedValue: 5000, requireFormula: true },
              { cellKey: 'D5', expectedValue: 5500, requireFormula: true },
            ],
            artifactCheck: { minCharts: 1, minConditionalFormats: 1 },
          },
        },
      },
    ],
  },
  {
    levelNumber: 7,
    id: 'lvl_7',
    title: 'Level 7 — Power Query (ETL & Automation)',
    goal: 'Build repeatable data cleaning pipelines: split/merge columns, handle nulls, group, unpivot, append, and inspect M code.',
    domain: 'Power Query',
    topics: [
      'Power Query workflow & Applied Steps',
      'Change data types, remove rows/duplicates, handle nulls',
      'Split/Merge columns, Conditional & Custom Columns',
      'Group By, Merge Queries, Append Queries, Pivot & Unpivot, M code',
    ],
    lessons: [
      {
        id: 'l7_pq',
        levelNumber: 7,
        title: '7.1 Interactive Power Query ETL & M Code Pipelines',
        domain: 'Power Query',
        estimatedMinutes: 18,
        summary:
          'Power Query replaces repetitive manual copy-paste cleanup with a recorded pipeline of Applied Steps. Every time next month\'s raw file arrives, a single Refresh executes every step—trimming, unpivoting, merging, and loading clean tables into Excel.',
        keyTakeaways: [
          'Every click in Power Query records a deterministic M language step inside `let ... in`.',
          'Unpivot turns wide month columns (Jan, Feb, Mar) into tidy long rows suitable for PivotTables.',
          'Merge Queries acts like a repeatable multi-column XLOOKUP across tables; Append stacks monthly files vertically.',
        ],
        pitfalls: [
          'Changing types or renaming columns too early if downstream files alter column order.',
          'Note: Browser Power Query Lab simulates core ETL transformations and generates real M code, while desktop-only connectors (SQL Server, SharePoint OAuth) require desktop Excel.',
        ],
        checkQuestion: {
          prompt: 'Which Power Query operation stacks Jan_Sales, Feb_Sales, and Mar_Sales vertically into one unified table?',
          options: ['Merge Queries', 'Unpivot Columns', 'Append Queries', 'Transpose'],
          correctIndex: 2,
          explanation: 'Append Queries unions tables with matching columns vertically (row-wise).',
        },
        labRedirect: {
          nav: 'power-query',
          label: 'Open Power Query Lab & Complete Guided ETL Pipelines',
        },
      },
    ],
  },
  {
    levelNumber: 8,
    id: 'lvl_8',
    title: 'Level 8 — Advanced Excel & VBA Automation',
    goal: 'Use What-If Goal Seek, record macros, and write VBA automation loops, conditionals, and range scripts.',
    domain: 'VBA Automation',
    topics: [
      'What-If Analysis: Goal Seek & Break-even modeling',
      'Macro Recorder concepts & VBA Editor',
      'Variables (Dim), Loops (For/Next, Do While), Conditionals (If/Else)',
      'Range, Cells, Worksheets & practical report formatting macros',
    ],
    lessons: [
      {
        id: 'l8_goalseek',
        levelNumber: 8,
        title: '8.1 Break-Even Modeling & What-If Goal Seek',
        domain: 'VBA Automation',
        estimatedMinutes: 14,
        summary:
          'Before writing code, Excel analysts use What-If Goal Seek to back-solve an input (like required units sold or price) that hits a specific profit target.',
        keyTakeaways: [
          'Goal Seek requires the Target Cell to hold a live formula referencing the Changing Input cell.',
          'Great for break-even analysis, loan targets, and pricing sensitivity.',
        ],
        pitfalls: [
          'Pointing Goal Seek at a static hardcoded number instead of a formula cell.',
        ],
        checkQuestion: {
          prompt: 'Which cell must contain a formula when running Goal Seek?',
          options: ['The Changing Cell', 'The Set (Target) Cell', 'Neither cell', 'Only header cells'],
          correctIndex: 1,
          explanation: 'Goal Seek varies the Changing input cell until the Set target formula evaluates to your desired value.',
        },
        task: {
          id: 't_l8_goalseek',
          title: 'Solve Break-Even Units with Goal Seek',
          prompt:
            'Cell B5 calculates Net Profit using =(B2-B3)*B4-B1 (UnitPrice minus UnitCost times UnitsSold minus FixedCosts). Use Data -> Goal Seek to set B5 to 0 (break-even) by changing UnitsSold in B4 (or enter the exact solved break-even unit count in B4).',
          targetCells: ['B4', 'B5'],
          hints: [
            'Break-even occurs when Contribution Margin per unit ($50 - $20 = $30) covers $6,000 Fixed Costs.',
            'Click Data -> Goal Seek: Set cell = B5, To value = 0, By changing cell = B4 -> Solve & Apply.',
            'Verify B4 becomes 200 and B5 evaluates to 0.',
          ],
          solutionNote: 'B4 = 200 | B5 = =(B2-B3)*B4-B1 -> 0',
          createWorkbook: () =>
            makeTaskWorkbook(
              'l8_gs',
              'Break-Even Goal Seek Model',
              'BreakEven',
              [
                ['Assumption', 'Value'],
                ['FixedCosts', 6000],
                ['UnitPrice', 50],
                ['UnitCost', 20],
                ['UnitsSold', 120],
                ['NetProfit', '=(B3-B4)*B5-B2'],
              ],
              { 0: 150, 1: 120 }
            ),
          evalSpec: {
            targetCells: [
              { cellKey: 'B5', expectedValue: 200, requireFormula: false, tolerance: 0.5 },
              { cellKey: 'B6', expectedValue: 0, requireFormula: true, tolerance: 0.5 },
            ],
          },
        },
      },
      {
        id: 'l8_vba_lab',
        levelNumber: 8,
        title: '8.2 Macro Recorder & VBA Automation Lab',
        domain: 'VBA Automation',
        estimatedMinutes: 18,
        summary:
          'When repetitive workbook formatting, multi-sheet loops, or custom validation checks go beyond formulas, VBA macros automate tasks across dozens of rows and sheets with one click.',
        keyTakeaways: [
          'Record a macro first to learn object syntax (Range, Cells, Font.Bold, Interior.Color), then refine loops in VBA.',
          'Always declare variables clearly (Dim i As Integer) and avoid fragile ActiveCell dependencies.',
        ],
        pitfalls: [
          'Browser security sandboxes cannot run desktop ActiveX/COM controls—use VBA Lab for safe VBA script simulation, and run full .xlsm macros in desktop Excel.',
        ],
        checkQuestion: {
          prompt: 'Which VBA loop iterates deterministically from row 2 to row 20?',
          options: [
            'For r = 2 To 20 ... Next r',
            'If r = 2 Then 20',
            'Select r From 2 To 20',
            'Sub r(2, 20)',
          ],
          correctIndex: 0,
          explanation: 'For r = 2 To 20 ... Next r is the standard counter loop in VBA.',
        },
        labRedirect: {
          nav: 'vba-lab',
          label: 'Open VBA Lab & Run Sandboxed Macros',
        },
      },
    ],
  },
  {
    levelNumber: 9,
    id: 'lvl_9',
    title: 'Level 9 — Data Analysis with Excel',
    goal: 'Perform professional Data Analyst reporting: growth rates, KPI scorecards, funnel conversion, and executive insight modeling.',
    domain: 'Data Analysis',
    topics: [
      'MoM / YoY Growth % & Variance Analysis',
      'Conversion Funnels & Unit Economics (CAC, LTV, ROAS)',
      'Multi-criteria Cohort / Segment KPI tables',
      'Executive Decision Summaries',
    ],
    lessons: [
      {
        id: 'l9_kpi',
        levelNumber: 9,
        title: '9.1 Analyst KPIs: MoM Growth %, ROAS & Funnel Conversion',
        domain: 'Data Analysis',
        estimatedMinutes: 16,
        summary:
          'Professional Excel analysts connect raw metrics into business ratios: Month-over-Month Growth = (Current - Prior)/Prior, ROAS = Revenue/AdSpend, and Funnel Conversion = Conversions/Clicks—protected with IFERROR.',
        keyTakeaways: [
          'Always wrap denominator ratios in IFERROR(..., 0) for clean executive tables.',
          'Use ABS() or explicit Variance % to highlight budget over/under-performance clearly.',
        ],
        pitfalls: [
          'Dividing by Current instead of Prior month when computing growth %.',
        ],
        checkQuestion: {
          prompt: 'If January Revenue is $40,000 (B2) and February Revenue is $46,000 (B3), what is MoM Growth %?',
          options: ['=(B3-B2)/B3', '=(B3-B2)/B2', '=B3/B2', '=(B2-B3)/B2'],
          correctIndex: 1,
          explanation: 'Growth % compares the change (New - Old) relative to the baseline period (Old = B2): +15%.',
        },
        task: {
          id: 't_l9_analysis',
          title: 'Marketing ROAS & MoM Revenue Growth Model',
          prompt:
            'In D2:D4, compute ROAS (=C2/B2) wrapped in IFERROR(..., 0). In E3 and E4, compute Month-over-Month Revenue Growth % (=(C3-C2)/C2).',
          targetCells: ['D2', 'D3', 'D4', 'E3', 'E4'],
          hints: [
            'In D2: =IFERROR(C2/B2, 0), then copy down to D4.',
            'In E3 (Feb MoM Growth): =(C3-C2)/C2.',
            'In E4 (Mar MoM Growth): =(C4-C3)/C3.',
          ],
          solutionNote: 'D2 = =IFERROR(C2/B2,0) | E3 = =(C3-C2)/C2 -> 0.25',
          createWorkbook: () =>
            makeTaskWorkbook(
              'l9_kpi',
              'Marketing ROAS & Growth',
              'Performance',
              [
                ['Month', 'AdSpend', 'Revenue', 'ROAS', 'MoM_Growth'],
                ['2026-01', 5000, 20000, null, '—'],
                ['2026-02', 6250, 25000, null, null],
                ['2026-03', 8000, 36000, null, null],
              ],
              { 0: 110, 3: 105, 4: 120 }
            ),
          evalSpec: {
            targetCells: [
              { cellKey: 'D2', expectedValue: 4, requireFormula: true, tolerance: 0.01 },
              { cellKey: 'D3', expectedValue: 4, requireFormula: true, tolerance: 0.01 },
              { cellKey: 'D4', expectedValue: 4.5, requireFormula: true, tolerance: 0.01 },
              { cellKey: 'E3', expectedValue: 0.25, requireFormula: true, tolerance: 0.005 },
              { cellKey: 'E4', expectedValue: 0.44, requireFormula: true, tolerance: 0.005 },
            ],
          },
        },
      },
    ],
  },
  {
    levelNumber: 10,
    id: 'lvl_10',
    title: 'Level 10 — Professional Projects & Job Prep',
    goal: 'Deliver 4 portfolio-ready Excel analyst projects and pass timed technical interview assessments.',
    domain: 'Data Analysis',
    topics: [
      'Project 1: Sales Performance Analysis',
      'Project 2: Marketing Performance Analysis',
      'Project 3: Business Reporting Automation',
      'Project 4: Complete Data Analyst Excel Project',
      'Timed Assessments & Technical Excel Interviews',
    ],
    lessons: [
      {
        id: 'l10_capstone',
        levelNumber: 10,
        title: '10.1 Portfolio Capstone & Data Analyst Interview Readiness',
        domain: 'Data Analysis',
        estimatedMinutes: 25,
        summary:
          'Employers evaluate Excel analysts on three pillars: clean multi-sheet model architecture (Inputs -> Calculations -> Summary), error-proof dynamic formulas (XLOOKUP, SUMIFS, IFERROR), and clear executive storytelling.',
        keyTakeaways: [
          'Never mix raw data tables and presentation dashboards on the same messy grid.',
          'Always reconcile PivotTable Grand Totals against formula KPIs.',
          'Head to Projects & Timed Assessments to complete all 4 portfolio projects.',
        ],
        pitfalls: [
          'Submitting workbooks with hardcoded summary numbers or #N/A errors.',
        ],
        checkQuestion: {
          prompt: 'Which 3-tab structure is considered best practice for a professional Excel deliverable?',
          options: [
            'Sheet1, Sheet2, Sheet3',
            'Raw Data -> Calculations/Staging -> Executive Dashboard',
            'Formulas hidden inside PivotTables only',
            'Merged cells across every column',
          ],
          correctIndex: 1,
          explanation: 'Separating Raw Data, Calculations, and Executive Summary makes workbooks auditable and refreshable.',
        },
        labRedirect: {
          nav: 'projects',
          label: 'Launch Level 10 Capstone Projects & Timed Assessments',
        },
      },
    ],
  },
];

export const ALL_EXCEL_LESSONS: ExcelLesson[] = EXCEL_CURRICULUM.flatMap((m) => m.lessons);
export const ALL_EXCEL_TASKS: ExcelTaskItem[] = ALL_EXCEL_LESSONS.flatMap((l) =>
  l.task ? [l.task] : []
);
