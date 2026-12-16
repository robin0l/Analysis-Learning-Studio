import { makeSheetFromRows } from '../excel/sampleWorkbooks';
import type { ExcelEvaluationSpec } from '../excel/excelEvaluator';
import type { SkillDomain, WorkbookData } from '../excel/types';

export interface ProjectStep {
  id: string;
  title: string;
  instruction: string;
  hint: string;
  evalSpec: ExcelEvaluationSpec;
}

export interface ExcelCapstoneProject {
  id: string;
  number: number;
  title: string;
  domain: SkillDomain;
  roleRelevance: string;
  businessContext: string;
  deliverables: string[];
  createWorkbook: () => WorkbookData;
  steps: ProjectStep[];
}

export interface TimedAssessment {
  id: string;
  title: string;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  durationMinutes: number;
  description: string;
  questions: Array<{
    id: string;
    prompt: string;
    options: string[];
    correctIndex: number;
    explanation: string;
  }>;
}

export const EXCEL_PROJECTS: ExcelCapstoneProject[] = [
  {
    id: 'proj_sales_perf',
    number: 1,
    title: 'Project 1: Sales Performance Analysis & Executive KPI Scorecard',
    domain: 'Data Analysis',
    roleRelevance: 'Data Analyst / Revenue Operations',
    businessContext:
      'Leadership wants a single-source sales summary reconciling regional revenue, discount impact, product lookup prices, and target attainment.',
    deliverables: [
      'Cross-sheet XLOOKUP unit price enrichment & line revenue',
      'Multi-criteria SUMIFS regional breakdown',
      'Interactive PivotTable + Visual Chart',
    ],
    createWorkbook: () => {
      const now = new Date().toISOString();
      const orders = makeSheetFromRows(
        'p1_orders',
        'Orders',
        [
          ['OrderID', 'Region', 'ProductID', 'Qty', 'UnitPrice', 'Revenue'],
          ['ORD-01', 'North', 'P-1', 4, null, null],
          ['ORD-02', 'West', 'P-2', 2, null, null],
          ['ORD-03', 'North', 'P-3', 5, null, null],
          ['ORD-04', 'South', 'P-1', 3, null, null],
          ['ORD-05', 'West', 'P-3', 6, null, null],
        ],
        { headerBg: '#065F46', colWidths: { 4: 110, 5: 115 } }
      );
      const catalog = makeSheetFromRows(
        'p1_cat',
        'Catalog',
        [
          ['ProductID', 'ProductName', 'Price'],
          ['P-1', 'Analytics Suite', 250],
          ['P-2', 'BI Connector', 400],
          ['P-3', 'Dashboard Pack', 150],
        ],
        { headerBg: '#1E293B', colWidths: { 1: 150 } }
      );
      const kpis = makeSheetFromRows(
        'p1_kpis',
        'KPI_Summary',
        [
          ['Metric', 'Value', 'Target', 'Status'],
          ['Total Revenue', null, 3500, null],
          ['North Revenue', null, 1500, null],
          ['West Revenue', null, 1500, null],
        ],
        { headerBg: '#0F172A', colWidths: { 0: 150, 1: 110 } }
      );
      return {
        id: 'proj_wb_1',
        name: 'Project 1 - Sales Performance',
        description: 'Sales Performance Capstone Workbook',
        isSample: false,
        activeSheetId: orders.id,
        sheets: [orders, catalog, kpis],
        tables: [],
        charts: [],
        pivots: [],
        createdAt: now,
        updatedAt: now,
      };
    },
    steps: [
      {
        id: 'p1_s1',
        title: 'Step 1: Populate UnitPrice & Revenue in Orders',
        instruction:
          'On the Orders sheet, lookup UnitPrice (E2:E6) from Catalog!A2:C4 using XLOOKUP or VLOOKUP, and calculate Revenue (=D2*E2) in F2:F6.',
        hint: 'Orders!E2: =XLOOKUP(C2, Catalog!$A$2:$A$4, Catalog!$C$2:$C$4, 0) | Orders!F2: =D2*E2',
        evalSpec: {
          targetCells: [
            { sheetName: 'Orders', cellKey: 'E2', expectedValue: 250, requiredFunctionAnyOf: ['XLOOKUP', 'VLOOKUP', 'INDEX'] },
            { sheetName: 'Orders', cellKey: 'F2', expectedValue: 1000 },
            { sheetName: 'Orders', cellKey: 'F3', expectedValue: 800 },
            { sheetName: 'Orders', cellKey: 'F4', expectedValue: 750 },
            { sheetName: 'Orders', cellKey: 'F5', expectedValue: 750 },
            { sheetName: 'Orders', cellKey: 'F6', expectedValue: 900 },
          ],
        },
      },
      {
        id: 'p1_s2',
        title: 'Step 2: Build Executive KPI_Summary & Status Flags',
        instruction:
          'On KPI_Summary, compute Total Revenue in B2 (=SUM(Orders!F2:F6)), North Revenue in B3 (=SUMIF(Orders!B2:B6,"North",Orders!F2:F6)), West Revenue in B4, and IF status ("Met" / "Below") in D2:D4.',
        hint: 'D2: =IF(B2>=C2,"Met","Below"). Total Revenue = 4200, North = 1750, West = 1700.',
        evalSpec: {
          targetCells: [
            { sheetName: 'KPI_Summary', cellKey: 'B2', expectedValue: 4200, requiredFunctionAnyOf: ['SUM'] },
            { sheetName: 'KPI_Summary', cellKey: 'B3', expectedValue: 1750, requiredFunctionAnyOf: ['SUMIF', 'SUMIFS'] },
            { sheetName: 'KPI_Summary', cellKey: 'B4', expectedValue: 1700, requiredFunctionAnyOf: ['SUMIF', 'SUMIFS'] },
            { sheetName: 'KPI_Summary', cellKey: 'D2', expectedValue: 'Met', requiredFunctionAnyOf: ['IF'] },
          ],
        },
      },
      {
        id: 'p1_s3',
        title: 'Step 3: Add PivotTable & Chart to Workbook',
        instruction:
          'Insert at least 1 PivotTable summarizing Orders!A1:F6 by Region and 1 Chart visualizing the performance.',
        hint: 'Switch to Orders, select A1:F6 -> Insert -> PivotTable, then Insert -> Insert Chart.',
        evalSpec: {
          targetCells: [{ sheetName: 'KPI_Summary', cellKey: 'B2', expectedValue: 4200 }],
          artifactCheck: { minPivots: 1, minCharts: 1 },
        },
      },
    ],
  },
  {
    id: 'proj_marketing_perf',
    number: 2,
    title: 'Project 2: Marketing Performance & Funnel Attribution',
    domain: 'Data Visualization',
    roleRelevance: 'Marketing / Growth Analyst',
    businessContext:
      'Analyze multi-channel campaign spend, click-through efficiency, CAC, ROAS, and build a visual channel comparison chart.',
    deliverables: [
      'CPC, Conversion Rate, and ROAS formulas protected with IFERROR',
      'Channel-level SUMIFS & AVERAGEIFS attribution',
      'Combo or Column Chart comparing Spend vs Revenue',
    ],
    createWorkbook: () => {
      const now = new Date().toISOString();
      const camp = makeSheetFromRows(
        'p2_camp',
        'Campaigns',
        [
          ['Campaign', 'Channel', 'Spend', 'Clicks', 'Conversions', 'Revenue', 'ROAS', 'ConvRate'],
          ['Brand Search', 'Google', 2000, 4000, 200, 10000, null, null],
          ['CFO ABM', 'LinkedIn', 4000, 1000, 50, 12000, null, null],
          ['Retarget', 'Meta', 1500, 3000, 90, 4500, null, null],
          ['NonBrand', 'Google', 3000, 5000, 150, 9000, null, null],
        ],
        { headerBg: '#6D28D9', colWidths: { 0: 130 } }
      );
      const summary = makeSheetFromRows('p2_sum', 'ChannelSummary', [
        ['Channel', 'TotalSpend', 'TotalRevenue', 'ChannelROAS'],
        ['Google', null, null, null],
        ['LinkedIn', null, null, null],
        ['Meta', null, null, null],
      ]);
      return {
        id: 'proj_wb_2',
        name: 'Project 2 - Marketing ROAS',
        description: 'Marketing Performance Workbook',
        isSample: false,
        activeSheetId: camp.id,
        sheets: [camp, summary],
        tables: [],
        charts: [],
        pivots: [],
        createdAt: now,
        updatedAt: now,
      };
    },
    steps: [
      {
        id: 'p2_s1',
        title: 'Step 1: Campaign ROAS & Conversion Rate',
        instruction:
          'On Campaigns, calculate ROAS (=IFERROR(F2/C2,0)) in G2:G5 and ConvRate (=IFERROR(E2/D2,0)) in H2:H5.',
        hint: 'G2: =IFERROR(F2/C2,0) | H2: =IFERROR(E2/D2,0). Copy down to row 5.',
        evalSpec: {
          targetCells: [
            { sheetName: 'Campaigns', cellKey: 'G2', expectedValue: 5, tolerance: 0.05 },
            { sheetName: 'Campaigns', cellKey: 'G3', expectedValue: 3, tolerance: 0.05 },
            { sheetName: 'Campaigns', cellKey: 'H2', expectedValue: 0.05, tolerance: 0.005 },
          ],
        },
      },
      {
        id: 'p2_s2',
        title: 'Step 2: Channel Rollup & Combo Chart',
        instruction:
          'On ChannelSummary, compute TotalSpend (B2:B4), TotalRevenue (C2:C4) via SUMIF, and ChannelROAS (D2:D4). Insert 1 Chart comparing Channel Spend vs Revenue.',
        hint: 'B2: =SUMIF(Campaigns!$B$2:$B$5, A2, Campaigns!$C$2:$C$5)',
        evalSpec: {
          targetCells: [
            { sheetName: 'ChannelSummary', cellKey: 'B2', expectedValue: 5000, requiredFunctionAnyOf: ['SUMIF', 'SUMIFS'] },
            { sheetName: 'ChannelSummary', cellKey: 'C2', expectedValue: 19000, requiredFunctionAnyOf: ['SUMIF', 'SUMIFS'] },
            { sheetName: 'ChannelSummary', cellKey: 'D2', expectedValue: 3.8, tolerance: 0.05 },
          ],
          artifactCheck: { minCharts: 1 },
        },
      },
    ],
  },
  {
    id: 'proj_reporting_auto',
    number: 3,
    title: 'Project 3: Business Reporting Automation & Data Validation',
    domain: 'Data Cleaning',
    roleRelevance: 'BI / Operations Analyst',
    businessContext:
      'Replace messy manual monthly tracking with standardized formulas (TRIM, PROPER), dropdown Data Validation, and dynamic UNIQUE+SUMIF summaries.',
    deliverables: [
      'Automated text standardization on raw entries',
      'Dropdown Data Validation preventing invalid status entries',
      'Dynamic SORT(UNIQUE(...)) + SUMIF summary table',
    ],
    createWorkbook: () => {
      const now = new Date().toISOString();
      const raw = makeSheetFromRows(
        'p3_raw',
        'Reporting',
        [
          ['RawOwner', 'Department', 'Status', 'Hours', 'CleanOwner', 'UniqueDepts', 'DeptHours'],
          ['  elena r. ', 'analytics', 'Approved', 38, null, null, null],
          ['MARCUS V.', 'finance', 'Approved', 42, null, null, null],
          ['  sofia c. ', 'analytics', 'Pending', 35, null, null, null],
        ],
        { headerBg: '#B45309', colWidths: { 0: 130, 4: 130, 5: 120 } }
      );
      return {
        id: 'proj_wb_3',
        name: 'Project 3 - Reporting Automation',
        description: 'Automated Data Cleanup & Validation',
        isSample: false,
        activeSheetId: raw.id,
        sheets: [raw],
        tables: [],
        charts: [],
        pivots: [],
        createdAt: now,
        updatedAt: now,
      };
    },
    steps: [
      {
        id: 'p3_s1',
        title: 'Step 1: Clean Owner Names & Dynamic Dept Hours',
        instruction:
          'In E2:E4 clean RawOwner using =PROPER(TRIM(A2)). In F2 generate =SORT(UNIQUE(B2:B4)), and in G2:G3 sum Hours per dept with SUMIF.',
        hint: 'E2: =PROPER(TRIM(A2)) | F2: =SORT(UNIQUE(B2:B4)) | G2: =SUMIF($B$2:$B$4, F2, $D$2:$D$4)',
        evalSpec: {
          targetCells: [
            { cellKey: 'E2', expectedValue: 'Elena R.', requiredFunctionAnyOf: ['PROPER'], caseSensitive: true },
            { cellKey: 'F2', expectedValue: 'analytics', requiredFunctionAnyOf: ['UNIQUE'] },
            { cellKey: 'G2', expectedValue: 73, requiredFunctionAnyOf: ['SUMIF', 'SUMIFS'] },
            { cellKey: 'G3', expectedValue: 42, requiredFunctionAnyOf: ['SUMIF', 'SUMIFS'] },
          ],
        },
      },
      {
        id: 'p3_s2',
        title: 'Step 2: Add Status Dropdown Validation & Freeze Row 1',
        instruction:
          'Select C2:C4 -> Data tab -> Data Validation -> Dropdown List ("Approved, Pending, Rejected"), and ensure header row is frozen.',
        hint: 'Data -> Data Validation -> Range C2:C4 -> Dropdown List.',
        evalSpec: {
          targetCells: [{ cellKey: 'E2', expectedValue: 'Elena R.' }],
          artifactCheck: { minValidations: 1, requireFreezeRow: true },
        },
      },
    ],
  },
  {
    id: 'proj_complete_da',
    number: 4,
    title: 'Project 4: Complete Data Analyst Excel Capstone',
    domain: 'Data Analysis',
    roleRelevance: 'Senior Data Analyst',
    businessContext:
      'End-to-end financial & operational model combining lookups, YoY variance, Conditional Formatting, Goal Seek break-even check, PivotTable, and Executive Chart.',
    deliverables: [
      'Cross-sheet cost lookup & gross margin %',
      'What-If Target Margin verification',
      'Conditional Formatting, PivotTable & Chart in one coherent workbook',
    ],
    createWorkbook: () => {
      const now = new Date().toISOString();
      const sales = makeSheetFromRows(
        'p4_sales',
        'Transactions',
        [
          ['Txn', 'Region', 'SKU', 'Units', 'Price', 'UnitCost', 'Revenue', 'GrossProfit'],
          ['T-1', 'North', 'S1', 10, 120, null, null, null],
          ['T-2', 'East', 'S2', 5, 300, null, null, null],
          ['T-3', 'North', 'S2', 8, 300, null, null, null],
          ['T-4', 'West', 'S1', 12, 120, null, null, null],
        ],
        { headerBg: '#065F46' }
      );
      const costs = makeSheetFromRows('p4_costs', 'UnitCosts', [
        ['SKU', 'Category', 'Cost'],
        ['S1', 'Software', 45],
        ['S2', 'Enterprise', 110],
      ]);
      return {
        id: 'proj_wb_4',
        name: 'Project 4 - Complete Analyst Capstone',
        description: 'Full-stack Excel Data Analyst Capstone',
        isSample: false,
        activeSheetId: sales.id,
        sheets: [sales, costs],
        tables: [],
        charts: [],
        pivots: [],
        createdAt: now,
        updatedAt: now,
      };
    },
    steps: [
      {
        id: 'p4_s1',
        title: 'Step 1: Enrich UnitCost, Revenue & GrossProfit',
        instruction:
          'Lookup UnitCost (F2:F5) from UnitCosts!A2:C3, calculate Revenue (=D2*E2) in G2:G5, and GrossProfit (=G2-(D2*F2)) in H2:H5.',
        hint: 'F2: =XLOOKUP(C2,UnitCosts!$A$2:$A$3,UnitCosts!$C$2:$C$3) | G2: =D2*E2 | H2: =G2-D2*F2',
        evalSpec: {
          targetCells: [
            { sheetName: 'Transactions', cellKey: 'F2', expectedValue: 45, requiredFunctionAnyOf: ['XLOOKUP', 'VLOOKUP', 'INDEX'] },
            { sheetName: 'Transactions', cellKey: 'G2', expectedValue: 1200 },
            { sheetName: 'Transactions', cellKey: 'H2', expectedValue: 750 },
            { sheetName: 'Transactions', cellKey: 'H3', expectedValue: 950 },
            { sheetName: 'Transactions', cellKey: 'H4', expectedValue: 1520 },
            { sheetName: 'Transactions', cellKey: 'H5', expectedValue: 900 },
          ],
        },
      },
      {
        id: 'p4_s2',
        title: 'Step 2: Add Conditional Formatting, PivotTable & Chart',
        instruction:
          'Highlight GrossProfit > 900 via Conditional Formatting, build a PivotTable by Region on A1:H5, and insert 1 Chart.',
        hint: 'Use Home -> Conditional Format, Insert -> PivotTable, and Insert -> Insert Chart.',
        evalSpec: {
          targetCells: [{ sheetName: 'Transactions', cellKey: 'H4', expectedValue: 1520 }],
          artifactCheck: { minConditionalFormats: 1, minPivots: 1, minCharts: 1 },
        },
      },
    ],
  },
];

export const TIMED_ASSESSMENTS: TimedAssessment[] = [
  {
    id: 'assess_beginner',
    title: 'Beginner Excel Readiness Quiz',
    difficulty: 'Beginner',
    durationMinutes: 8,
    description: 'Tests cell referencing, basic aggregations, $ absolute locking, and formatting fundamentals.',
    questions: [
      {
        id: 'q1',
        prompt: 'Which symbol must begin every Excel formula?',
        options: ['$', '=', '#', '@'],
        correctIndex: 1,
        explanation: 'All Excel formulas start with "=".',
      },
      {
        id: 'q2',
        prompt: 'You copy =B2*C1 down to row 3 and want C1 to stay locked on row 1. How should you write C1?',
        options: ['=B2*C$1', '=B2*$C', '=B2*C:1', '=B2*#C1'],
        correctIndex: 0,
        explanation: 'Putting $ before the row number (C$1) locks row 1 when copying vertically.',
      },
      {
        id: 'q3',
        prompt: 'What is the difference between COUNT(A2:A10) and COUNTA(A2:A10)?',
        options: [
          'COUNT sums numbers; COUNTA averages them',
          'COUNT counts numeric cells only; COUNTA counts all non-empty cells including text',
          'They are identical',
          'COUNTA counts blank cells only',
        ],
        correctIndex: 1,
        explanation: 'COUNT ignores text cells, whereas COUNTA counts any non-blank cell.',
      },
      {
        id: 'q4',
        prompt: 'Which formula catches #DIV/0! when dividing A2 by B2 and returns 0 instead?',
        options: ['=IF(A2/B2)', '=IFERROR(A2/B2, 0)', '=ROUND(A2/B2,0)', '=ABS(A2/B2)'],
        correctIndex: 1,
        explanation: 'IFERROR(expr, fallback) returns 0 whenever the expression errors.',
      },
    ],
  },
  {
    id: 'assess_analyst',
    title: 'Data Analyst Excel Technical Assessment',
    difficulty: 'Intermediate',
    durationMinutes: 12,
    description: 'Covers XLOOKUP, SUMIFS grain, TRIM cleaning, PivotTables, and dynamic arrays.',
    questions: [
      {
        id: 'aq1',
        prompt: 'In =SUMIFS(D2:D50, A2:A50, "North", B2:B50, ">100"), what is the first argument D2:D50?',
        options: ['The first criteria range', 'The range of values to sum', 'The lookup table', 'The output spill range'],
        correctIndex: 1,
        explanation: 'Unlike SUMIF, SUMIFS always puts the sum_range FIRST.',
      },
      {
        id: 'aq2',
        prompt: 'A VLOOKUP returns #N/A even though "North" clearly exists in the lookup table. What is the most common culprit?',
        options: [
          'Extra leading/trailing spaces (fix with TRIM) or text-vs-number mismatch',
          'The font size is too small',
          'Freeze Panes is turned on',
          'VLOOKUP does not support text',
        ],
        correctIndex: 0,
        explanation: 'Hidden whitespace or mismatched text/number types cause exact matches to fail with #N/A.',
      },
      {
        id: 'aq3',
        prompt: 'Which formula combination dynamically produces an alphabetized list of unique categories from B2:B100?',
        options: [
          '=COUNTIF(B2:B100)',
          '=SORT(UNIQUE(B2:B100))',
          '=FILTER(B2:B100)',
          '=TRIM(B2:B100)',
        ],
        correctIndex: 1,
        explanation: 'UNIQUE extracts distinct values and SORT orders them alphabetically.',
      },
      {
        id: 'aq4',
        prompt: 'Why is XLOOKUP safer than VLOOKUP(..., 3, FALSE) in collaborative workbooks?',
        options: [
          'Inserting a new column inside the lookup table does not break XLOOKUP\'s return column',
          'XLOOKUP disables formulas in other sheets',
          'VLOOKUP cannot return numbers',
          'XLOOKUP skips errors automatically',
        ],
        correctIndex: 0,
        explanation: 'VLOOKUP hardcodes a column index number (3), which breaks when columns are inserted; XLOOKUP selects the return array explicitly.',
      },
    ],
  },
];
