import { makeSheetFromRows } from '../excel/sampleWorkbooks';
import type { ExcelEvaluationSpec } from '../excel/excelEvaluator';
import type { SkillDomain, WorkbookData } from '../excel/types';

export type ChallengeDifficulty =
  | 'Beginner'
  | 'Intermediate'
  | 'Advanced'
  | 'Professional Challenge';

export interface ExcelPracticeChallenge {
  id: string;
  levelNumber: number;
  title: string;
  difficulty: ChallengeDifficulty;
  domain: SkillDomain;
  functionsCovered: string[];
  prompt: string;
  targetCells: string[];
  hints: string[];
  solutionExplanation: string;
  createWorkbook: () => WorkbookData;
  evalSpec: ExcelEvaluationSpec;
}

function wb(
  id: string,
  name: string,
  sheetName: string,
  rows: (string | number | boolean | null)[][],
  colWidths?: Record<number, number>,
  extraSheets?: Array<{ name: string; rows: (string | number | boolean | null)[][]; colWidths?: Record<number, number> }>
): WorkbookData {
  const now = new Date().toISOString();
  const main = makeSheetFromRows(`ch_${id}_1`, sheetName, rows, {
    headerBg: '#065F46',
    colWidths,
  });
  const extras = (extraSheets || []).map((e, i) =>
    makeSheetFromRows(`ch_${id}_ex_${i}`, e.name, e.rows, {
      headerBg: '#1E293B',
      colWidths: e.colWidths,
    })
  );
  return {
    id: `chal_wb_${id}`,
    name,
    description: name,
    isSample: false,
    activeSheetId: main.id,
    sheets: [main, ...extras],
    tables: [],
    charts: [],
    pivots: [],
    createdAt: now,
    updatedAt: now,
  };
}

export const EXCEL_CHALLENGES: ExcelPracticeChallenge[] = [
  // BEGINNER (1 - 8)
  {
    id: 'ch_01_sum_avg',
    levelNumber: 1,
    title: 'Quarterly Store Revenue & Average',
    difficulty: 'Beginner',
    domain: 'Excel Fundamentals',
    functionsCovered: ['SUM', 'AVERAGE'],
    prompt: 'Calculate Total Q1–Q4 Revenue in B6 using SUM, and Average Quarterly Revenue in B7 using AVERAGE.',
    targetCells: ['B6', 'B7'],
    hints: [
      'Click B6 and enter =SUM(B2:B5).',
      'Click B7 and enter =AVERAGE(B2:B5).',
      'Verify B6 = 100000 and B7 = 25000.',
    ],
    solutionExplanation: 'B6 = =SUM(B2:B5) | B7 = =AVERAGE(B2:B5)',
    createWorkbook: () =>
      wb('01', 'Quarterly Revenue', 'Revenue', [
        ['Quarter', 'Revenue'],
        ['Q1', 22000],
        ['Q2', 26000],
        ['Q3', 24000],
        ['Q4', 28000],
        ['Total', null],
        ['Average', null],
      ]),
    evalSpec: {
      targetCells: [
        { cellKey: 'B6', expectedValue: 100000, requiredFunctionAnyOf: ['SUM'] },
        { cellKey: 'B7', expectedValue: 25000, requiredFunctionAnyOf: ['AVERAGE'] },
      ],
    },
  },
  {
    id: 'ch_02_minmax',
    levelNumber: 1,
    title: 'Daily Order Range (MIN, MAX, COUNT)',
    difficulty: 'Beginner',
    domain: 'Excel Fundamentals',
    functionsCovered: ['MIN', 'MAX', 'COUNT'],
    prompt: 'In D2 calculate the Lowest Order (MIN), in D3 the Highest Order (MAX), and in D4 the numeric Order Count (COUNT) over B2:B6.',
    targetCells: ['D2', 'D3', 'D4'],
    hints: [
      'Use =MIN(B2:B6) in D2 and =MAX(B2:B6) in D3.',
      'Use =COUNT(B2:B6) in D4 to count numeric order values.',
      'Make sure you reference B2:B6 cleanly.',
    ],
    solutionExplanation: 'D2 = =MIN(B2:B6) | D3 = =MAX(B2:B6) | D4 = =COUNT(B2:B6)',
    createWorkbook: () =>
      wb('02', 'Order Bounds', 'Orders', [
        ['Day', 'OrderValue', 'Metric', 'Result'],
        ['Mon', 180, 'Min Order', null],
        ['Tue', 420, 'Max Order', null],
        ['Wed', 95, 'Order Count', null],
        ['Thu', 310, '', null],
        ['Fri', 245, '', null],
      ]),
    evalSpec: {
      targetCells: [
        { cellKey: 'D2', expectedValue: 95, requiredFunctionAnyOf: ['MIN'] },
        { cellKey: 'D3', expectedValue: 420, requiredFunctionAnyOf: ['MAX'] },
        { cellKey: 'D4', expectedValue: 5, requiredFunctionAnyOf: ['COUNT'] },
      ],
    },
  },
  {
    id: 'ch_03_round_abs',
    levelNumber: 2,
    title: 'Budget Variance with ABS & ROUND',
    difficulty: 'Beginner',
    domain: 'Essential Formulas',
    functionsCovered: ['ABS', 'ROUND'],
    prompt: 'In D2:D3 compute rounded Forecast Accuracy % = ROUND(B2/C2, 2). In E2:E3 compute unsigned Dollar Variance = ABS(B2-C2).',
    targetCells: ['D2', 'D3', 'E2', 'E3'],
    hints: [
      'In D2: =ROUND(B2/C2, 2).',
      'In E2: =ABS(B2-C2) so negative variances appear positive.',
      'Copy both down to row 3.',
    ],
    solutionExplanation: 'D2 = =ROUND(B2/C2,2) | E2 = =ABS(B2-C2)',
    createWorkbook: () =>
      wb('03', 'Budget Variance', 'Budget', [
        ['Team', 'Actual', 'Forecast', 'Ratio', 'AbsVariance'],
        ['Sales', 9640, 10000, null, null],
        ['Ops', 5380, 5000, null, null],
      ]),
    evalSpec: {
      targetCells: [
        { cellKey: 'D2', expectedValue: 0.96, requiredFunctionAnyOf: ['ROUND'], tolerance: 0.005 },
        { cellKey: 'D3', expectedValue: 1.08, requiredFunctionAnyOf: ['ROUND'], tolerance: 0.005 },
        { cellKey: 'E2', expectedValue: 360, requiredFunctionAnyOf: ['ABS'] },
        { cellKey: 'E3', expectedValue: 380, requiredFunctionAnyOf: ['ABS'] },
      ],
    },
  },
  {
    id: 'ch_04_abs_tax',
    levelNumber: 2,
    title: 'Invoice Tax with $ Absolute Cell Locking',
    difficulty: 'Beginner',
    domain: 'Essential Formulas',
    functionsCovered: ['Absolute Reference ($)'],
    prompt: 'Cell F2 holds the 10% Tax Rate (0.10). In C2:C4 compute Tax = Subtotal * $F$2. In D2:D4 compute Total = B2+C2.',
    targetCells: ['C2', 'C3', 'C4', 'D2', 'D3', 'D4'],
    hints: [
      'In C2 enter =B2*$F$2 (must use $ to lock F2).',
      'In D2 enter =B2+C2.',
      'Fill both formulas down to row 4.',
    ],
    solutionExplanation: 'C2 = =B2*$F$2 | D2 = =B2+C2',
    createWorkbook: () =>
      wb('04', 'Invoice Tax', 'Invoices', [
        ['Invoice', 'Subtotal', 'Tax', 'Total', '', 'TaxRate'],
        ['INV-1', 500, null, null, '', 0.1],
        ['INV-2', 1200, null, null, '', null],
        ['INV-3', 850, null, null, '', null],
      ]),
    evalSpec: {
      targetCells: [
        { cellKey: 'C2', expectedValue: 50, requireAbsoluteRef: true },
        { cellKey: 'C3', expectedValue: 120, requireAbsoluteRef: true },
        { cellKey: 'C4', expectedValue: 85, requireAbsoluteRef: true },
        { cellKey: 'D2', expectedValue: 550 },
        { cellKey: 'D3', expectedValue: 1320 },
        { cellKey: 'D4', expectedValue: 935 },
      ],
    },
  },
  {
    id: 'ch_05_if_bonus',
    levelNumber: 2,
    title: 'Quota Bonus Eligibility with IF & AND',
    difficulty: 'Beginner',
    domain: 'Essential Formulas',
    functionsCovered: ['IF', 'AND'],
    prompt: 'Reps qualify for a $1,000 bonus ONLY if Sales (B) >= 50000 AND CSAT (C) >= 4.5. Write an =IF(AND(...), 1000, 0) formula in D2:D4.',
    targetCells: ['D2', 'D3', 'D4'],
    hints: [
      'Combine conditions with AND(B2>=50000, C2>=4.5).',
      'Wrap inside IF(..., 1000, 0).',
      'Copy down to D4.',
    ],
    solutionExplanation: 'D2 = =IF(AND(B2>=50000,C2>=4.5),1000,0)',
    createWorkbook: () =>
      wb('05', 'Bonus Eligibility', 'Reps', [
        ['Rep', 'Sales', 'CSAT', 'Bonus'],
        ['Avery', 55000, 4.7, null],
        ['Blake', 62000, 4.1, null],
        ['Casey', 48000, 4.9, null],
      ]),
    evalSpec: {
      targetCells: [
        { cellKey: 'D2', expectedValue: 1000, requiredFunctionAnyOf: ['IF'] },
        { cellKey: 'D3', expectedValue: 0, requiredFunctionAnyOf: ['IF'] },
        { cellKey: 'D4', expectedValue: 0, requiredFunctionAnyOf: ['IF'] },
      ],
    },
  },
  {
    id: 'ch_06_or_not_iferror',
    levelNumber: 2,
    title: 'Escalation Flag (OR) & Safe Margin (IFERROR)',
    difficulty: 'Beginner',
    domain: 'Essential Formulas',
    functionsCovered: ['OR', 'NOT', 'IFERROR'],
    prompt: 'In D2:D4 return "Alert" if Priority (B) = "High" OR AgeDays (C) > 7, else "Normal". In F2:F4 compute Revenue/Units (E/G) safely using IFERROR(..., 0).',
    targetCells: ['D2', 'D3', 'D4', 'F2', 'F3', 'F4'],
    hints: [
      'In D2: =IF(OR(B2="High", C2>7), "Alert", "Normal").',
      'In F2: =IFERROR(E2/G2, 0).',
      'Notice row 3 has Units = 0—IFERROR turns #DIV/0! into 0.',
    ],
    solutionExplanation: 'D2 = =IF(OR(B2="High",C2>7),"Alert","Normal") | F2 = =IFERROR(E2/G2,0)',
    createWorkbook: () =>
      wb('06', 'Support SLA & Margin', 'Tickets', [
        ['Ticket', 'Priority', 'AgeDays', 'Flag', 'Revenue', 'AvgRevPerUnit', 'Units'],
        ['T-1', 'Low', 10, null, 400, null, 4],
        ['T-2', 'Low', 2, null, 300, null, 0],
        ['T-3', 'High', 1, null, 600, null, 3],
      ]),
    evalSpec: {
      targetCells: [
        { cellKey: 'D2', expectedValue: 'Alert', requiredFunctionAnyOf: ['OR'] },
        { cellKey: 'D3', expectedValue: 'Normal', requiredFunctionAnyOf: ['OR'] },
        { cellKey: 'D4', expectedValue: 'Alert', requiredFunctionAnyOf: ['OR'] },
        { cellKey: 'F2', expectedValue: 100, requiredFunctionAnyOf: ['IFERROR'] },
        { cellKey: 'F3', expectedValue: 0, requiredFunctionAnyOf: ['IFERROR'] },
        { cellKey: 'F4', expectedValue: 200, requiredFunctionAnyOf: ['IFERROR'] },
      ],
    },
  },
  {
    id: 'ch_07_sumif_countif',
    levelNumber: 2,
    title: 'Department Expense Aggregation with SUMIF & COUNTIF',
    difficulty: 'Beginner',
    domain: 'Essential Formulas',
    functionsCovered: ['SUMIF', 'COUNTIF'],
    prompt: 'In F2 calculate total "Marketing" Spend (C2:C6) using SUMIF. In F3 count how many items belong to "Marketing" using COUNTIF.',
    targetCells: ['F2', 'F3'],
    hints: [
      'In F2: =SUMIF(B2:B6, "Marketing", C2:C6).',
      'In F3: =COUNTIF(B2:B6, "Marketing").',
    ],
    solutionExplanation: 'F2 = =SUMIF(B2:B6,"Marketing",C2:C6) | F3 = =COUNTIF(B2:B6,"Marketing")',
    createWorkbook: () =>
      wb('07', 'Department Spend', 'Expenses', [
        ['Item', 'Department', 'Cost', '', 'Metric', 'Value'],
        ['Google Ads', 'Marketing', 1500, '', 'Mkt Spend', null],
        ['Cloud VM', 'Engineering', 900, '', 'Mkt Items', null],
        ['Events', 'Marketing', 2100, '', '', null],
        ['Payroll SaaS', 'HR', 400, '', '', null],
        ['Email Tool', 'Marketing', 400, '', '', null],
      ]),
    evalSpec: {
      targetCells: [
        { cellKey: 'F2', expectedValue: 4000, requiredFunctionAnyOf: ['SUMIF', 'SUMIFS'] },
        { cellKey: 'F3', expectedValue: 3, requiredFunctionAnyOf: ['COUNTIF', 'COUNTIFS'] },
      ],
    },
  },
  {
    id: 'ch_08_text_extract',
    levelNumber: 3,
    title: 'SKU Code Parsing with LEFT, RIGHT, MID & LEN',
    difficulty: 'Beginner',
    domain: 'Data Cleaning',
    functionsCovered: ['LEFT', 'RIGHT', 'MID', 'LEN'],
    prompt: 'SKU format is "US-402-PRO". In B2 extract the 2-letter Country (LEFT), in C2 extract the 3-digit Code (MID starting at 4), in D2 extract the 3-letter Tier (RIGHT), and in E2 get character length (LEN).',
    targetCells: ['B2', 'C2', 'D2', 'E2'],
    hints: [
      'B2: =LEFT(A2, 2)',
      'C2: =MID(A2, 4, 3)',
      'D2: =RIGHT(A2, 3) and E2: =LEN(A2)',
    ],
    solutionExplanation: 'B2 = =LEFT(A2,2) | C2 = =MID(A2,4,3) | D2 = =RIGHT(A2,3) | E2 = =LEN(A2)',
    createWorkbook: () =>
      wb('08', 'SKU Parsing', 'SKUs', [
        ['SKU', 'Country', 'Code', 'Tier', 'Length'],
        ['US-402-PRO', null, null, null, null],
      ]),
    evalSpec: {
      targetCells: [
        { cellKey: 'B2', expectedValue: 'US', requiredFunctionAnyOf: ['LEFT'] },
        { cellKey: 'C2', expectedValue: '402', requiredFunctionAnyOf: ['MID'] },
        { cellKey: 'D2', expectedValue: 'PRO', requiredFunctionAnyOf: ['RIGHT'] },
        { cellKey: 'E2', expectedValue: 10, requiredFunctionAnyOf: ['LEN'] },
      ],
    },
  },

  // INTERMEDIATE (9 - 18)
  {
    id: 'ch_09_textjoin_sub',
    levelNumber: 3,
    title: 'Address Formatting with CONCAT, TEXTJOIN & SUBSTITUTE',
    difficulty: 'Intermediate',
    domain: 'Data Cleaning',
    functionsCovered: ['CONCAT', 'TEXTJOIN', 'SUBSTITUTE'],
    prompt: 'In D2 combine City (A2), State (B2), and Country (C2) separated by ", " using TEXTJOIN(", ", TRUE, A2:C2). In E2 replace "-" with "/" in Phone (F2) using SUBSTITUTE.',
    targetCells: ['D2', 'E2'],
    hints: [
      'D2: =TEXTJOIN(", ", TRUE, A2:C2) skips empty cells cleanly.',
      'E2: =SUBSTITUTE(F2, "-", "/").',
    ],
    solutionExplanation: 'D2 = =TEXTJOIN(", ",TRUE,A2:C2) | E2 = =SUBSTITUTE(F2,"-","/")',
    createWorkbook: () =>
      wb('09', 'Contact Standardization', 'Contacts', [
        ['City', 'State', 'Country', 'FullLocation', 'NormalizedPhone', 'RawPhone'],
        ['Austin', 'TX', 'USA', null, null, '512-555-0199'],
      ], { 3: 170, 4: 140 }),
    evalSpec: {
      targetCells: [
        { cellKey: 'D2', expectedValue: 'Austin, TX, USA', requiredFunctionAnyOf: ['TEXTJOIN', 'CONCAT'] },
        { cellKey: 'E2', expectedValue: '512/555/0199', requiredFunctionAnyOf: ['SUBSTITUTE'] },
      ],
    },
  },
  {
    id: 'ch_10_find_search',
    levelNumber: 3,
    title: 'Dynamic Email Username Extraction with FIND & LEFT',
    difficulty: 'Intermediate',
    domain: 'Data Cleaning',
    functionsCovered: ['FIND', 'SEARCH', 'LEFT'],
    prompt: 'Emails vary in length. In B2:B3 dynamically extract everything BEFORE "@" using LEFT and FIND("@", A2)-1.',
    targetCells: ['B2', 'B3'],
    hints: [
      'FIND("@", A2) returns the position of the @ character.',
      'Subtract 1 so "@" itself is excluded: =LEFT(A2, FIND("@", A2)-1).',
    ],
    solutionExplanation: 'B2 = =LEFT(A2,FIND("@",A2)-1)',
    createWorkbook: () =>
      wb('10', 'Dynamic Email Split', 'Users', [
        ['Email', 'Username'],
        ['elena.rostova@acme.com', null],
        ['kai@data.io', null],
      ], { 0: 190, 1: 150 }),
    evalSpec: {
      targetCells: [
        { cellKey: 'B2', expectedValue: 'elena.rostova', requiredFunctionAnyOf: ['FIND', 'SEARCH'] },
        { cellKey: 'B3', expectedValue: 'kai', requiredFunctionAnyOf: ['FIND', 'SEARCH'] },
      ],
    },
  },
  {
    id: 'ch_11_date_suite',
    levelNumber: 3,
    title: 'Contract Billing Dates (DATE, EOMONTH, DATEDIF, TEXT)',
    difficulty: 'Intermediate',
    domain: 'Data Cleaning',
    functionsCovered: ['DATE', 'EOMONTH', 'DATEDIF', 'TEXT'],
    prompt: 'In B2 build a date using =DATE(2026, 4, 15). In C2 find the last day of that month using =EOMONTH(B2, 0). In D2 compute full months between 2025-01-01 (A2) and B2 using DATEDIF(A2, B2, "M").',
    targetCells: ['B2', 'C2', 'D2'],
    hints: [
      'B2: =DATE(2026,4,15)',
      'C2: =EOMONTH(B2,0) (format as Date if needed; serial is 46142).',
      'D2: =DATEDIF(A2,B2,"M") -> 15.',
    ],
    solutionExplanation: 'B2 = =DATE(2026,4,15) | C2 = =EOMONTH(B2,0) | D2 = =DATEDIF(A2,B2,"M")',
    createWorkbook: () =>
      wb('11', 'Contract Dates', 'Contracts', [
        ['ContractStart', 'ReviewDate', 'BillingMonthEnd', 'TenureMonths'],
        ['2025-01-01', null, null, null],
      ], { 0: 120, 1: 120, 2: 130, 3: 120 }),
    evalSpec: {
      targetCells: [
        { cellKey: 'B2', expectedValue: 46127, requiredFunctionAnyOf: ['DATE'], tolerance: 1 },
        { cellKey: 'C2', expectedValue: 46142, requiredFunctionAnyOf: ['EOMONTH'], tolerance: 1 },
        { cellKey: 'D2', expectedValue: 15, requiredFunctionAnyOf: ['DATEDIF'] },
      ],
    },
  },
  {
    id: 'ch_12_sumifs_multi',
    levelNumber: 4,
    title: 'Multi-Criteria Revenue & Avg Deal Size (SUMIFS & AVERAGEIFS)',
    difficulty: 'Intermediate',
    domain: 'Lookup Functions',
    functionsCovered: ['SUMIFS', 'AVERAGEIFS', 'COUNTIFS'],
    prompt: 'In G2 compute Total Revenue for Region="West" AND Channel="Online" using SUMIFS. In G3 compute Average Revenue for Region="West" AND Channel="Online" using AVERAGEIFS. In G4 count matching orders using COUNTIFS.',
    targetCells: ['G2', 'G3', 'G4'],
    hints: [
      'G2: =SUMIFS(D2:D6, B2:B6, "West", C2:C6, "Online")',
      'G3: =AVERAGEIFS(D2:D6, B2:B6, "West", C2:C6, "Online")',
      'G4: =COUNTIFS(B2:B6, "West", C2:C6, "Online")',
    ],
    solutionExplanation: 'G2 = =SUMIFS(...) -> 1400 | G3 = =AVERAGEIFS(...) -> 700 | G4 = =COUNTIFS(...) -> 2',
    createWorkbook: () =>
      wb('12', 'Multi-Criteria KPIs', 'Orders', [
        ['Order', 'Region', 'Channel', 'Revenue', '', 'KPI', 'Result'],
        ['O1', 'West', 'Online', 800, '', 'West Online Sum', null],
        ['O2', 'West', 'Direct', 500, '', 'West Online Avg', null],
        ['O3', 'East', 'Online', 900, '', 'West Online Count', null],
        ['O4', 'West', 'Online', 600, '', '', null],
        ['O5', 'East', 'Direct', 300, '', '', null],
      ], { 5: 145 }),
    evalSpec: {
      targetCells: [
        { cellKey: 'G2', expectedValue: 1400, requiredFunctionAnyOf: ['SUMIFS'] },
        { cellKey: 'G3', expectedValue: 700, requiredFunctionAnyOf: ['AVERAGEIFS'] },
        { cellKey: 'G4', expectedValue: 2, requiredFunctionAnyOf: ['COUNTIFS'] },
      ],
    },
  },
  {
    id: 'ch_13_vlookup_hlookup',
    levelNumber: 4,
    title: 'Tax Bracket & Tier Lookup (VLOOKUP & HLOOKUP)',
    difficulty: 'Intermediate',
    domain: 'Lookup Functions',
    functionsCovered: ['VLOOKUP', 'HLOOKUP'],
    prompt: 'In C2:C3 use VLOOKUP (exact match FALSE) against Rates!A2:B4 to fetch PlanFee for each Plan (B2:B3). In D2:D3 use HLOOKUP against Discounts!A1:C2 to lookup DiscountPct for Tier (A2:A3).',
    targetCells: ['C2', 'C3', 'D2', 'D3'],
    hints: [
      'C2: =VLOOKUP(B2, Rates!$A$2:$B$4, 2, FALSE)',
      'D2: =HLOOKUP(A2, Discounts!$A$1:$C$2, 2, FALSE)',
    ],
    solutionExplanation: 'C2 = =VLOOKUP(B2,Rates!$A$2:$B$4,2,FALSE) | D2 = =HLOOKUP(A2,Discounts!$A$1:$C$2,2,FALSE)',
    createWorkbook: () =>
      wb(
        '13',
        'VLOOKUP & HLOOKUP',
        'Accounts',
        [
          ['Tier', 'Plan', 'PlanFee', 'DiscountPct'],
          ['Gold', 'Pro', null, null],
          ['Silver', 'Starter', null, null],
        ],
        undefined,
        [
          {
            name: 'Rates',
            rows: [
              ['Plan', 'MonthlyFee'],
              ['Starter', 29],
              ['Pro', 79],
              ['Enterprise', 199],
            ],
          },
          {
            name: 'Discounts',
            rows: [
              ['Bronze', 'Silver', 'Gold'],
              [0.05, 0.1, 0.2],
            ],
          },
        ]
      ),
    evalSpec: {
      targetCells: [
        { cellKey: 'C2', expectedValue: 79, requiredFunctionAnyOf: ['VLOOKUP', 'XLOOKUP'] },
        { cellKey: 'C3', expectedValue: 29, requiredFunctionAnyOf: ['VLOOKUP', 'XLOOKUP'] },
        { cellKey: 'D2', expectedValue: 0.2, requiredFunctionAnyOf: ['HLOOKUP', 'XLOOKUP'], tolerance: 0.001 },
        { cellKey: 'D3', expectedValue: 0.1, requiredFunctionAnyOf: ['HLOOKUP', 'XLOOKUP'], tolerance: 0.001 },
      ],
    },
  },
  {
    id: 'ch_14_index_xmatch',
    levelNumber: 4,
    title: 'Left-Side Lookup with INDEX + XMATCH / MATCH',
    difficulty: 'Intermediate',
    domain: 'Lookup Functions',
    functionsCovered: ['INDEX', 'MATCH', 'XMATCH', 'IFNA'],
    prompt: 'VLOOKUP cannot look left! Given EmployeeName in D2:D3, return EmpID from column A (A2:A4) using INDEX + MATCH (or XMATCH), wrapped with IFNA(..., "Missing").',
    targetCells: ['E2', 'E3'],
    hints: [
      'INDEX($A$2:$A$4, XMATCH(D2, $B$2:$B$4)) finds the row position of D2 in column B and returns from column A.',
      'Wrap with IFNA(..., "Missing") so E3 ("Unknown") handles missing names cleanly.',
    ],
    solutionExplanation: 'E2 = =IFNA(INDEX($A$2:$A$4, XMATCH(D2, $B$2:$B$4)), "Missing")',
    createWorkbook: () =>
      wb('14', 'Left Lookup INDEX/XMATCH', 'Directory', [
        ['EmpID', 'FullName', '', 'SearchName', 'FoundID'],
        ['E-101', 'Maya Lin', '', 'Carlos Ruiz', null],
        ['E-102', 'Carlos Ruiz', '', 'Unknown', null],
        ['E-103', 'Nadia Patel', '', '', null],
      ], { 1: 140, 3: 130 }),
    evalSpec: {
      targetCells: [
        { cellKey: 'E2', expectedValue: 'E-102', requiredFunctionAnyOf: ['INDEX', 'XLOOKUP'] },
        { cellKey: 'E3', expectedValue: 'Missing', requiredFunctionAnyOf: ['IFNA', 'IFERROR', 'XLOOKUP'] },
      ],
    },
  },
  {
    id: 'ch_15_ifs_tiering',
    levelNumber: 4,
    title: 'Multi-Tier Commission Grading with IFS',
    difficulty: 'Intermediate',
    domain: 'Lookup Functions',
    functionsCovered: ['IFS'],
    prompt: 'Assign Grade in C2:C5 using =IFS(...): Score >= 90 -> "A", >= 80 -> "B", >= 70 -> "C", TRUE -> "Review".',
    targetCells: ['C2', 'C3', 'C4', 'C5'],
    hints: [
      'IFS tests conditions in order and returns the first match.',
      '=IFS(B2>=90,"A", B2>=80,"B", B2>=70,"C", TRUE,"Review")',
    ],
    solutionExplanation: 'C2 = =IFS(B2>=90,"A",B2>=80,"B",B2>=70,"C",TRUE,"Review")',
    createWorkbook: () =>
      wb('15', 'IFS Tiering', 'Scores', [
        ['Analyst', 'Score', 'Grade'],
        ['Mia', 94, null],
        ['Noah', 82, null],
        ['Zoe', 73, null],
        ['Leo', 61, null],
      ]),
    evalSpec: {
      targetCells: [
        { cellKey: 'C2', expectedValue: 'A', requiredFunctionAnyOf: ['IFS', 'IF'] },
        { cellKey: 'C3', expectedValue: 'B', requiredFunctionAnyOf: ['IFS', 'IF'] },
        { cellKey: 'C4', expectedValue: 'C', requiredFunctionAnyOf: ['IFS', 'IF'] },
        { cellKey: 'C5', expectedValue: 'Review', requiredFunctionAnyOf: ['IFS', 'IF'] },
      ],
    },
  },

  // ADVANCED & PROFESSIONAL (16 - 24)
  {
    id: 'ch_16_filter_sort',
    levelNumber: 4,
    title: 'Dynamic Pipeline Filtering with FILTER & SORT',
    difficulty: 'Advanced',
    domain: 'Lookup Functions',
    functionsCovered: ['FILTER', 'SORT', 'SEQUENCE'],
    prompt: 'In E2, use =FILTER(A2:C6, B2:B6="Enterprise") to dynamically spill all Enterprise deals across E2:G3. In I2 enter =SEQUENCE(3, 1, 1, 1) to number top slots.',
    targetCells: ['E2', 'E3', 'G2', 'I2', 'I4'],
    hints: [
      'In E2: =FILTER(A2:C6, B2:B6="Enterprise"). Make sure E2:G6 are empty so it can spill!',
      'In I2: =SEQUENCE(3, 1, 1, 1) spills 1, 2, 3 vertically.',
    ],
    solutionExplanation: 'E2 = =FILTER(A2:C6,B2:B6="Enterprise") | I2 = =SEQUENCE(3,1,1,1)',
    createWorkbook: () =>
      wb('16', 'Dynamic FILTER & SEQUENCE', 'Pipeline', [
        ['Deal', 'Segment', 'Value', '', 'FilteredDeal', 'FilteredSeg', 'FilteredVal', '', 'Rank'],
        ['Acme', 'Enterprise', 45000, '', null, null, null, '', null],
        ['Beta', 'SMB', 8000, '', null, null, null, '', null],
        ['Cobalt', 'Enterprise', 62000, '', null, null, null, '', null],
        ['Delta', 'Mid', 19000, '', null, null, null, '', null],
      ]),
    evalSpec: {
      targetCells: [
        { cellKey: 'E2', expectedValue: 'Acme', requiredFunctionAnyOf: ['FILTER'] },
        { cellKey: 'E3', expectedValue: 'Cobalt', requireFormula: false },
        { cellKey: 'G2', expectedValue: 45000, requireFormula: false },
        { cellKey: 'I2', expectedValue: 1, requiredFunctionAnyOf: ['SEQUENCE'] },
        { cellKey: 'I4', expectedValue: 3, requireFormula: false },
      ],
    },
  },
  {
    id: 'ch_17_pivot_slicer',
    levelNumber: 5,
    title: 'Executive PivotTable with Calculated Margin & Slicer',
    difficulty: 'Intermediate',
    domain: 'PivotTables',
    functionsCovered: ['PivotTable', 'Slicer', 'Calculated Field'],
    prompt: 'Create a PivotTable on A1:D7 with Rows=Category, Values=Revenue (SUM), and an optional Slicer on Region. Also compute Total Profit (=SUM(D2:D7)-SUM(C2:C7)) in F2.',
    targetCells: ['F2'],
    hints: [
      'Click F2 and compute Total Profit: =SUM(D2:D7)-SUM(C2:C7) -> 4200.',
      'Click Insert -> PivotTable, Range = A1:D7, Rows = Category, Values = Revenue.',
    ],
    solutionExplanation: 'F2 = =SUM(D2:D7)-SUM(C2:C7) + PivotTable created',
    createWorkbook: () =>
      wb('17', 'Pivot Profit Analysis', 'Sales', [
        ['Region', 'Category', 'Cost', 'Revenue', '', 'TotalProfit'],
        ['North', 'Hardware', 1800, 3000, '', null],
        ['South', 'Software', 600, 2200, '', null],
        ['North', 'Software', 500, 1900, '', null],
        ['West', 'Hardware', 1400, 2100, '', null],
        ['South', 'Hardware', 900, 1500, '', null],
        ['West', 'Software', 300, 1000, '', null],
      ]),
    evalSpec: {
      targetCells: [{ cellKey: 'F2', expectedValue: 6200, requireFormula: true }],
      artifactCheck: { minPivots: 1 },
    },
  },
  {
    id: 'ch_18_combo_chart',
    levelNumber: 6,
    title: 'Combo Chart: Ad Spend vs Revenue Dashboard',
    difficulty: 'Intermediate',
    domain: 'Data Visualization',
    functionsCovered: ['Combo Chart', 'Conditional Formatting', 'ROAS'],
    prompt: 'Calculate ROAS (=C2/B2) in D2:D5, highlight ROAS > 3.5 using Conditional Formatting, and insert a Chart comparing Month (A2:A5) vs Revenue (C2:C5).',
    targetCells: ['D2', 'D3', 'D4', 'D5'],
    hints: [
      'In D2: =C2/B2 (copy down to D5).',
      'Home -> Conditional Format on D2:D5 (Greater Than 3.5).',
      'Insert -> Insert Chart (Combo or Column).',
    ],
    solutionExplanation: 'D2:D5 = =C2/B2 + Conditional Formatting + Chart',
    createWorkbook: () =>
      wb('18', 'ROAS Combo Dashboard', 'Marketing', [
        ['Month', 'Spend', 'Revenue', 'ROAS'],
        ['Jan', 2000, 6400, null],
        ['Feb', 2500, 10500, null],
        ['Mar', 3000, 9000, null],
        ['Apr', 3500, 14000, null],
      ]),
    evalSpec: {
      targetCells: [
        { cellKey: 'D2', expectedValue: 3.2, tolerance: 0.05 },
        { cellKey: 'D3', expectedValue: 4.2, tolerance: 0.05 },
        { cellKey: 'D4', expectedValue: 3.0, tolerance: 0.05 },
        { cellKey: 'D5', expectedValue: 4.0, tolerance: 0.05 },
      ],
      artifactCheck: { minCharts: 1, minConditionalFormats: 1 },
    },
  },
  {
    id: 'ch_19_structured_table',
    levelNumber: 4,
    title: 'Excel Table Structured References & Total',
    difficulty: 'Advanced',
    domain: 'Excel Fundamentals',
    functionsCovered: ['Format as Table', 'Structured Reference'],
    prompt: 'Select A1:D5 and click Insert -> Format as Excel Table (creates Table1). Then in F2 sum the Revenue column using =SUM(Table1[Revenue]) or =SUM(D2:D5).',
    targetCells: ['F2'],
    hints: [
      'Select A1:D5 -> Insert tab -> Format as Excel Table.',
      'In F2 type =SUM(Table1[Revenue]) and press Enter.',
    ],
    solutionExplanation: 'Format A1:D5 as Table1 | F2 = =SUM(Table1[Revenue]) -> 2400',
    createWorkbook: () =>
      wb('19', 'Structured Table Lab', 'Orders', [
        ['Order', 'Item', 'Qty', 'Revenue', '', 'TableSum'],
        ['101', 'Mouse', 4, 200, '', null],
        ['102', 'Monitor', 2, 800, '', null],
        ['103', 'Desk', 3, 900, '', null],
        ['104', 'Chair', 2, 500, '', null],
      ]),
    evalSpec: {
      targetCells: [{ cellKey: 'F2', expectedValue: 2400, requireFormula: true, requiredFunctionAnyOf: ['SUM'] }],
      artifactCheck: { minTables: 1 },
    },
  },
  {
    id: 'ch_20_analyst_cohort',
    levelNumber: 9,
    title: 'SaaS Unit Economics: LTV, CAC & Payback Months',
    difficulty: 'Professional Challenge',
    domain: 'Data Analysis',
    functionsCovered: ['IFERROR', 'ROUND', 'SUMIFS', 'Ratio Modeling'],
    prompt: 'Given Monthly Churn (C2:C3), ARPU (B2:B3), GrossMargin % (D2:D3), and CAC (E2:E3): compute LTV in F2:F3 as (B2*D2)/C2, LTV:CAC Ratio in G2:G3 as =ROUND(F2/E2, 2), and Payback Months in H2:H3 as =ROUND(E2/(B2*D2), 1).',
    targetCells: ['F2', 'F3', 'G2', 'G3', 'H2', 'H3'],
    hints: [
      'F2 (LTV): =(B2*D2)/C2 -> (100*0.8)/0.04 = 2000.',
      'G2 (LTV:CAC): =ROUND(F2/E2, 2) -> 2000/400 = 5.',
      'H2 (Payback Months): =ROUND(E2/(B2*D2), 1) -> 400/80 = 5.0.',
    ],
    solutionExplanation: 'F2 = =(B2*D2)/C2 | G2 = =ROUND(F2/E2,2) | H2 = =ROUND(E2/(B2*D2),1)',
    createWorkbook: () =>
      wb('20', 'SaaS Unit Economics', 'Cohorts', [
        ['Segment', 'ARPU', 'ChurnRate', 'GrossMargin', 'CAC', 'LTV', 'LTV_CAC', 'PaybackMo'],
        ['MidMarket', 100, 0.04, 0.8, 400, null, null, null],
        ['Enterprise', 500, 0.02, 0.85, 1700, null, null, null],
      ], { 0: 115, 5: 95, 6: 95, 7: 105 }),
    evalSpec: {
      targetCells: [
        { cellKey: 'F2', expectedValue: 2000, requireFormula: true, tolerance: 0.5 },
        { cellKey: 'F3', expectedValue: 21250, requireFormula: true, tolerance: 1 },
        { cellKey: 'G2', expectedValue: 5, requireFormula: true, tolerance: 0.05 },
        { cellKey: 'G3', expectedValue: 12.5, requireFormula: true, tolerance: 0.05 },
        { cellKey: 'H2', expectedValue: 5, requireFormula: true, tolerance: 0.1 },
        { cellKey: 'H3', expectedValue: 4, requireFormula: true, tolerance: 0.1 },
      ],
    },
  },
];
