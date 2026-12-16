export interface CurriculumLesson {
  id: string;
  title: string;
  database: 'SalesDB' | 'HRDB' | 'MarketingDB' | 'AutoSalesDB';
  summary: string;
}

export interface CurriculumModule {
  id: string;
  number: number;
  title: string;
  description: string;
  lessons: CurriculumLesson[];
}

export const SQL_CURRICULUM: CurriculumModule[] = [
  {
    id: 'mod_1',
    number: 1,
    title: 'SQL Foundations & Filtering',
    description: 'SELECT, WHERE predicates, sorting, LIMIT, and DISTINCT deduplication.',
    lessons: [
      {
        id: 'les_1_1',
        title: 'SELECT Columns & Aliases',
        database: 'SalesDB',
        summary: 'Project clean columns with readable aliases for business reports.',
      },
      {
        id: 'les_1_2',
        title: 'WHERE Filtering & Boolean Logic',
        database: 'SalesDB',
        summary: 'Filter rows with AND, OR, IN, BETWEEN, LIKE, and NULL checks.',
      },
      {
        id: 'les_1_3',
        title: 'Sorting, Pagination & DISTINCT',
        database: 'HRDB',
        summary: 'Rank output with ORDER BY, LIMIT, and deduplicate categories.',
      },
    ],
  },
  {
    id: 'mod_2',
    number: 2,
    title: 'Aggregations & Business Grouping',
    description: 'COUNT, SUM, AVG, GROUP BY, HAVING, and conditional CASE metrics.',
    lessons: [
      {
        id: 'les_2_1',
        title: 'Aggregate KPIs & COUNT(DISTINCT)',
        database: 'SalesDB',
        summary: 'Compute revenue, volume, and unique entity counts accurately.',
      },
      {
        id: 'les_2_2',
        title: 'GROUP BY & HAVING Filters',
        database: 'MarketingDB',
        summary: 'Group transactions by category or channel and filter summary thresholds.',
      },
      {
        id: 'les_2_3',
        title: 'Conditional Bucketing with CASE WHEN',
        database: 'HRDB',
        summary: 'Build custom segments, tiers, and pivoted counts with CASE expressions.',
      },
    ],
  },
  {
    id: 'mod_3',
    number: 3,
    title: 'Relational Joins & Data Integrity',
    description: 'INNER JOIN, LEFT JOIN, self-joins, and multi-table grain safety.',
    lessons: [
      {
        id: 'les_3_1',
        title: 'INNER JOIN Across Normalized Tables',
        database: 'SalesDB',
        summary: 'Combine Orders, Customers, Products, and Categories safely.',
      },
      {
        id: 'les_3_2',
        title: 'LEFT JOIN & Missing Record Audits',
        database: 'SalesDB',
        summary: 'Keep unmatched dimensions and detect orphan or inactive entities.',
      },
      {
        id: 'les_3_3',
        title: 'Self-Joins & Hierarchies',
        database: 'HRDB',
        summary: 'Map employee-to-manager reporting trees using table aliases.',
      },
    ],
  },
  {
    id: 'mod_4',
    number: 4,
    title: 'Subqueries, CTEs & Set Operations',
    description: 'Readable multi-step WITH pipelines, scalar/correlated subqueries, and UNION.',
    lessons: [
      {
        id: 'les_4_1',
        title: 'Common Table Expressions (WITH)',
        database: 'SalesDB',
        summary: 'Isolate grain aggregations before joining to avoid double-counting.',
      },
      {
        id: 'les_4_2',
        title: 'Subqueries & EXISTS Filtering',
        database: 'MarketingDB',
        summary: 'Compare rows against dynamic benchmarks and filter with EXISTS.',
      },
      {
        id: 'les_4_3',
        title: 'UNION ALL & Funnel Consolidation',
        database: 'MarketingDB',
        summary: 'Stack comparable KPI slices cleanly into unified reporting tables.',
      },
    ],
  },
  {
    id: 'mod_5',
    number: 5,
    title: 'Window Functions & Time-Series Analytics',
    description: 'ROW_NUMBER, DENSE_RANK, LAG/LEAD, running totals, and cohort trends.',
    lessons: [
      {
        id: 'les_5_1',
        title: 'Ranking with ROW_NUMBER & DENSE_RANK',
        database: 'AutoSalesDB',
        summary: 'Find top-N performers within each region or department.',
      },
      {
        id: 'les_5_2',
        title: 'Running Totals & Moving Calculations',
        database: 'SalesDB',
        summary: 'Track cumulative revenue over time using OVER (ORDER BY ...).',
      },
      {
        id: 'les_5_3',
        title: 'Period-over-Period Analysis with LAG',
        database: 'MarketingDB',
        summary: 'Compare monthly ad spend and conversion growth cleanly.',
      },
    ],
  },
  {
    id: 'mod_6',
    number: 6,
    title: 'Interview Readiness & Production SQL',
    description: 'End-to-end funnel metrics, ROAS, retention, and SQLite performance tuning.',
    lessons: [
      {
        id: 'les_6_1',
        title: 'Revenue & Gross Margin Modeling',
        database: 'SalesDB',
        summary: 'Reconcile discounts, refunds, and product costs for net margin KPIs.',
      },
      {
        id: 'les_6_2',
        title: 'Marketing Attribution & ROAS Pipelines',
        database: 'MarketingDB',
        summary: 'Calculate CAC, conversion rate, and return on ad spend.',
      },
    ],
  },
];
