export interface DailyStudyStep {
  activity: string;
  minutes: string;
  detail: string;
}

export interface LearningCodingTask {
  id: string;
  dayId: string;
  title: string;
  kind: 'drill' | 'syntax' | 'mixed' | 'business' | 'assessment';
  database: 'SalesDB' | 'HRDB' | 'MarketingDB' | 'AutoSalesDB';
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced' | 'Interview';
  relevantTables: string[];
  concepts: string[];
  prompt: string;
  expectedColumns: string[];
  solutionSql: string;
  requireOrder?: boolean;
  hints: [string, string, string];
  syntaxNotes: string;
}

export interface LearningPlanDay {
  id: string;
  weekNumber: number;
  dayNumber: number;
  title: string;
  database: 'SalesDB' | 'HRDB' | 'MarketingDB' | 'AutoSalesDB';
  focusSummary: string;
  mappedLessonIds: string[];
  quickConceptNotes: string[];
  quickCheck?: {
    prompt: string;
    options: string[];
    correctIndex: number;
    explanation: string;
  };
  practicalExample: {
    title: string;
    scenario: string;
    sql: string;
    takeaway: string;
  };
  isWeeklyAssessment?: boolean;
  timeLimitMinutes?: number;
  tasks: LearningCodingTask[];
}

export interface LearningPlanWeek {
  id: string;
  weekNumber: number;
  title: string;
  subtitle: string;
  days: LearningPlanDay[];
}

export const DAILY_STUDY_STRUCTURE: DailyStudyStep[] = [
  {
    activity: 'Concept Brief',
    minutes: '10 min',
    detail: 'Read 3–4 crisp syntax rules and pass the quick check.',
  },
  {
    activity: 'Live Example',
    minutes: '15 min',
    detail: 'Run the annotated SQLite query on real tables.',
  },
  {
    activity: 'Scratch Drills',
    minutes: '25 min',
    detail: 'Write queries from scratch without pre-filled answers.',
  },
  {
    activity: 'Business Case',
    minutes: '15 min',
    detail: 'Solve an analyst KPI task matching executive specs.',
  },
  {
    activity: 'Mistake Review',
    minutes: '10 min',
    detail: 'Inspect verification rubric & ask AI Mentor on misses.',
  },
];

export const SIX_WEEK_PLAN: LearningPlanWeek[] = [
  {
    id: 'week_1',
    weekNumber: 1,
    title: 'SQL Foundations & Filtering',
    subtitle: 'SELECT, WHERE, sorting, DISTINCT & arithmetic',
    days: [
      {
        id: 'w1d1',
        weekNumber: 1,
        dayNumber: 1,
        title: 'Selecting Columns & Aliases',
        database: 'SalesDB',
        focusSummary: 'Project explicit columns, compute unit margin, and name output cleanly.',
        mappedLessonIds: ['les_1_1'],
        quickConceptNotes: [
          'Always list explicit columns instead of SELECT * in analytical outputs.',
          'Use AS alias_name to create readable KPI column headers.',
          'String concatenation in SQLite uses || (e.g., first_name || " " || last_name).',
        ],
        quickCheck: {
          prompt: 'Which operator concatenates two text columns in SQLite?',
          options: ['+ operator', '|| double pipe', '& ampersand', 'CONCAT() only'],
          correctIndex: 1,
          explanation: 'SQLite follows standard ANSI SQL concatenation using ||.',
        },
        practicalExample: {
          title: 'Product Margin Preview',
          scenario: 'List each product alongside its price, cost, and unit profit.',
          sql: `SELECT
  product_id,
  product_name,
  unit_price,
  ROUND(unit_price - unit_cost, 2) AS unit_profit
FROM Products
ORDER BY unit_profit DESC
LIMIT 5;`,
          takeaway: 'Computed expressions in SELECT can be aliased and referenced in ORDER BY.',
        },
        tasks: [
          {
            id: 't_w1d1_1',
            dayId: 'w1d1',
            title: 'Customer Directory Projection',
            kind: 'drill',
            database: 'SalesDB',
            difficulty: 'Beginner',
            relevantTables: ['Customers'],
            concepts: ['SELECT', 'ORDER BY'],
            prompt:
              'Return customer_id, full_name (first_name || " " || last_name), country, and segment from Customers ordered by customer_id.',
            expectedColumns: ['customer_id', 'full_name', 'country', 'segment'],
            solutionSql: `SELECT
  customer_id,
  first_name || ' ' || last_name AS full_name,
  country,
  segment
FROM Customers
ORDER BY customer_id;`,
            requireOrder: true,
            hints: [
              'Query the Customers table directly.',
              "Concatenate first_name || ' ' || last_name AS full_name.",
              'Add ORDER BY customer_id at the end.',
            ],
            syntaxNotes: 'Single quotes surround literal space strings like \' \'.',
          },
          {
            id: 't_w1d1_2',
            dayId: 'w1d1',
            title: 'Inventory Valuation Snapshot',
            kind: 'business',
            database: 'SalesDB',
            difficulty: 'Beginner',
            relevantTables: ['Products'],
            concepts: ['SELECT', 'ORDER BY'],
            prompt:
              'Return product_name, stock_qty, unit_cost, and ROUND(stock_qty * unit_cost, 2) AS inventory_cost_value from Products ordered by inventory_cost_value DESC.',
            expectedColumns: ['product_name', 'stock_qty', 'unit_cost', 'inventory_cost_value'],
            solutionSql: `SELECT
  product_name,
  stock_qty,
  unit_cost,
  ROUND(stock_qty * unit_cost, 2) AS inventory_cost_value
FROM Products
ORDER BY inventory_cost_value DESC;`,
            requireOrder: true,
            hints: [
              'Multiply stock_qty by unit_cost in SELECT.',
              'Wrap the product in ROUND(..., 2) and alias as inventory_cost_value.',
              'Sort descending by inventory_cost_value.',
            ],
            syntaxNotes: 'ORDER BY can reference column aliases defined in SELECT.',
          },
        ],
      },
      {
        id: 'w1d2',
        weekNumber: 1,
        dayNumber: 2,
        title: 'WHERE Filtering & Boolean Logic',
        database: 'SalesDB',
        focusSummary: 'Combine AND, OR, IN, and comparison operators accurately.',
        mappedLessonIds: ['les_1_2'],
        quickConceptNotes: [
          'AND binds tighter than OR — always parenthesize mixed OR conditions.',
          'Use IN (...) instead of multiple OR equality checks on the same column.',
          'Single quotes wrap string literals (status = "Completed" -> use \'Completed\').',
        ],
        quickCheck: {
          prompt: 'Which filter cleanly matches Completed or Shipped orders?',
          options: [
            "WHERE status = 'Completed' AND 'Shipped'",
            "WHERE status IN ('Completed', 'Shipped')",
            "WHERE status LIKE 'Completed,Shipped'",
            'HAVING status IN (Completed, Shipped)',
          ],
          correctIndex: 1,
          explanation: 'IN checks membership against a list of literal values.',
        },
        practicalExample: {
          title: 'Direct Enterprise Orders',
          scenario: 'Inspect Direct-channel orders placed in Q1 2025 with a discount.',
          sql: `SELECT order_id, customer_id, order_date, status, discount_pct
FROM Orders
WHERE sales_channel = 'Direct'
  AND discount_pct > 0
  AND order_date BETWEEN '2025-01-01' AND '2025-03-31'
ORDER BY order_date;`,
          takeaway: 'ISO YYYY-MM-DD dates compare chronologically using BETWEEN and >=.',
        },
        tasks: [
          {
            id: 't_w1d2_1',
            dayId: 'w1d2',
            title: 'Cancelled & Returned Orders',
            kind: 'syntax',
            database: 'SalesDB',
            difficulty: 'Beginner',
            relevantTables: ['Orders'],
            concepts: ['SELECT', 'WHERE', 'ORDER BY'],
            prompt:
              'Return order_id, customer_id, order_date, status, and sales_channel for orders whose status is Cancelled or Returned, ordered by order_id.',
            expectedColumns: ['order_id', 'customer_id', 'order_date', 'status', 'sales_channel'],
            solutionSql: `SELECT
  order_id,
  customer_id,
  order_date,
  status,
  sales_channel
FROM Orders
WHERE status IN ('Cancelled', 'Returned')
ORDER BY order_id;`,
            requireOrder: true,
            hints: [
              'Filter rows in WHERE using status IN (...).',
              "Include 'Cancelled' and 'Returned'.",
              'Sort by order_id.',
            ],
            syntaxNotes: 'Use IN for clean multi-value filtering on text columns.',
          },
          {
            id: 't_w1d2_2',
            dayId: 'w1d2',
            title: 'High-Value Hardware Stock Check',
            kind: 'business',
            database: 'SalesDB',
            difficulty: 'Beginner',
            relevantTables: ['Products'],
            concepts: ['SELECT', 'WHERE', 'ORDER BY'],
            prompt:
              'Find products with unit_price >= 500 AND stock_qty < 30. Return product_id, product_name, unit_price, stock_qty ordered by product_id.',
            expectedColumns: ['product_id', 'product_name', 'unit_price', 'stock_qty'],
            solutionSql: `SELECT
  product_id,
  product_name,
  unit_price,
  stock_qty
FROM Products
WHERE unit_price >= 500
  AND stock_qty < 30
ORDER BY product_id;`,
            requireOrder: true,
            hints: [
              'Combine two numeric inequalities with AND.',
              'unit_price >= 500 AND stock_qty < 30.',
              'Order by product_id.',
            ],
            syntaxNotes: 'WHERE runs before SELECT projection and ORDER BY.',
          },
        ],
      },
      {
        id: 'w1d3',
        weekNumber: 1,
        dayNumber: 3,
        title: 'NULL Handling, LIKE & Patterns',
        database: 'HRDB',
        focusSummary: 'Filter NULL manager references safely and match job title patterns.',
        mappedLessonIds: ['les_1_2'],
        quickConceptNotes: [
          'Never write = NULL or != NULL; always use IS NULL or IS NOT NULL.',
          'LIKE uses % for any sequence of characters and _ for a single character.',
          'COALESCE(a, fallback) replaces NULL with a readable default.',
        ],
        practicalExample: {
          title: 'Department Heads (No Manager)',
          scenario: 'Identify top-level leaders whose manager_id is NULL.',
          sql: `SELECT employee_id, first_name || ' ' || last_name AS leader_name, job_title, salary
FROM Employees
WHERE manager_id IS NULL
ORDER BY salary DESC;`,
          takeaway: 'IS NULL reliably isolates top-level nodes in organizational tables.',
        },
        tasks: [
          {
            id: 't_w1d3_1',
            dayId: 'w1d3',
            title: 'Analyst Title Filter',
            kind: 'drill',
            database: 'HRDB',
            difficulty: 'Beginner',
            relevantTables: ['Employees'],
            concepts: ['SELECT', 'WHERE', 'ORDER BY'],
            prompt:
              'Return employee_id, first_name, last_name, job_title, and salary for employees whose job_title contains "Analyst", ordered by salary DESC.',
            expectedColumns: ['employee_id', 'first_name', 'last_name', 'job_title', 'salary'],
            solutionSql: `SELECT
  employee_id,
  first_name,
  last_name,
  job_title,
  salary
FROM Employees
WHERE job_title LIKE '%Analyst%'
ORDER BY salary DESC;`,
            requireOrder: true,
            hints: [
              "Use job_title LIKE '%Analyst%'.",
              'Percent signs match any characters before or after Analyst.',
              'Sort descending by salary.',
            ],
            syntaxNotes: 'SQLite LIKE is case-insensitive for ASCII letters by default.',
          },
          {
            id: 't_w1d3_2',
            dayId: 'w1d3',
            title: 'Direct Reports Only',
            kind: 'mixed',
            database: 'HRDB',
            difficulty: 'Beginner',
            relevantTables: ['Employees'],
            concepts: ['WHERE', 'NULL', 'ORDER BY'],
            prompt:
              'Return employee_id, job_title, and manager_id for Active employees who have a non-NULL manager_id and salary >= 100000, ordered by employee_id.',
            expectedColumns: ['employee_id', 'job_title', 'manager_id'],
            solutionSql: `SELECT
  employee_id,
  job_title,
  manager_id
FROM Employees
WHERE employment_status = 'Active'
  AND manager_id IS NOT NULL
  AND salary >= 100000
ORDER BY employee_id;`,
            requireOrder: true,
            hints: [
              'Check manager_id IS NOT NULL.',
              "Also filter employment_status = 'Active' and salary >= 100000.",
              'Order by employee_id.',
            ],
            syntaxNotes: 'Three-valued logic means NULL comparisons evaluate to UNKNOWN unless IS NULL/IS NOT NULL is used.',
          },
        ],
      },
      {
        id: 'w1d4',
        weekNumber: 1,
        dayNumber: 4,
        title: 'Sorting, LIMIT & DISTINCT',
        database: 'HRDB',
        focusSummary: 'Deduplicate categorical values and extract top-N ordered records.',
        mappedLessonIds: ['les_1_3'],
        quickConceptNotes: [
          'SELECT DISTINCT removes duplicate tuples across all listed output columns.',
          'Combine ORDER BY ... DESC LIMIT N to extract top-N records cleanly.',
          'Multi-column ORDER BY breaks ties deterministically.',
        ],
        practicalExample: {
          title: 'Distinct Roles & Employment Statuses',
          scenario: 'List unique job_title and employment_status combinations present in HRDB.',
          sql: `SELECT DISTINCT job_title, employment_status
FROM Employees
ORDER BY job_title, employment_status;`,
          takeaway: 'DISTINCT applies to the entire combination of columns in SELECT.',
        },
        tasks: [
          {
            id: 't_w1d4_1',
            dayId: 'w1d4',
            title: 'Unique Sales Channels & Statuses',
            kind: 'syntax',
            database: 'SalesDB',
            difficulty: 'Beginner',
            relevantTables: ['Orders'],
            concepts: ['DISTINCT', 'ORDER BY'],
            prompt:
              'Return each distinct combination of sales_channel and status from Orders, ordered by sales_channel, status.',
            expectedColumns: ['sales_channel', 'status'],
            solutionSql: `SELECT DISTINCT
  sales_channel,
  status
FROM Orders
ORDER BY sales_channel, status;`,
            requireOrder: true,
            hints: [
              'Place DISTINCT right after SELECT.',
              'Select sales_channel, status from Orders.',
              'Order by sales_channel, status.',
            ],
            syntaxNotes: 'DISTINCT deduplicates across every column listed in SELECT.',
          },
          {
            id: 't_w1d4_2',
            dayId: 'w1d4',
            title: 'Top 5 Highest Paid Employees',
            kind: 'business',
            database: 'HRDB',
            difficulty: 'Beginner',
            relevantTables: ['Employees'],
            concepts: ['SELECT', 'ORDER BY', 'LIMIT'],
            prompt:
              'Return employee_id, first_name || " " || last_name AS full_name, job_title, and salary for the top 5 highest-paid Active employees.',
            expectedColumns: ['employee_id', 'full_name', 'job_title', 'salary'],
            solutionSql: `SELECT
  employee_id,
  first_name || ' ' || last_name AS full_name,
  job_title,
  salary
FROM Employees
WHERE employment_status = 'Active'
ORDER BY salary DESC
LIMIT 5;`,
            requireOrder: true,
            hints: [
              "Filter WHERE employment_status = 'Active'.",
              'Order by salary DESC.',
              'Restrict output with LIMIT 5.',
            ],
            syntaxNotes: 'LIMIT executes after ORDER BY.',
          },
        ],
      },
      {
        id: 'w1d5',
        weekNumber: 1,
        dayNumber: 5,
        title: 'Week 1 Retention Checkpoint',
        database: 'MarketingDB',
        focusSummary: 'Apply SELECT, WHERE, sorting, and filtering on MarketingDB.',
        mappedLessonIds: ['les_1_1', 'les_1_2', 'les_1_3'],
        quickConceptNotes: [
          'Clause execution order: FROM -> WHERE -> SELECT -> DISTINCT -> ORDER BY -> LIMIT.',
          'Always inspect column names before writing queries.',
        ],
        isWeeklyAssessment: true,
        timeLimitMinutes: 20,
        practicalExample: {
          title: 'Active Q1 Campaigns',
          scenario: 'Inspect North America and Global campaigns ordered by budget.',
          sql: `SELECT campaign_id, campaign_name, target_region, budget
FROM Campaigns
WHERE target_region IN ('North America', 'Global')
ORDER BY budget DESC;`,
          takeaway: 'Clean filtering + sorting answers 80% of ad-hoc stakeholder requests.',
        },
        tasks: [
          {
            id: 't_w1d5_1',
            dayId: 'w1d5',
            title: 'Enterprise Deals Above $20k',
            kind: 'assessment',
            database: 'MarketingDB',
            difficulty: 'Beginner',
            relevantTables: ['Conversions'],
            concepts: ['SELECT', 'WHERE', 'ORDER BY'],
            prompt:
              'From Conversions, return conversion_id, lead_id, conversion_date, deal_value, plan_tier where plan_tier = "Enterprise" AND deal_value >= 20000, ordered by deal_value DESC.',
            expectedColumns: ['conversion_id', 'lead_id', 'conversion_date', 'deal_value', 'plan_tier'],
            solutionSql: `SELECT
  conversion_id,
  lead_id,
  conversion_date,
  deal_value,
  plan_tier
FROM Conversions
WHERE plan_tier = 'Enterprise'
  AND deal_value >= 20000
ORDER BY deal_value DESC;`,
            requireOrder: true,
            hints: [
              "Filter plan_tier = 'Enterprise' AND deal_value >= 20000.",
              'Select all 5 requested columns from Conversions.',
              'Order by deal_value DESC.',
            ],
            syntaxNotes: 'Exact string casing matters in SQLite equality comparisons.',
          },
          {
            id: 't_w1d5_2',
            dayId: 'w1d5',
            title: 'Highest-Click AdSpend Months',
            kind: 'assessment',
            database: 'MarketingDB',
            difficulty: 'Beginner',
            relevantTables: ['AdSpend'],
            concepts: ['SELECT', 'WHERE', 'ORDER BY', 'LIMIT'],
            prompt:
              'From AdSpend, return campaign_id, spend_month, amount_spent, clicks, and ROUND(amount_spent * 1.0 / clicks, 2) AS cpc for rows with clicks >= 2000, ordered by cpc ASC LIMIT 5.',
            expectedColumns: ['campaign_id', 'spend_month', 'amount_spent', 'clicks', 'cpc'],
            solutionSql: `SELECT
  campaign_id,
  spend_month,
  amount_spent,
  clicks,
  ROUND(amount_spent * 1.0 / clicks, 2) AS cpc
FROM AdSpend
WHERE clicks >= 2000
ORDER BY cpc ASC
LIMIT 5;`,
            requireOrder: true,
            hints: [
              'Multiply amount_spent * 1.0 before dividing by clicks so SQLite avoids integer division.',
              'Filter clicks >= 2000.',
              'Order by cpc ASC LIMIT 5.',
            ],
            syntaxNotes: 'Multiplying by 1.0 prevents integer truncation in SQLite.',
          },
        ],
      },
    ],
  },
  {
    id: 'week_2',
    weekNumber: 2,
    title: 'Aggregations & Business Grouping',
    subtitle: 'COUNT, SUM, AVG, GROUP BY, HAVING & CASE WHEN',
    days: [
      {
        id: 'w2d1',
        weekNumber: 2,
        dayNumber: 6,
        title: 'Aggregate KPIs & COUNT(DISTINCT)',
        database: 'SalesDB',
        focusSummary: 'Compute company-wide KPIs and unique entity counts.',
        mappedLessonIds: ['les_2_1'],
        quickConceptNotes: [
          'COUNT(*) counts all rows including NULLs; COUNT(col) skips NULLs.',
          'COUNT(DISTINCT col) prevents double-counting when one entity appears on multiple rows.',
          'Aggregate functions collapse rows into a single summary row unless paired with GROUP BY.',
        ],
        practicalExample: {
          title: 'Paid Payments Summary',
          scenario: 'Summarize total Paid transactions, distinct orders paid, and average ticket.',
          sql: `SELECT
  COUNT(*) AS payment_count,
  COUNT(DISTINCT order_id) AS unique_orders,
  ROUND(SUM(amount), 2) AS total_paid,
  ROUND(AVG(amount), 2) AS avg_payment
FROM Payments
WHERE payment_status = 'Paid';`,
          takeaway: 'Always filter status before summarizing payment volume.',
        },
        tasks: [
          {
            id: 't_w2d1_1',
            dayId: 'w2d1',
            title: 'Fulfilled Order KPIs',
            kind: 'drill',
            database: 'SalesDB',
            difficulty: 'Beginner',
            relevantTables: ['Orders'],
            concepts: ['Aggregate'],
            prompt:
              'For Orders with status IN ("Completed", "Shipped"), return order_count, unique_customers (COUNT DISTINCT customer_id), and ROUND(AVG(discount_pct), 2) AS avg_discount_pct.',
            expectedColumns: ['order_count', 'unique_customers', 'avg_discount_pct'],
            solutionSql: `SELECT
  COUNT(*) AS order_count,
  COUNT(DISTINCT customer_id) AS unique_customers,
  ROUND(AVG(discount_pct), 2) AS avg_discount_pct
FROM Orders
WHERE status IN ('Completed', 'Shipped');`,
            hints: [
              'Filter WHERE status IN (\'Completed\', \'Shipped\').',
              'Use COUNT(*) and COUNT(DISTINCT customer_id).',
              'Compute ROUND(AVG(discount_pct), 2) AS avg_discount_pct.',
            ],
            syntaxNotes: 'COUNT(DISTINCT customer_id) counts repeat buyers once.',
          },
          {
            id: 't_w2d1_2',
            dayId: 'w2d1',
            title: 'Paid vs Non-Paid Revenue Count',
            kind: 'business',
            database: 'SalesDB',
            difficulty: 'Beginner',
            relevantTables: ['Payments'],
            concepts: ['Aggregate', 'GROUP BY'],
            prompt:
              'Group Payments by payment_status and return payment_status, tx_count, and ROUND(SUM(amount), 2) AS total_amount ordered by total_amount DESC.',
            expectedColumns: ['payment_status', 'tx_count', 'total_amount'],
            solutionSql: `SELECT
  payment_status,
  COUNT(*) AS tx_count,
  ROUND(SUM(amount), 2) AS total_amount
FROM Payments
GROUP BY payment_status
ORDER BY total_amount DESC;`,
            requireOrder: true,
            hints: [
              'Group by payment_status.',
              'Use COUNT(*) AS tx_count and ROUND(SUM(amount), 2) AS total_amount.',
              'Order by total_amount DESC.',
            ],
            syntaxNotes: 'Every non-aggregated column in SELECT must appear in GROUP BY.',
          },
        ],
      },
      {
        id: 'w2d2',
        weekNumber: 2,
        dayNumber: 7,
        title: 'GROUP BY Multi-Dimensional Breakdown',
        database: 'MarketingDB',
        focusSummary: 'Slice metrics by multiple dimensions and compute CTR & CPC.',
        mappedLessonIds: ['les_2_2'],
        quickConceptNotes: [
          'GROUP BY col1, col2 creates one summary row per unique (col1, col2) pair.',
          'Compute weighted ratios like SUM(clicks) * 100.0 / SUM(impressions), never AVG(daily_ctr).',
        ],
        practicalExample: {
          title: 'Monthly AdSpend Totals',
          scenario: 'Roll up total spend, impressions, and clicks by month.',
          sql: `SELECT
  spend_month,
  ROUND(SUM(amount_spent), 2) AS total_spend,
  SUM(clicks) AS total_clicks,
  ROUND(SUM(clicks) * 100.0 / SUM(impressions), 2) AS ctr_pct
FROM AdSpend
GROUP BY spend_month
ORDER BY spend_month;`,
          takeaway: 'Aggregated ratios must sum numerators and denominators separately.',
        },
        tasks: [
          {
            id: 't_w2d2_1',
            dayId: 'w2d2',
            title: 'Lead Funnel by Company Size & Status',
            kind: 'syntax',
            database: 'MarketingDB',
            difficulty: 'Intermediate',
            relevantTables: ['Leads'],
            concepts: ['GROUP BY', 'Aggregate', 'ORDER BY'],
            prompt:
              'From Leads, return company_size, lead_status, and COUNT(*) AS lead_count grouped by company_size, lead_status, ordered by company_size, lead_count DESC.',
            expectedColumns: ['company_size', 'lead_status', 'lead_count'],
            solutionSql: `SELECT
  company_size,
  lead_status,
  COUNT(*) AS lead_count
FROM Leads
GROUP BY company_size, lead_status
ORDER BY company_size, lead_count DESC;`,
            requireOrder: true,
            hints: [
              'Include both company_size and lead_status in GROUP BY.',
              'Count rows with COUNT(*) AS lead_count.',
              'Order by company_size, lead_count DESC.',
            ],
            syntaxNotes: 'Multi-column GROUP BY builds cross-tab summary rows.',
          },
          {
            id: 't_w2d2_2',
            dayId: 'w2d2',
            title: 'Campaign Spend & Click Efficiency',
            kind: 'business',
            database: 'MarketingDB',
            difficulty: 'Intermediate',
            relevantTables: ['AdSpend'],
            concepts: ['GROUP BY', 'Aggregate'],
            prompt:
              'Aggregate AdSpend by campaign_id returning campaign_id, total_spend, total_clicks, and ROUND(SUM(amount_spent) * 1.0 / SUM(clicks), 2) AS avg_cpc ordered by total_spend DESC.',
            expectedColumns: ['campaign_id', 'total_spend', 'total_clicks', 'avg_cpc'],
            solutionSql: `SELECT
  campaign_id,
  ROUND(SUM(amount_spent), 2) AS total_spend,
  SUM(clicks) AS total_clicks,
  ROUND(SUM(amount_spent) * 1.0 / SUM(clicks), 2) AS avg_cpc
FROM AdSpend
GROUP BY campaign_id
ORDER BY total_spend DESC;`,
            requireOrder: true,
            hints: [
              'Group by campaign_id.',
              'Compute weighted CPC as SUM(amount_spent) * 1.0 / SUM(clicks).',
              'Sort descending by total_spend.',
            ],
            syntaxNotes: 'Never average pre-computed row ratios when weighting matters.',
          },
        ],
      },
      {
        id: 'w2d3',
        weekNumber: 2,
        dayNumber: 8,
        title: 'HAVING vs WHERE Filtering',
        database: 'SalesDB',
        focusSummary: 'Distinguish pre-aggregation row filters (WHERE) from post-aggregation group filters (HAVING).',
        mappedLessonIds: ['les_2_2'],
        quickConceptNotes: [
          'WHERE filters individual rows BEFORE GROUP BY runs.',
          'HAVING filters aggregated groups AFTER GROUP BY runs.',
          'Put non-aggregate filters in WHERE so SQLite processes fewer rows.',
        ],
        practicalExample: {
          title: 'Repeat Buyers (>= 2 Completed Orders)',
          scenario: 'Find customers with at least 2 Completed orders.',
          sql: `SELECT customer_id, COUNT(*) AS completed_orders
FROM Orders
WHERE status = 'Completed'
GROUP BY customer_id
HAVING COUNT(*) >= 2
ORDER BY completed_orders DESC, customer_id;`,
          takeaway: 'WHERE narrows to Completed rows; HAVING retains groups with COUNT(*) >= 2.',
        },
        tasks: [
          {
            id: 't_w2d3_1',
            dayId: 'w2d3',
            title: 'High-Spend Payment Methods',
            kind: 'drill',
            database: 'SalesDB',
            difficulty: 'Intermediate',
            relevantTables: ['Payments'],
            concepts: ['GROUP BY', 'HAVING', 'Aggregate'],
            prompt:
              'For Paid payments only, group by payment_method and return payment_method, tx_count, ROUND(SUM(amount), 2) AS total_paid keeping only methods with SUM(amount) >= 10000, ordered by total_paid DESC.',
            expectedColumns: ['payment_method', 'tx_count', 'total_paid'],
            solutionSql: `SELECT
  payment_method,
  COUNT(*) AS tx_count,
  ROUND(SUM(amount), 2) AS total_paid
FROM Payments
WHERE payment_status = 'Paid'
GROUP BY payment_method
HAVING SUM(amount) >= 10000
ORDER BY total_paid DESC;`,
            requireOrder: true,
            hints: [
              "Filter payment_status = 'Paid' in WHERE.",
              'Group by payment_method.',
              'Add HAVING SUM(amount) >= 10000.',
            ],
            syntaxNotes: 'HAVING conditions use aggregate expressions like SUM(amount).',
          },
          {
            id: 't_w2d3_2',
            dayId: 'w2d3',
            title: 'Countries with Multiple Customers',
            kind: 'mixed',
            database: 'SalesDB',
            difficulty: 'Intermediate',
            relevantTables: ['Customers'],
            concepts: ['GROUP BY', 'HAVING'],
            prompt:
              'Return country and COUNT(*) AS customer_count for countries that have at least 2 customers in Customers, ordered by customer_count DESC, country ASC.',
            expectedColumns: ['country', 'customer_count'],
            solutionSql: `SELECT
  country,
  COUNT(*) AS customer_count
FROM Customers
GROUP BY country
HAVING COUNT(*) >= 2
ORDER BY customer_count DESC, country ASC;`,
            requireOrder: true,
            hints: [
              'Group Customers by country.',
              'Use HAVING COUNT(*) >= 2.',
              'Order by customer_count DESC, country ASC.',
            ],
            syntaxNotes: 'Secondary ORDER BY country ASC breaks ties cleanly.',
          },
        ],
      },
      {
        id: 'w2d4',
        weekNumber: 2,
        dayNumber: 9,
        title: 'Conditional Bucketing with CASE WHEN',
        database: 'HRDB',
        focusSummary: 'Create compensation bands and conditional pivot counts using CASE WHEN.',
        mappedLessonIds: ['les_2_3'],
        quickConceptNotes: [
          'CASE WHEN cond THEN val ... ELSE fallback END evaluates top-to-bottom and stops at the first match.',
          'SUM(CASE WHEN cond THEN 1 ELSE 0 END) counts matching rows inside a GROUP BY.',
        ],
        practicalExample: {
          title: 'Salary Band Distribution',
          scenario: 'Bucket Active employees into Executive (>=150k), Mid-Senior (100k-149k), and Core (<100k).',
          sql: `SELECT
  CASE
    WHEN salary >= 150000 THEN 'Executive'
    WHEN salary >= 100000 THEN 'Mid-Senior'
    ELSE 'Core'
  END AS salary_band,
  COUNT(*) AS headcount
FROM Employees
WHERE employment_status = 'Active'
GROUP BY salary_band
ORDER BY headcount DESC;`,
          takeaway: 'Ordering branches from highest threshold downward keeps CASE conditions concise.',
        },
        tasks: [
          {
            id: 't_w2d4_1',
            dayId: 'w2d4',
            title: 'Product Price Tiers',
            kind: 'syntax',
            database: 'SalesDB',
            difficulty: 'Intermediate',
            relevantTables: ['Products'],
            concepts: ['CASE WHEN', 'GROUP BY'],
            prompt:
              'Classify Products into price_tier ("Premium" if unit_price >= 1000, "Mid-Tier" if >= 400, else "Accessory") and return price_tier and COUNT(*) AS product_count, ordered by product_count DESC.',
            expectedColumns: ['price_tier', 'product_count'],
            solutionSql: `SELECT
  CASE
    WHEN unit_price >= 1000 THEN 'Premium'
    WHEN unit_price >= 400 THEN 'Mid-Tier'
    ELSE 'Accessory'
  END AS price_tier,
  COUNT(*) AS product_count
FROM Products
GROUP BY price_tier
ORDER BY product_count DESC;`,
            requireOrder: true,
            hints: [
              'Write CASE WHEN unit_price >= 1000 THEN ... END AS price_tier.',
              'Group by price_tier.',
              'Order by product_count DESC.',
            ],
            syntaxNotes: 'SQLite allows grouping by the SELECT alias of a CASE expression.',
          },
          {
            id: 't_w2d4_2',
            dayId: 'w2d4',
            title: 'Lead Conversion Pivot by Company Size',
            kind: 'business',
            database: 'MarketingDB',
            difficulty: 'Intermediate',
            relevantTables: ['Leads'],
            concepts: ['CASE WHEN', 'GROUP BY', 'Aggregate'],
            prompt:
              'For Leads, group by company_size and return company_size, total_leads, converted_leads (SUM CASE WHEN lead_status = "Converted" THEN 1 ELSE 0 END), and ROUND(converted_leads * 100.0 / COUNT(*), 1) AS conversion_rate_pct ordered by conversion_rate_pct DESC.',
            expectedColumns: ['company_size', 'total_leads', 'converted_leads', 'conversion_rate_pct'],
            solutionSql: `SELECT
  company_size,
  COUNT(*) AS total_leads,
  SUM(CASE WHEN lead_status = 'Converted' THEN 1 ELSE 0 END) AS converted_leads,
  ROUND(SUM(CASE WHEN lead_status = 'Converted' THEN 1 ELSE 0 END) * 100.0 / COUNT(*), 1) AS conversion_rate_pct
FROM Leads
GROUP BY company_size
ORDER BY conversion_rate_pct DESC;`,
            requireOrder: true,
            hints: [
              "Use SUM(CASE WHEN lead_status = 'Converted' THEN 1 ELSE 0 END).",
              'Divide by COUNT(*) after multiplying by 100.0.',
              'Order by conversion_rate_pct DESC.',
            ],
            syntaxNotes: 'Conditional aggregation turns row statuses into clean horizontal KPI columns.',
          },
        ],
      },
      {
        id: 'w2d5',
        weekNumber: 2,
        dayNumber: 10,
        title: 'Week 2 Retention & Aggregation Sprint',
        database: 'HRDB',
        focusSummary: 'Combine GROUP BY, HAVING, and CASE WHEN on HR metrics.',
        mappedLessonIds: ['les_2_1', 'les_2_2', 'les_2_3'],
        quickConceptNotes: [
          'Always verify whether a filter applies per-row (WHERE) or per-group (HAVING).',
          'Guard division against zero with NULLIF(denom, 0).',
        ],
        isWeeklyAssessment: true,
        timeLimitMinutes: 20,
        practicalExample: {
          title: 'Remote vs Onsite Attendance Mix',
          scenario: 'Summarize average remote days and total PTO across Attendance.',
          sql: `SELECT
  work_month,
  COUNT(*) AS reported_employees,
  ROUND(AVG(days_remote), 1) AS avg_remote_days,
  SUM(pto_days) AS total_pto_days
FROM Attendance
GROUP BY work_month;`,
          takeaway: 'Summaries turn raw timesheets into actionable workforce benchmarks.',
        },
        tasks: [
          {
            id: 't_w2d5_1',
            dayId: 'w2d5',
            title: 'High-Salary Reason Audit',
            kind: 'assessment',
            database: 'HRDB',
            difficulty: 'Intermediate',
            relevantTables: ['SalaryHistory'],
            concepts: ['GROUP BY', 'Aggregate', 'HAVING'],
            prompt:
              'From SalaryHistory, group by change_reason and return change_reason, event_count, and ROUND(AVG(annual_salary), 2) AS avg_salary for reasons with COUNT(*) >= 3, ordered by avg_salary DESC.',
            expectedColumns: ['change_reason', 'event_count', 'avg_salary'],
            solutionSql: `SELECT
  change_reason,
  COUNT(*) AS event_count,
  ROUND(AVG(annual_salary), 2) AS avg_salary
FROM SalaryHistory
GROUP BY change_reason
HAVING COUNT(*) >= 3
ORDER BY avg_salary DESC;`,
            requireOrder: true,
            hints: [
              'Group SalaryHistory by change_reason.',
              'Use HAVING COUNT(*) >= 3.',
              'Order by avg_salary DESC.',
            ],
            syntaxNotes: 'HAVING filters groups after COUNT(*) is evaluated.',
          },
          {
            id: 't_w2d5_2',
            dayId: 'w2d5',
            title: 'Channel Spend Tier Summary',
            kind: 'assessment',
            database: 'SalesDB',
            difficulty: 'Intermediate',
            relevantTables: ['Orders'],
            concepts: ['GROUP BY', 'CASE WHEN'],
            prompt:
              'From Orders, group by sales_channel and return sales_channel, total_orders, discounted_orders (SUM CASE WHEN discount_pct > 0 THEN 1 ELSE 0 END), and cancelled_or_returned (SUM CASE WHEN status IN ("Cancelled", "Returned") THEN 1 ELSE 0 END) ordered by total_orders DESC.',
            expectedColumns: ['sales_channel', 'total_orders', 'discounted_orders', 'cancelled_or_returned'],
            solutionSql: `SELECT
  sales_channel,
  COUNT(*) AS total_orders,
  SUM(CASE WHEN discount_pct > 0 THEN 1 ELSE 0 END) AS discounted_orders,
  SUM(CASE WHEN status IN ('Cancelled', 'Returned') THEN 1 ELSE 0 END) AS cancelled_or_returned
FROM Orders
GROUP BY sales_channel
ORDER BY total_orders DESC;`,
            requireOrder: true,
            hints: [
              'Group Orders by sales_channel.',
              'Write two SUM(CASE WHEN ... THEN 1 ELSE 0 END) expressions.',
              'Order by total_orders DESC.',
            ],
            syntaxNotes: 'Multiple conditional SUMs let you build an executive scorecard in a single table scan.',
          },
        ],
      },
    ],
  },
  {
    id: 'week_3',
    weekNumber: 3,
    title: 'Relational Joins & Data Integrity',
    subtitle: 'INNER JOIN, LEFT JOIN, anti-joins, and self-joins',
    days: [
      {
        id: 'w3d1',
        weekNumber: 3,
        dayNumber: 11,
        title: 'INNER JOIN Across Fact & Dimension Tables',
        database: 'SalesDB',
        focusSummary: 'Combine normalized tables cleanly using explicit table aliases.',
        mappedLessonIds: ['les_3_1'],
        quickConceptNotes: [
          'Qualify every column with its table alias (e.g., o.order_id, c.country) to prevent ambiguous column errors.',
          'INNER JOIN returns only rows whose join key matches in both tables.',
        ],
        practicalExample: {
          title: 'Revenue by Customer Country',
          scenario: 'Join Orders, Customers, and OrderDetails for fulfilled orders.',
          sql: `SELECT
  c.country,
  COUNT(DISTINCT o.order_id) AS orders,
  ROUND(SUM(od.quantity * od.unit_price), 2) AS gross_revenue
FROM Orders o
JOIN Customers c ON o.customer_id = c.customer_id
JOIN OrderDetails od ON o.order_id = od.order_id
WHERE o.status IN ('Completed', 'Shipped')
GROUP BY c.country
ORDER BY gross_revenue DESC;`,
          takeaway: 'COUNT(DISTINCT o.order_id) prevents line-item grain from inflating order counts.',
        },
        tasks: [
          {
            id: 't_w3d1_1',
            dayId: 'w3d1',
            title: 'Top Products by Gross Revenue',
            kind: 'drill',
            database: 'SalesDB',
            difficulty: 'Intermediate',
            relevantTables: ['Products', 'OrderDetails', 'Orders'],
            concepts: ['JOIN', 'GROUP BY', 'ORDER BY'],
            prompt:
              'Join OrderDetails, Orders, and Products for Completed and Shipped orders. Return product_name, SUM(quantity) AS units_sold, and ROUND(SUM(od.quantity * od.unit_price), 2) AS revenue ordered by revenue DESC LIMIT 5.',
            expectedColumns: ['product_name', 'units_sold', 'revenue'],
            solutionSql: `SELECT
  p.product_name,
  SUM(od.quantity) AS units_sold,
  ROUND(SUM(od.quantity * od.unit_price), 2) AS revenue
FROM OrderDetails od
JOIN Orders o ON od.order_id = o.order_id
JOIN Products p ON od.product_id = p.product_id
WHERE o.status IN ('Completed', 'Shipped')
GROUP BY p.product_name
ORDER BY revenue DESC
LIMIT 5;`,
            requireOrder: true,
            hints: [
              'Join OrderDetails od -> Orders o and OrderDetails od -> Products p.',
              'Use od.unit_price when calculating line revenue.',
              'Group by p.product_name, order by revenue DESC, LIMIT 5.',
            ],
            syntaxNotes: 'Use od.unit_price (transaction price) rather than catalog price when auditing historical orders.',
          },
          {
            id: 't_w3d1_2',
            dayId: 'w3d1',
            title: 'Revenue by Customer Segment',
            kind: 'business',
            database: 'SalesDB',
            difficulty: 'Intermediate',
            relevantTables: ['Customers', 'Orders', 'OrderDetails'],
            concepts: ['JOIN', 'GROUP BY', 'Aggregate'],
            prompt:
              'Across Completed and Shipped orders, compute segment, COUNT(DISTINCT o.order_id) AS order_count, and ROUND(SUM(od.quantity * od.unit_price), 2) AS gross_revenue ordered by gross_revenue DESC.',
            expectedColumns: ['segment', 'order_count', 'gross_revenue'],
            solutionSql: `SELECT
  c.segment,
  COUNT(DISTINCT o.order_id) AS order_count,
  ROUND(SUM(od.quantity * od.unit_price), 2) AS gross_revenue
FROM Orders o
JOIN Customers c ON o.customer_id = c.customer_id
JOIN OrderDetails od ON o.order_id = od.order_id
WHERE o.status IN ('Completed', 'Shipped')
GROUP BY c.segment
ORDER BY gross_revenue DESC;`,
            requireOrder: true,
            hints: [
              'Use COUNT(DISTINCT o.order_id) because OrderDetails has multiple lines per order.',
              'Filter o.status IN (\'Completed\', \'Shipped\').',
              'Group by c.segment and order by gross_revenue DESC.',
            ],
            syntaxNotes: 'Watch join grain: 1 order -> N OrderDetails rows.',
          },
        ],
      },
      {
        id: 'w3d2',
        weekNumber: 3,
        dayNumber: 12,
        title: 'LEFT JOIN & Orphan / Unmatched Audits',
        database: 'SalesDB',
        focusSummary: 'Preserve all rows from the primary entity and catch zero-activity records.',
        mappedLessonIds: ['les_3_2'],
        quickConceptNotes: [
          'LEFT JOIN keeps every row from the left table even when no matching row exists on the right.',
          'Putting a right-table filter in WHERE (e.g. WHERE o.status = "Completed") silently converts a LEFT JOIN into an INNER JOIN — put right-table criteria in ON instead.',
        ],
        practicalExample: {
          title: 'All Customers Including Zero-Order Signups',
          scenario: 'Count orders per customer without dropping customers who never ordered.',
          sql: `SELECT
  c.customer_id,
  c.first_name || ' ' || c.last_name AS full_name,
  COUNT(o.order_id) AS order_count
FROM Customers c
LEFT JOIN Orders o ON c.customer_id = o.customer_id
GROUP BY c.customer_id, full_name
ORDER BY order_count ASC, c.customer_id;`,
          takeaway: 'COUNT(o.order_id) returns 0 for unmatched rows, whereas COUNT(*) returns 1.',
        },
        tasks: [
          {
            id: 't_w3d2_1',
            dayId: 'w3d2',
            title: 'Employees Missing Attendance Logs',
            kind: 'drill',
            database: 'HRDB',
            difficulty: 'Intermediate',
            relevantTables: ['Employees', 'Attendance'],
            concepts: ['LEFT JOIN', 'NULL'],
            prompt:
              'Return employee_id, first_name || " " || last_name AS full_name, and job_title for Employees who have no row in Attendance, ordered by employee_id.',
            expectedColumns: ['employee_id', 'full_name', 'job_title'],
            solutionSql: `SELECT
  e.employee_id,
  e.first_name || ' ' || e.last_name AS full_name,
  e.job_title
FROM Employees e
LEFT JOIN Attendance a ON e.employee_id = a.employee_id
WHERE a.attendance_id IS NULL
ORDER BY e.employee_id;`,
            requireOrder: true,
            hints: [
              'Start FROM Employees e and LEFT JOIN Attendance a.',
              'Filter WHERE a.attendance_id IS NULL.',
              'Order by e.employee_id.',
            ],
            syntaxNotes: 'Anti-join pattern: LEFT JOIN + right_pk IS NULL.',
          },
          {
            id: 't_w3d2_2',
            dayId: 'w3d2',
            title: 'All Leads & Deal Value (Preserving Unconverted)',
            kind: 'business',
            database: 'MarketingDB',
            difficulty: 'Intermediate',
            relevantTables: ['Leads', 'Conversions'],
            concepts: ['LEFT JOIN', 'GROUP BY'],
            prompt:
              'Group by company_size using Leads LEFT JOIN Conversions. Return company_size, COUNT(l.lead_id) AS total_leads, COUNT(cv.conversion_id) AS conversions, and ROUND(COALESCE(SUM(cv.deal_value), 0), 2) AS total_deal_value ordered by total_deal_value DESC.',
            expectedColumns: ['company_size', 'total_leads', 'conversions', 'total_deal_value'],
            solutionSql: `SELECT
  l.company_size,
  COUNT(l.lead_id) AS total_leads,
  COUNT(cv.conversion_id) AS conversions,
  ROUND(COALESCE(SUM(cv.deal_value), 0), 2) AS total_deal_value
FROM Leads l
LEFT JOIN Conversions cv ON l.lead_id = cv.lead_id
GROUP BY l.company_size
ORDER BY total_deal_value DESC;`,
            requireOrder: true,
            hints: [
              'LEFT JOIN Conversions cv ON l.lead_id = cv.lead_id.',
              'COUNT(cv.conversion_id) ignores NULLs.',
              'Wrap SUM(cv.deal_value) in COALESCE(..., 0).',
            ],
            syntaxNotes: 'COALESCE prevents NULL totals when a segment has zero conversions.',
          },
        ],
      },
      {
        id: 'w3d3',
        weekNumber: 3,
        dayNumber: 13,
        title: 'Self-Joins & Organizational Hierarchies',
        database: 'HRDB',
        focusSummary: 'Join a table to itself with distinct aliases to resolve manager chains.',
        mappedLessonIds: ['les_3_3'],
        quickConceptNotes: [
          'Self-joins require distinct table aliases (e.g., Employees e and Employees m).',
          'Use LEFT JOIN for the manager side so executives with manager_id IS NULL remain visible.',
        ],
        practicalExample: {
          title: 'Manager Direct-Report Headcounts',
          scenario: 'Count how many direct reports each manager supervises.',
          sql: `SELECT
  m.first_name || ' ' || m.last_name AS manager_name,
  m.job_title,
  COUNT(e.employee_id) AS direct_reports
FROM Employees m
JOIN Employees e ON e.manager_id = m.employee_id
GROUP BY m.employee_id, manager_name, m.job_title
ORDER BY direct_reports DESC;`,
          takeaway: 'Flipping the alias perspective makes manager-level rollups effortless.',
        },
        tasks: [
          {
            id: 't_w3d3_1',
            dayId: 'w3d3',
            title: 'Senior Reports & Manager Salary Comparison',
            kind: 'mixed',
            database: 'HRDB',
            difficulty: 'Intermediate',
            relevantTables: ['Employees'],
            concepts: ['JOIN', 'WHERE'],
            prompt:
              'Self-join Employees e to manager Employees m to return employee_name, employee_salary, manager_name, and manager_salary for direct reports earning at least 115000, ordered by employee_salary DESC.',
            expectedColumns: ['employee_name', 'employee_salary', 'manager_name', 'manager_salary'],
            solutionSql: `SELECT
  e.first_name || ' ' || e.last_name AS employee_name,
  e.salary AS employee_salary,
  m.first_name || ' ' || m.last_name AS manager_name,
  m.salary AS manager_salary
FROM Employees e
JOIN Employees m ON e.manager_id = m.employee_id
WHERE e.salary >= 115000
ORDER BY e.salary DESC;`,
            requireOrder: true,
            hints: [
              'Join Employees e INNER JOIN Employees m ON e.manager_id = m.employee_id.',
              'Filter WHERE e.salary >= 115000.',
              'Select all 4 aliased columns and order by e.salary DESC.',
            ],
            syntaxNotes: 'Self-joins require distinct table aliases (e and m) so every column reference is unambiguous.',
          },
          {
            id: 't_w3d3_2',
            dayId: 'w3d3',
            title: 'Department Headcount & Remote Ratio',
            kind: 'business',
            database: 'HRDB',
            difficulty: 'Intermediate',
            relevantTables: ['Departments', 'Employees', 'Attendance'],
            concepts: ['JOIN', 'GROUP BY', 'Aggregate'],
            prompt:
              'Join Departments, Employees, and Attendance for work_month = "2025-03". Return department_name, COUNT(*) AS logs, SUM(days_remote) AS total_remote, and SUM(days_present + days_remote) AS total_worked_days ordered by total_remote DESC.',
            expectedColumns: ['department_name', 'logs', 'total_remote', 'total_worked_days'],
            solutionSql: `SELECT
  d.department_name,
  COUNT(*) AS logs,
  SUM(a.days_remote) AS total_remote,
  SUM(a.days_present + a.days_remote) AS total_worked_days
FROM Attendance a
JOIN Employees e ON a.employee_id = e.employee_id
JOIN Departments d ON e.department_id = d.department_id
WHERE a.work_month = '2025-03'
GROUP BY d.department_name
ORDER BY total_remote DESC;`,
            requireOrder: true,
            hints: [
              'Start from Attendance a -> Employees e -> Departments d.',
              "Filter a.work_month = '2025-03'.",
              'Group by d.department_name and order by total_remote DESC.',
            ],
            syntaxNotes: 'Always start from the granular fact table (Attendance) and join upward to dimensions.',
          },
        ],
      },
      {
        id: 'w3d4',
        weekNumber: 3,
        dayNumber: 14,
        title: 'Multi-Table Joins & Grain Safety',
        database: 'MarketingDB',
        focusSummary: 'Combine 3–4 tables safely without creating fan-out multiplication.',
        mappedLessonIds: ['les_3_1', 'les_3_2'],
        quickConceptNotes: [
          'Joining two independent child tables of the same parent (like AdSpend and Leads onto Campaigns) causes Cartesian row multiplication!',
          'Safe multi-table joins follow a single star/snowflake chain (Conversions -> Leads -> Campaigns -> Channels).',
        ],
        practicalExample: {
          title: 'Channel Conversion Pipeline',
          scenario: 'Trace Conversions up to Campaigns and Channels (strictly many-to-one upward).',
          sql: `SELECT
  ch.channel_name,
  COUNT(cv.conversion_id) AS total_deals,
  ROUND(SUM(cv.deal_value), 2) AS total_pipeline_won
FROM Conversions cv
JOIN Leads l ON cv.lead_id = l.lead_id
JOIN Campaigns c ON l.campaign_id = c.campaign_id
JOIN Channels ch ON c.channel_id = ch.channel_id
GROUP BY ch.channel_name
ORDER BY total_pipeline_won DESC;`,
          takeaway: 'Joining child -> parent -> grandparent preserves 1-to-1 grain with zero duplication.',
        },
        tasks: [
          {
            id: 't_w3d4_1',
            dayId: 'w3d4',
            title: 'Channel Ad Spend Breakdown',
            kind: 'drill',
            database: 'MarketingDB',
            difficulty: 'Intermediate',
            relevantTables: ['Channels', 'Campaigns', 'AdSpend'],
            concepts: ['JOIN', 'GROUP BY'],
            prompt:
              'Join AdSpend -> Campaigns -> Channels. Return channel_name, ROUND(SUM(amount_spent), 2) AS total_spend, and SUM(impressions) AS total_impressions ordered by total_spend DESC.',
            expectedColumns: ['channel_name', 'total_spend', 'total_impressions'],
            solutionSql: `SELECT
  ch.channel_name,
  ROUND(SUM(a.amount_spent), 2) AS total_spend,
  SUM(a.impressions) AS total_impressions
FROM AdSpend a
JOIN Campaigns c ON a.campaign_id = c.campaign_id
JOIN Channels ch ON c.channel_id = ch.channel_id
GROUP BY ch.channel_name
ORDER BY total_spend DESC;`,
            requireOrder: true,
            hints: [
              'Join AdSpend a -> Campaigns c -> Channels ch.',
              'Group by ch.channel_name.',
              'Order by total_spend DESC.',
            ],
            syntaxNotes: 'AdSpend -> Campaigns -> Channels is strictly many-to-one at each hop.',
          },
          {
            id: 't_w3d4_2',
            dayId: 'w3d4',
            title: 'Order vs Payment Reconciliation',
            kind: 'business',
            database: 'SalesDB',
            difficulty: 'Intermediate',
            relevantTables: ['Orders', 'Customers', 'Payments'],
            concepts: ['JOIN', 'WHERE', 'ORDER BY'],
            prompt:
              'Join Orders, Customers, and Payments to audit non-Paid payments. Return o.order_id, c.first_name || " " || c.last_name AS customer_name, o.status AS order_status, p.payment_status, p.amount ordered by o.order_id.',
            expectedColumns: ['order_id', 'customer_name', 'order_status', 'payment_status', 'amount'],
            solutionSql: `SELECT
  o.order_id,
  c.first_name || ' ' || c.last_name AS customer_name,
  o.status AS order_status,
  p.payment_status,
  p.amount
FROM Orders o
JOIN Customers c ON o.customer_id = c.customer_id
JOIN Payments p ON o.order_id = p.order_id
WHERE p.payment_status != 'Paid'
ORDER BY o.order_id;`,
            requireOrder: true,
            hints: [
              'Join Orders o, Customers c, and Payments p.',
              "Filter WHERE p.payment_status != 'Paid'.",
              'Order by o.order_id.',
            ],
            syntaxNotes: 'Reconciling order status against payment status catches fulfillment leaks.',
          },
        ],
      },
      {
        id: 'w3d5',
        weekNumber: 3,
        dayNumber: 15,
        title: 'Week 3 Join Mastery Checkpoint',
        database: 'SalesDB',
        focusSummary: 'Combine INNER JOIN, LEFT JOIN, and multi-table aggregations.',
        mappedLessonIds: ['les_3_1', 'les_3_2', 'les_3_3'],
        quickConceptNotes: [
          'Always verify row counts after a JOIN.',
          'Use LEFT JOIN + IS NULL for missing-record audits.',
        ],
        isWeeklyAssessment: true,
        timeLimitMinutes: 25,
        practicalExample: {
          title: 'Category Fulfilled Revenue Check',
          scenario: 'Summarize department and category revenue for Completed orders.',
          sql: `SELECT
  c.department,
  c.category_name,
  ROUND(SUM(od.quantity * od.unit_price), 2) AS revenue
FROM OrderDetails od
JOIN Orders o ON od.order_id = o.order_id
JOIN Products p ON od.product_id = p.product_id
JOIN Categories c ON p.category_id = c.category_id
WHERE o.status = 'Completed'
GROUP BY c.department, c.category_name
ORDER BY revenue DESC;`,
          takeaway: 'Consistent aliases make 4-table joins easy to scan and maintain.',
        },
        tasks: [
          {
            id: 't_w3d5_1',
            dayId: 'w3d5',
            title: 'Products & Total Units Ordered (All Products)',
            kind: 'assessment',
            database: 'SalesDB',
            difficulty: 'Intermediate',
            relevantTables: ['Products', 'OrderDetails'],
            concepts: ['LEFT JOIN', 'GROUP BY'],
            prompt:
              'Using Products LEFT JOIN OrderDetails, return product_id, product_name, and COALESCE(SUM(od.quantity), 0) AS total_units_ordered for every product, ordered by total_units_ordered DESC, product_id ASC.',
            expectedColumns: ['product_id', 'product_name', 'total_units_ordered'],
            solutionSql: `SELECT
  p.product_id,
  p.product_name,
  COALESCE(SUM(od.quantity), 0) AS total_units_ordered
FROM Products p
LEFT JOIN OrderDetails od ON p.product_id = od.product_id
GROUP BY p.product_id, p.product_name
ORDER BY total_units_ordered DESC, p.product_id ASC;`,
            requireOrder: true,
            hints: [
              'Start FROM Products p and LEFT JOIN OrderDetails od.',
              'Use COALESCE(SUM(od.quantity), 0).',
              'Group by p.product_id, p.product_name.',
            ],
            syntaxNotes: 'LEFT JOIN guarantees slow-moving or zero-sale SKUs still appear in inventory reports.',
          },
          {
            id: 't_w3d5_2',
            dayId: 'w3d5',
            title: 'City-Level Fulfilled Order Revenue',
            kind: 'assessment',
            database: 'SalesDB',
            difficulty: 'Intermediate',
            relevantTables: ['Customers', 'Orders', 'OrderDetails'],
            concepts: ['JOIN', 'GROUP BY', 'HAVING'],
            prompt:
              'For Completed and Shipped orders, group by city and country returning city, country, and ROUND(SUM(od.quantity * od.unit_price), 2) AS revenue keeping only cities with revenue >= 5000, ordered by revenue DESC.',
            expectedColumns: ['city', 'country', 'revenue'],
            solutionSql: `SELECT
  c.city,
  c.country,
  ROUND(SUM(od.quantity * od.unit_price), 2) AS revenue
FROM Customers c
JOIN Orders o ON c.customer_id = o.customer_id
JOIN OrderDetails od ON o.order_id = od.order_id
WHERE o.status IN ('Completed', 'Shipped')
GROUP BY c.city, c.country
HAVING SUM(od.quantity * od.unit_price) >= 5000
ORDER BY revenue DESC;`,
            requireOrder: true,
            hints: [
              'Join Customers c, Orders o, and OrderDetails od.',
              'Filter status in WHERE and revenue >= 5000 in HAVING.',
              'Order by revenue DESC.',
            ],
            syntaxNotes: 'Grouping by city + country avoids colliding city names across countries.',
          },
        ],
      },
    ],
  },
  {
    id: 'week_4',
    weekNumber: 4,
    title: 'CTEs, Subqueries & Set Operations',
    subtitle: 'WITH pipelines, EXISTS, scalar subqueries & UNION ALL',
    days: [
      {
        id: 'w4d1',
        weekNumber: 4,
        dayNumber: 16,
        title: 'Common Table Expressions (WITH)',
        database: 'SalesDB',
        focusSummary: 'Decompose complex queries into readable, grain-safe CTE blocks.',
        mappedLessonIds: ['les_4_1'],
        quickConceptNotes: [
          'WITH cte_name AS (...) defines a temporary named result set scoped to the query.',
          'Chain multiple CTEs separated by commas: WITH A AS (...), B AS (...) SELECT ...',
          'CTEs let you aggregate at a clean grain before joining.',
        ],
        practicalExample: {
          title: 'Order Totals CTE',
          scenario: 'Compute each order gross and net amount (after discount_pct) in a CTE.',
          sql: `WITH OrderTotals AS (
  SELECT
    o.order_id,
    o.status,
    ROUND(SUM(od.quantity * od.unit_price), 2) AS gross_total,
    ROUND(SUM(od.quantity * od.unit_price) * (1 - o.discount_pct / 100.0), 2) AS net_total
  FROM Orders o
  JOIN OrderDetails od ON o.order_id = od.order_id
  GROUP BY o.order_id, o.status, o.discount_pct
)
SELECT * FROM OrderTotals
ORDER BY net_total DESC
LIMIT 6;`,
          takeaway: 'Separating line aggregation into OrderTotals simplifies downstream comparisons.',
        },
        tasks: [
          {
            id: 't_w4d1_1',
            dayId: 'w4d1',
            title: 'Customer Lifetime Orders & Net Spend CTE',
            kind: 'drill',
            database: 'SalesDB',
            difficulty: 'Intermediate',
            relevantTables: ['Customers', 'Orders', 'OrderDetails'],
            concepts: ['CTE', 'JOIN', 'GROUP BY'],
            prompt:
              'Use a CTE for Completed/Shipped order net totals (quantity * unit_price * (1 - discount_pct / 100.0)), then join Customers to return customer_id, full_name, orders_count, and ROUND(SUM(net_total), 2) AS lifetime_net_spend ordered by lifetime_net_spend DESC LIMIT 5.',
            expectedColumns: ['customer_id', 'full_name', 'orders_count', 'lifetime_net_spend'],
            solutionSql: `WITH OrderNet AS (
  SELECT
    o.order_id,
    o.customer_id,
    SUM(od.quantity * od.unit_price) * (1 - o.discount_pct / 100.0) AS net_total
  FROM Orders o
  JOIN OrderDetails od ON o.order_id = od.order_id
  WHERE o.status IN ('Completed', 'Shipped')
  GROUP BY o.order_id, o.customer_id, o.discount_pct
)
SELECT
  c.customer_id,
  c.first_name || ' ' || c.last_name AS full_name,
  COUNT(n.order_id) AS orders_count,
  ROUND(SUM(n.net_total), 2) AS lifetime_net_spend
FROM Customers c
JOIN OrderNet n ON c.customer_id = n.customer_id
GROUP BY c.customer_id, full_name
ORDER BY lifetime_net_spend DESC
LIMIT 5;`,
            requireOrder: true,
            hints: [
              'First CTE aggregates OrderDetails per order_id and applies (1 - discount_pct / 100.0).',
              'Join Customers c to OrderNet n.',
              'Group by customer_id and full_name, sort DESC LIMIT 5.',
            ],
            syntaxNotes: 'Order-level discount_pct is safest applied after summing order lines.',
          },
          {
            id: 't_w4d1_2',
            dayId: 'w4d1',
            title: 'Campaign Spend vs Budget Utilization CTE',
            kind: 'business',
            database: 'MarketingDB',
            difficulty: 'Intermediate',
            relevantTables: ['Campaigns', 'AdSpend'],
            concepts: ['CTE', 'LEFT JOIN'],
            prompt:
              'Using a CTE that sums amount_spent by campaign_id, join Campaigns to return campaign_name, budget, total_spent, and ROUND(total_spent * 100.0 / budget, 1) AS budget_used_pct ordered by budget_used_pct DESC.',
            expectedColumns: ['campaign_name', 'budget', 'total_spent', 'budget_used_pct'],
            solutionSql: `WITH SpendSum AS (
  SELECT campaign_id, ROUND(SUM(amount_spent), 2) AS total_spent
  FROM AdSpend
  GROUP BY campaign_id
)
SELECT
  c.campaign_name,
  c.budget,
  COALESCE(s.total_spent, 0) AS total_spent,
  ROUND(COALESCE(s.total_spent, 0) * 100.0 / c.budget, 1) AS budget_used_pct
FROM Campaigns c
LEFT JOIN SpendSum s ON c.campaign_id = s.campaign_id
ORDER BY budget_used_pct DESC;`,
            requireOrder: true,
            hints: [
              'Pre-aggregate AdSpend by campaign_id in SpendSum.',
              'LEFT JOIN SpendSum onto Campaigns.',
              'Compute percentage using * 100.0 / c.budget.',
            ],
            syntaxNotes: 'Pre-aggregating in a CTE keeps the main query clean and readable.',
          },
        ],
      },
      {
        id: 'w4d2',
        weekNumber: 4,
        dayNumber: 17,
        title: 'Scalar Subqueries & EXISTS',
        database: 'HRDB',
        focusSummary: 'Compare rows against benchmarks and filter cleanly with EXISTS.',
        mappedLessonIds: ['les_4_2'],
        quickConceptNotes: [
          'A scalar subquery returns 1 row and 1 column, allowing comparisons like WHERE salary > (SELECT AVG(salary) FROM Employees).',
          'EXISTS stops scanning as soon as one matching child row is found.',
        ],
        practicalExample: {
          title: 'Employees With Recorded Raises',
          scenario: 'Use EXISTS to list employees who have at least one Promotion in SalaryHistory.',
          sql: `SELECT e.employee_id, e.first_name || ' ' || e.last_name AS full_name, e.salary
FROM Employees e
WHERE EXISTS (
  SELECT 1
  FROM SalaryHistory sh
  WHERE sh.employee_id = e.employee_id
    AND sh.change_reason = 'Promotion'
)
ORDER BY e.salary DESC;`,
          takeaway: 'EXISTS avoids duplicate rows even when multiple matching child rows exist.',
        },
        tasks: [
          {
            id: 't_w4d2_1',
            dayId: 'w4d2',
            title: 'Products Priced Above Category Average',
            kind: 'syntax',
            database: 'SalesDB',
            difficulty: 'Intermediate',
            relevantTables: ['Products', 'Categories'],
            concepts: ['Subquery', 'JOIN'],
            prompt:
              'Return product_id, product_name, category_id, and unit_price for Products whose unit_price is strictly greater than the average unit_price of their own category_id, ordered by product_id.',
            expectedColumns: ['product_id', 'product_name', 'category_id', 'unit_price'],
            solutionSql: `SELECT
  p.product_id,
  p.product_name,
  p.category_id,
  p.unit_price
FROM Products p
WHERE p.unit_price > (
  SELECT AVG(p2.unit_price)
  FROM Products p2
  WHERE p2.category_id = p.category_id
)
ORDER BY p.product_id;`,
            requireOrder: true,
            hints: [
              'Write a correlated subquery comparing p2.category_id = p.category_id.',
              'Filter p.unit_price > (SELECT AVG(p2.unit_price) ...).',
              'Order by p.product_id.',
            ],
            syntaxNotes: 'Correlated subqueries evaluate per outer row using the outer alias.',
          },
          {
            id: 't_w4d2_2',
            dayId: 'w4d2',
            title: 'Campaigns With Enterprise Conversions (EXISTS)',
            kind: 'business',
            database: 'MarketingDB',
            difficulty: 'Intermediate',
            relevantTables: ['Campaigns', 'Leads', 'Conversions'],
            concepts: ['Subquery', 'JOIN'],
            prompt:
              'Using EXISTS, return campaign_id and campaign_name for Campaigns that generated at least one Enterprise-tier conversion (plan_tier = "Enterprise"), ordered by campaign_id.',
            expectedColumns: ['campaign_id', 'campaign_name'],
            solutionSql: `SELECT
  c.campaign_id,
  c.campaign_name
FROM Campaigns c
WHERE EXISTS (
  SELECT 1
  FROM Leads l
  JOIN Conversions cv ON l.lead_id = cv.lead_id
  WHERE l.campaign_id = c.campaign_id
    AND cv.plan_tier = 'Enterprise'
)
ORDER BY c.campaign_id;`,
            requireOrder: true,
            hints: [
              'Inside EXISTS, join Leads l and Conversions cv.',
              "Correlate l.campaign_id = c.campaign_id AND cv.plan_tier = 'Enterprise'.",
              'Order by c.campaign_id.',
            ],
            syntaxNotes: 'EXISTS returns true/false without multiplying outer Campaigns rows.',
          },
        ],
      },
      {
        id: 'w4d3',
        weekNumber: 4,
        dayNumber: 18,
        title: 'Multi-CTE Pipelines & Grain Integrity',
        database: 'MarketingDB',
        focusSummary: 'Join multiple independent fact aggregations cleanly via CTEs.',
        mappedLessonIds: ['les_4_1'],
        quickConceptNotes: [
          'When combining Spend, Leads, and Conversions per campaign, aggregate each table in its own CTE at campaign_id grain first.',
          'Never join raw AdSpend directly to Leads on campaign_id.',
        ],
        practicalExample: {
          title: 'Channel Efficiency Rollup',
          scenario: 'Combine spend and lead counts cleanly at campaign level first.',
          sql: `WITH Spend AS (
  SELECT campaign_id, SUM(amount_spent) AS spend
  FROM AdSpend GROUP BY campaign_id
),
LeadStats AS (
  SELECT campaign_id, COUNT(*) AS leads
  FROM Leads GROUP BY campaign_id
)
SELECT
  c.campaign_name,
  COALESCE(s.spend, 0) AS spend,
  COALESCE(l.leads, 0) AS leads
FROM Campaigns c
LEFT JOIN Spend s ON c.campaign_id = s.campaign_id
LEFT JOIN LeadStats l ON c.campaign_id = l.campaign_id;`,
          takeaway: 'Two independent 1-row-per-campaign CTEs compose safely.',
        },
        tasks: [
          {
            id: 't_w4d3_1',
            dayId: 'w4d3',
            title: 'Campaign Cost Per Lead (CPL)',
            kind: 'business',
            database: 'MarketingDB',
            difficulty: 'Advanced',
            relevantTables: ['Campaigns', 'AdSpend', 'Leads'],
            concepts: ['CTE', 'LEFT JOIN', 'Aggregate'],
            prompt:
              'Use two CTEs (SpendByCampaign and LeadsByCampaign) to return campaign_name, total_spend, total_leads, and ROUND(total_spend * 1.0 / NULLIF(total_leads, 0), 2) AS cost_per_lead ordered by cost_per_lead ASC.',
            expectedColumns: ['campaign_name', 'total_spend', 'total_leads', 'cost_per_lead'],
            solutionSql: `WITH SpendByCampaign AS (
  SELECT campaign_id, ROUND(SUM(amount_spent), 2) AS total_spend
  FROM AdSpend
  GROUP BY campaign_id
),
LeadsByCampaign AS (
  SELECT campaign_id, COUNT(*) AS total_leads
  FROM Leads
  GROUP BY campaign_id
)
SELECT
  c.campaign_name,
  COALESCE(s.total_spend, 0) AS total_spend,
  COALESCE(l.total_leads, 0) AS total_leads,
  ROUND(COALESCE(s.total_spend, 0) * 1.0 / NULLIF(l.total_leads, 0), 2) AS cost_per_lead
FROM Campaigns c
LEFT JOIN SpendByCampaign s ON c.campaign_id = s.campaign_id
LEFT JOIN LeadsByCampaign l ON c.campaign_id = l.campaign_id
ORDER BY cost_per_lead ASC;`,
            requireOrder: true,
            hints: [
              'Create SpendByCampaign and LeadsByCampaign grouped by campaign_id.',
              'LEFT JOIN both CTEs onto Campaigns.',
              'Guard division by zero with NULLIF(..., 0).',
            ],
            syntaxNotes: 'Multi-CTE joins are a staple of analytics engineering.',
          },
          {
            id: 't_w4d3_2',
            dayId: 'w4d3',
            title: 'Department Salary vs Company Average',
            kind: 'mixed',
            database: 'HRDB',
            difficulty: 'Intermediate',
            relevantTables: ['Departments', 'Employees'],
            concepts: ['CTE', 'JOIN', 'Subquery'],
            prompt:
              'Using a CTE for Active department average salary, return department_name, ROUND(dept_avg, 2) AS dept_avg, and ROUND(dept_avg - (SELECT AVG(salary) FROM Employees WHERE employment_status = "Active"), 2) AS diff_from_company_avg ordered by diff_from_company_avg DESC.',
            expectedColumns: ['department_name', 'dept_avg', 'diff_from_company_avg'],
            solutionSql: `WITH DeptAvg AS (
  SELECT
    d.department_name,
    AVG(e.salary) AS dept_avg
  FROM Departments d
  JOIN Employees e ON d.department_id = e.department_id
  WHERE e.employment_status = 'Active'
  GROUP BY d.department_name
)
SELECT
  department_name,
  ROUND(dept_avg, 2) AS dept_avg,
  ROUND(dept_avg - (SELECT AVG(salary) FROM Employees WHERE employment_status = 'Active'), 2) AS diff_from_company_avg
FROM DeptAvg
ORDER BY diff_from_company_avg DESC;`,
            requireOrder: true,
            hints: [
              'Compute AVG(e.salary) per department in DeptAvg.',
              'Subtract scalar subquery (SELECT AVG(salary) FROM Employees WHERE employment_status = \'Active\').',
              'Order by diff_from_company_avg DESC.',
            ],
            syntaxNotes: 'Comparing segment averages against a global benchmark reveals outliers quickly.',
          },
        ],
      },
      {
        id: 'w4d4',
        weekNumber: 4,
        dayNumber: 19,
        title: 'UNION ALL & Set Consolidation',
        database: 'MarketingDB',
        focusSummary: 'Stack comparable KPI slices cleanly using UNION ALL.',
        mappedLessonIds: ['les_4_3'],
        quickConceptNotes: [
          'UNION ALL stacks result sets without deduplication (faster and preserves intentional rows).',
          'Every branch of UNION ALL must output the exact same number of columns with compatible types.',
          'Add a literal label column (e.g., "Spend" AS metric_type) to identify row provenance.',
        ],
        practicalExample: {
          title: 'Combined Funnel Event Stream',
          scenario: 'Stack Leads and Conversions into a chronological funnel event log.',
          sql: `SELECT 'Lead Created' AS event_type, lead_date AS event_date, company_size AS detail
FROM Leads
UNION ALL
SELECT 'Deal Converted' AS event_type, conversion_date AS event_date, plan_tier AS detail
FROM Conversions
ORDER BY event_date DESC
LIMIT 10;`,
          takeaway: 'ORDER BY and LIMIT go once at the very bottom of a UNION ALL query.',
        },
        tasks: [
          {
            id: 't_w4d4_1',
            dayId: 'w4d4',
            title: 'Monthly Spend vs Won Revenue Ledger',
            kind: 'syntax',
            database: 'MarketingDB',
            difficulty: 'Intermediate',
            relevantTables: ['AdSpend', 'Conversions'],
            concepts: ['UNION ALL', 'GROUP BY', 'Date'],
            prompt:
              'Use UNION ALL to combine monthly AdSpend ("Spend" AS flow_type, spend_month AS month_key, ROUND(SUM(amount_spent), 2) AS amount) and monthly Conversions ("Revenue" AS flow_type, STRFTIME("%Y-%m", conversion_date) AS month_key, ROUND(SUM(deal_value), 2) AS amount), ordered by month_key, flow_type.',
            expectedColumns: ['flow_type', 'month_key', 'amount'],
            solutionSql: `SELECT
  'Spend' AS flow_type,
  spend_month AS month_key,
  ROUND(SUM(amount_spent), 2) AS amount
FROM AdSpend
GROUP BY spend_month
UNION ALL
SELECT
  'Revenue' AS flow_type,
  STRFTIME('%Y-%m', conversion_date) AS month_key,
  ROUND(SUM(deal_value), 2) AS amount
FROM Conversions
GROUP BY STRFTIME('%Y-%m', conversion_date)
ORDER BY month_key, flow_type;`,
            requireOrder: true,
            hints: [
              'Alias columns identically in the first SELECT: flow_type, month_key, amount.',
              "Format conversion_date with STRFTIME('%Y-%m', conversion_date).",
              'Place ORDER BY month_key, flow_type after the second SELECT.',
            ],
            syntaxNotes: 'The first SELECT determines column names for the entire UNION ALL output.',
          },
          {
            id: 't_w4d4_2',
            dayId: 'w4d4',
            title: 'Active Order & Payment Exceptions',
            kind: 'mixed',
            database: 'SalesDB',
            difficulty: 'Intermediate',
            relevantTables: ['Orders', 'Payments'],
            concepts: ['UNION ALL', 'WHERE'],
            prompt:
              'Stack Cancelled/Returned orders ("Order Exception" AS issue_type, order_id, status AS detail) with Pending/Voided/Refunded payments ("Payment Exception" AS issue_type, order_id, payment_status AS detail) using UNION ALL, ordered by order_id, issue_type.',
            expectedColumns: ['issue_type', 'order_id', 'detail'],
            solutionSql: `SELECT
  'Order Exception' AS issue_type,
  order_id,
  status AS detail
FROM Orders
WHERE status IN ('Cancelled', 'Returned')
UNION ALL
SELECT
  'Payment Exception' AS issue_type,
  order_id,
  payment_status AS detail
FROM Payments
WHERE payment_status IN ('Pending', 'Voided', 'Refunded')
ORDER BY order_id, issue_type;`,
            requireOrder: true,
            hints: [
              'Select literal issue_type, order_id, and status/payment_status.',
              'Combine with UNION ALL.',
              'Order by order_id, issue_type.',
            ],
            syntaxNotes: 'UNION ALL is ideal for building unified exception queues across tables.',
          },
        ],
      },
      {
        id: 'w4d5',
        weekNumber: 4,
        dayNumber: 20,
        title: 'Week 4 CTE & Subquery Checkpoint',
        database: 'SalesDB',
        focusSummary: 'Synthesize CTEs, subqueries, and grain-safe joins under time.',
        mappedLessonIds: ['les_4_1', 'les_4_2', 'les_4_3'],
        quickConceptNotes: [
          'Break multi-step requirements into clean CTE building blocks.',
          'Double-check whether completed vs all orders are requested.',
        ],
        isWeeklyAssessment: true,
        timeLimitMinutes: 25,
        practicalExample: {
          title: 'Using Pre-Built SQLite Views',
          scenario: 'Query the CompletedRevenueSummary view inside SalesDB.',
          sql: `SELECT segment, COUNT(*) AS orders, ROUND(SUM(gross_amount), 2) AS total_gross
FROM CompletedRevenueSummary
GROUP BY segment
ORDER BY total_gross DESC;`,
          takeaway: 'Views behave like reusable stored CTEs inside the database.',
        },
        tasks: [
          {
            id: 't_w4d5_1',
            dayId: 'w4d5',
            title: 'Customers Above Average Order Count',
            kind: 'assessment',
            database: 'SalesDB',
            difficulty: 'Intermediate',
            relevantTables: ['Customers', 'Orders'],
            concepts: ['CTE', 'Subquery', 'GROUP BY'],
            prompt:
              'Build a CTE counting Completed/Shipped orders per customer (customers with >= 1 order), then return customer_id, full_name, and order_count for customers strictly above the average order_count across ordering customers, ordered by order_count DESC, customer_id ASC.',
            expectedColumns: ['customer_id', 'full_name', 'order_count'],
            solutionSql: `WITH CustOrders AS (
  SELECT
    c.customer_id,
    c.first_name || ' ' || c.last_name AS full_name,
    COUNT(o.order_id) AS order_count
  FROM Customers c
  JOIN Orders o ON c.customer_id = o.customer_id
  WHERE o.status IN ('Completed', 'Shipped')
  GROUP BY c.customer_id, full_name
)
SELECT
  customer_id,
  full_name,
  order_count
FROM CustOrders
WHERE order_count > (SELECT AVG(order_count) FROM CustOrders)
ORDER BY order_count DESC, customer_id ASC;`,
            requireOrder: true,
            hints: [
              'Aggregate Completed/Shipped orders per customer in CustOrders.',
              'Filter order_count > (SELECT AVG(order_count) FROM CustOrders).',
              'Order by order_count DESC, customer_id ASC.',
            ],
            syntaxNotes: 'Referencing a CTE inside a WHERE scalar subquery avoids repeating the join logic.',
          },
          {
            id: 't_w4d5_2',
            dayId: 'w4d5',
            title: 'Payment Reconciliation Gap Audit',
            kind: 'assessment',
            database: 'SalesDB',
            difficulty: 'Advanced',
            relevantTables: ['Orders', 'OrderDetails', 'Payments'],
            concepts: ['CTE', 'JOIN'],
            prompt:
              'Using a CTE for order net_expected (SUM(od.quantity * od.unit_price) * (1 - o.discount_pct / 100.0)), join Payments p and return o.order_id, ROUND(net_expected, 2) AS expected_amt, p.amount AS payment_amt, and ROUND(p.amount - net_expected, 2) AS variance for Completed/Shipped orders ordered by o.order_id LIMIT 8.',
            expectedColumns: ['order_id', 'expected_amt', 'payment_amt', 'variance'],
            solutionSql: `WITH Expected AS (
  SELECT
    o.order_id,
    SUM(od.quantity * od.unit_price) * (1 - o.discount_pct / 100.0) AS net_expected
  FROM Orders o
  JOIN OrderDetails od ON o.order_id = od.order_id
  WHERE o.status IN ('Completed', 'Shipped')
  GROUP BY o.order_id, o.discount_pct
)
SELECT
  e.order_id,
  ROUND(e.net_expected, 2) AS expected_amt,
  p.amount AS payment_amt,
  ROUND(p.amount - e.net_expected, 2) AS variance
FROM Expected e
JOIN Payments p ON e.order_id = p.order_id
ORDER BY e.order_id
LIMIT 8;`,
            requireOrder: true,
            hints: [
              'Compute order net_expected in a CTE grouped by o.order_id, o.discount_pct.',
              'Join Payments p ON e.order_id = p.order_id.',
              'Order by e.order_id LIMIT 8.',
            ],
            syntaxNotes: 'Finance reconciliation queries verify invoice totals match settlement records.',
          },
        ],
      },
    ],
  },
  {
    id: 'week_5',
    weekNumber: 5,
    title: 'Window Functions & Time-Series',
    subtitle: 'ROW_NUMBER, DENSE_RANK, LAG, running totals & AutoSalesDB',
    days: [
      {
        id: 'w5d1',
        weekNumber: 5,
        dayNumber: 21,
        title: 'ROW_NUMBER, RANK & DENSE_RANK',
        database: 'AutoSalesDB',
        focusSummary: 'Rank records inside partitions without collapsing individual rows.',
        mappedLessonIds: ['les_5_1'],
        quickConceptNotes: [
          'Window functions use OVER (PARTITION BY ... ORDER BY ...) and preserve row grain.',
          'ROW_NUMBER() assigns unique sequential integers 1, 2, 3 even on ties.',
          'DENSE_RANK() assigns identical ranks on ties without skipping numbers (1, 1, 2).',
        ],
        practicalExample: {
          title: 'Vehicle MSRP Ranking by Fuel Type',
          scenario: 'Rank vehicles from priciest to most affordable within each fuel_type.',
          sql: `SELECT
  fuel_type,
  make,
  model,
  msrp,
  DENSE_RANK() OVER (PARTITION BY fuel_type ORDER BY msrp DESC) AS price_rank
FROM Vehicles
ORDER BY fuel_type, price_rank;`,
          takeaway: 'PARTITION BY resets the window ranking counter for every distinct fuel_type.',
        },
        tasks: [
          {
            id: 't_w5d1_1',
            dayId: 'w5d1',
            title: 'Highest Vehicle Sale Per Dealership',
            kind: 'drill',
            database: 'AutoSalesDB',
            difficulty: 'Advanced',
            relevantTables: ['Dealerships', 'VehicleSales', 'Vehicles'],
            concepts: ['Window Function', 'ROW_NUMBER', 'CTE'],
            prompt:
              'Join VehicleSales, Dealerships, and Vehicles. Use ROW_NUMBER() OVER (PARTITION BY d.dealership_name ORDER BY vs.sale_price DESC, vs.sale_id ASC) AS rn in a CTE to return only the single highest-priced sale per dealership (dealership_name, make, model, sale_price), ordered by sale_price DESC.',
            expectedColumns: ['dealership_name', 'make', 'model', 'sale_price'],
            solutionSql: `WITH RankedSales AS (
  SELECT
    d.dealership_name,
    v.make,
    v.model,
    vs.sale_price,
    ROW_NUMBER() OVER (
      PARTITION BY d.dealership_name
      ORDER BY vs.sale_price DESC, vs.sale_id ASC
    ) AS rn
  FROM VehicleSales vs
  JOIN Dealerships d ON vs.dealership_id = d.dealership_id
  JOIN Vehicles v ON vs.vehicle_id = v.vehicle_id
)
SELECT dealership_name, make, model, sale_price
FROM RankedSales
WHERE rn = 1
ORDER BY sale_price DESC;`,
            requireOrder: true,
            hints: [
              'Compute ROW_NUMBER() OVER (PARTITION BY d.dealership_name ORDER BY vs.sale_price DESC, vs.sale_id ASC) in a CTE.',
              'Filter WHERE rn = 1 outside the CTE.',
              'Order by sale_price DESC.',
            ],
            syntaxNotes: 'You cannot filter on a window function directly inside WHERE — always wrap in a CTE.',
          },
          {
            id: 't_w5d1_2',
            dayId: 'w5d1',
            title: 'Salary Rank Within Each Department',
            kind: 'business',
            database: 'HRDB',
            difficulty: 'Intermediate',
            relevantTables: ['Departments', 'Employees'],
            concepts: ['Window Function', 'DENSE_RANK'],
            prompt:
              'For Active employees, return department_name, first_name || " " || last_name AS full_name, salary, and DENSE_RANK() OVER (PARTITION BY d.department_name ORDER BY e.salary DESC) AS dept_salary_rank, ordered by department_name, dept_salary_rank.',
            expectedColumns: ['department_name', 'full_name', 'salary', 'dept_salary_rank'],
            solutionSql: `SELECT
  d.department_name,
  e.first_name || ' ' || e.last_name AS full_name,
  e.salary,
  DENSE_RANK() OVER (PARTITION BY d.department_name ORDER BY e.salary DESC) AS dept_salary_rank
FROM Employees e
JOIN Departments d ON e.department_id = d.department_id
WHERE e.employment_status = 'Active'
ORDER BY d.department_name, dept_salary_rank;`,
            requireOrder: true,
            hints: [
              'Join Employees e and Departments d.',
              'Filter e.employment_status = \'Active\'.',
              'Use DENSE_RANK() OVER (PARTITION BY d.department_name ORDER BY e.salary DESC).',
            ],
            syntaxNotes: 'Window functions run after WHERE filtering.',
          },
        ],
      },
      {
        id: 'w5d2',
        weekNumber: 5,
        dayNumber: 22,
        title: 'Running Totals & Partition Shares',
        database: 'SalesDB',
        focusSummary: 'Compute cumulative sums and % of total without subqueries.',
        mappedLessonIds: ['les_5_2'],
        quickConceptNotes: [
          'SUM(x) OVER (ORDER BY date) computes a running cumulative sum.',
          'SUM(x) OVER () with an empty OVER() gives the grand total across all rows in the result set.',
        ],
        practicalExample: {
          title: 'Category Share of Fulfilled Revenue',
          scenario: 'Show each category revenue alongside its % share of company total.',
          sql: `WITH CatRev AS (
  SELECT c.category_name, ROUND(SUM(od.quantity * od.unit_price), 2) AS revenue
  FROM OrderDetails od
  JOIN Orders o ON od.order_id = o.order_id
  JOIN Products p ON od.product_id = p.product_id
  JOIN Categories c ON p.category_id = c.category_id
  WHERE o.status IN ('Completed', 'Shipped')
  GROUP BY c.category_name
)
SELECT
  category_name,
  revenue,
  ROUND(revenue * 100.0 / SUM(revenue) OVER (), 1) AS share_pct
FROM CatRev
ORDER BY revenue DESC;`,
          takeaway: 'SUM(revenue) OVER () gives the grand denominator on every row cleanly.',
        },
        tasks: [
          {
            id: 't_w5d2_1',
            dayId: 'w5d2',
            title: 'Dealership Revenue & Network Share %',
            kind: 'drill',
            database: 'AutoSalesDB',
            difficulty: 'Advanced',
            relevantTables: ['Dealerships', 'VehicleSales'],
            concepts: ['Window Function', 'CTE', 'GROUP BY'],
            prompt:
              'Aggregate total_sales_revenue per dealership_name in a CTE, then compute share_pct = ROUND(total_sales_revenue * 100.0 / SUM(total_sales_revenue) OVER (), 2) ordered by total_sales_revenue DESC.',
            expectedColumns: ['dealership_name', 'total_sales_revenue', 'share_pct'],
            solutionSql: `WITH DealerRev AS (
  SELECT
    d.dealership_name,
    ROUND(SUM(vs.sale_price), 2) AS total_sales_revenue
  FROM VehicleSales vs
  JOIN Dealerships d ON vs.dealership_id = d.dealership_id
  GROUP BY d.dealership_name
)
SELECT
  dealership_name,
  total_sales_revenue,
  ROUND(total_sales_revenue * 100.0 / SUM(total_sales_revenue) OVER (), 2) AS share_pct
FROM DealerRev
ORDER BY total_sales_revenue DESC;`,
            requireOrder: true,
            hints: [
              'Group VehicleSales + Dealerships in DealerRev.',
              'Divide by SUM(total_sales_revenue) OVER ().',
              'Order by total_sales_revenue DESC.',
            ],
            syntaxNotes: 'Grouping inside a CTE first ensures SUM(...) OVER () sums dealership totals, not raw rows.',
          },
          {
            id: 't_w5d2_2',
            dayId: 'w5d2',
            title: 'Cumulative Auto Sales by Month',
            kind: 'business',
            database: 'AutoSalesDB',
            difficulty: 'Advanced',
            relevantTables: ['VehicleSales'],
            concepts: ['Window Function', 'CTE', 'Date'],
            prompt:
              'Group VehicleSales by sale_month (STRFTIME("%Y-%m", sale_date)) to compute monthly_revenue, then return sale_month, monthly_revenue, and cumulative_revenue = SUM(monthly_revenue) OVER (ORDER BY sale_month) ordered by sale_month.',
            expectedColumns: ['sale_month', 'monthly_revenue', 'cumulative_revenue'],
            solutionSql: `WITH Monthly AS (
  SELECT
    STRFTIME('%Y-%m', sale_date) AS sale_month,
    ROUND(SUM(sale_price), 2) AS monthly_revenue
  FROM VehicleSales
  GROUP BY STRFTIME('%Y-%m', sale_date)
)
SELECT
  sale_month,
  monthly_revenue,
  ROUND(SUM(monthly_revenue) OVER (ORDER BY sale_month), 2) AS cumulative_revenue
FROM Monthly
ORDER BY sale_month;`,
            requireOrder: true,
            hints: [
              "Aggregate by STRFTIME('%Y-%m', sale_date) inside Monthly.",
              'Apply SUM(monthly_revenue) OVER (ORDER BY sale_month).',
              'Order by sale_month.',
            ],
            syntaxNotes: 'Running sums require a deterministic unique ORDER BY column like sale_month.',
          },
        ],
      },
      {
        id: 'w5d3',
        weekNumber: 5,
        dayNumber: 23,
        title: 'LAG, LEAD & Period-over-Period Growth',
        database: 'MarketingDB',
        focusSummary: 'Track sequential changes across dates, promotions, and months.',
        mappedLessonIds: ['les_5_3'],
        quickConceptNotes: [
          'LAG(col, 1) OVER (PARTITION BY ... ORDER BY ...) looks backward to the previous row.',
          'LEAD(col, 1) looks forward to the next row.',
        ],
        practicalExample: {
          title: 'Monthly Campaign Spend Progression',
          scenario: 'Compare each campaign month spend against its prior recorded month spend.',
          sql: `SELECT
  campaign_id,
  spend_month,
  amount_spent,
  LAG(amount_spent) OVER (PARTITION BY campaign_id ORDER BY spend_month) AS prior_month_spend
FROM AdSpend
ORDER BY campaign_id, spend_month;`,
          takeaway: 'PARTITION BY campaign_id keeps each campaign monthly spend series isolated.',
        },
        tasks: [
          {
            id: 't_w5d3_1',
            dayId: 'w5d3',
            title: 'Salary Raise Delta % Using LAG',
            kind: 'drill',
            database: 'HRDB',
            difficulty: 'Advanced',
            relevantTables: ['SalaryHistory'],
            concepts: ['LAG', 'Window Function', 'CTE'],
            prompt:
              'Use LAG(annual_salary) OVER (PARTITION BY employee_id ORDER BY effective_date) in a CTE on SalaryHistory. Return employee_id, effective_date, annual_salary, prior_salary, and ROUND((annual_salary - prior_salary) * 100.0 / prior_salary, 1) AS raise_pct only where prior_salary IS NOT NULL, ordered by employee_id, effective_date.',
            expectedColumns: ['employee_id', 'effective_date', 'annual_salary', 'prior_salary', 'raise_pct'],
            solutionSql: `WITH Hist AS (
  SELECT
    employee_id,
    effective_date,
    annual_salary,
    LAG(annual_salary) OVER (PARTITION BY employee_id ORDER BY effective_date) AS prior_salary
  FROM SalaryHistory
)
SELECT
  employee_id,
  effective_date,
  annual_salary,
  prior_salary,
  ROUND((annual_salary - prior_salary) * 100.0 / prior_salary, 1) AS raise_pct
FROM Hist
WHERE prior_salary IS NOT NULL
ORDER BY employee_id, effective_date;`,
            requireOrder: true,
            hints: [
              'Partition LAG by employee_id ordered by effective_date.',
              'Filter WHERE prior_salary IS NOT NULL in the outer query.',
              'Compute percentage increase rounded to 1 decimal.',
            ],
            syntaxNotes: 'Filtering prior_salary IS NOT NULL isolates raise events after initial hire.',
          },
          {
            id: 't_w5d3_2',
            dayId: 'w5d3',
            title: 'Monthly Fulfilled Revenue MoM Change',
            kind: 'business',
            database: 'SalesDB',
            difficulty: 'Interview',
            relevantTables: ['Orders', 'OrderDetails'],
            concepts: ['LAG', 'Window Function', 'CTE', 'Date'],
            prompt:
              'Group Completed/Shipped orders by order_month (STRFTIME("%Y-%m", o.order_date)) for monthly_rev, then use LAG to return order_month, monthly_rev, prev_month_rev, and ROUND(monthly_rev - prev_month_rev, 2) AS mom_diff ordered by order_month.',
            expectedColumns: ['order_month', 'monthly_rev', 'prev_month_rev', 'mom_diff'],
            solutionSql: `WITH Monthly AS (
  SELECT
    STRFTIME('%Y-%m', o.order_date) AS order_month,
    ROUND(SUM(od.quantity * od.unit_price), 2) AS monthly_rev
  FROM Orders o
  JOIN OrderDetails od ON o.order_id = od.order_id
  WHERE o.status IN ('Completed', 'Shipped')
  GROUP BY STRFTIME('%Y-%m', o.order_date)
)
SELECT
  order_month,
  monthly_rev,
  LAG(monthly_rev) OVER (ORDER BY order_month) AS prev_month_rev,
  ROUND(monthly_rev - LAG(monthly_rev) OVER (ORDER BY order_month), 2) AS mom_diff
FROM Monthly
ORDER BY order_month;`,
            requireOrder: true,
            hints: [
              'Aggregate monthly_rev by order_month in a CTE.',
              'Use LAG(monthly_rev) OVER (ORDER BY order_month).',
              'Subtract LAG from monthly_rev and round to 2 decimals.',
            ],
            syntaxNotes: 'Month 1 returns NULL for prev_month_rev and mom_diff because no prior row exists.',
          },
        ],
      },
      {
        id: 'w5d4',
        weekNumber: 5,
        dayNumber: 24,
        title: 'Discount, Financing & Cohort Analytics',
        database: 'AutoSalesDB',
        focusSummary: 'Combine window functions with conditional aggregations on AutoSalesDB.',
        mappedLessonIds: ['les_5_1', 'les_5_2'],
        quickConceptNotes: [
          'Compare actual sale_price vs MSRP to track realized discount depth.',
          'AVG(x) OVER (PARTITION BY group) puts group benchmarks beside every row.',
        ],
        practicalExample: {
          title: 'MSRP vs Realized Sale Discount',
          scenario: 'Compare every sold vehicle against its MSRP and fuel_type average.',
          sql: `SELECT
  vs.sale_id,
  v.model,
  v.fuel_type,
  v.msrp,
  vs.sale_price,
  ROUND(v.msrp - vs.sale_price, 2) AS discount_given
FROM VehicleSales vs
JOIN Vehicles v ON vs.vehicle_id = v.vehicle_id
ORDER BY discount_given DESC;`,
          takeaway: 'Row-level comparisons against catalog MSRP reveal negotiation patterns.',
        },
        tasks: [
          {
            id: 't_w5d4_1',
            dayId: 'w5d4',
            title: 'EV & Hybrid Sales Mix by Financing',
            kind: 'mixed',
            database: 'AutoSalesDB',
            difficulty: 'Intermediate',
            relevantTables: ['VehicleSales', 'Vehicles'],
            concepts: ['JOIN', 'GROUP BY', 'CASE WHEN'],
            prompt:
              'Join VehicleSales and Vehicles. Group by financing_type to return financing_type, total_units, ev_or_hybrid_units (SUM CASE WHEN v.fuel_type IN ("EV", "Hybrid") THEN 1 ELSE 0 END), and ROUND(SUM(vs.sale_price), 2) AS total_revenue ordered by total_revenue DESC.',
            expectedColumns: ['financing_type', 'total_units', 'ev_or_hybrid_units', 'total_revenue'],
            solutionSql: `SELECT
  vs.financing_type,
  COUNT(*) AS total_units,
  SUM(CASE WHEN v.fuel_type IN ('EV', 'Hybrid') THEN 1 ELSE 0 END) AS ev_or_hybrid_units,
  ROUND(SUM(vs.sale_price), 2) AS total_revenue
FROM VehicleSales vs
JOIN Vehicles v ON vs.vehicle_id = v.vehicle_id
GROUP BY vs.financing_type
ORDER BY total_revenue DESC;`,
            requireOrder: true,
            hints: [
              'Join VehicleSales vs and Vehicles v.',
              "Count EV/Hybrid with SUM(CASE WHEN v.fuel_type IN ('EV', 'Hybrid') THEN 1 ELSE 0 END).",
              'Order by total_revenue DESC.',
            ],
            syntaxNotes: 'Joining lookup dimensions lets you segment financing preferences by powertrain.',
          },
          {
            id: 't_w5d4_2',
            dayId: 'w5d4',
            title: 'Salesperson Revenue Rank Across Network',
            kind: 'business',
            database: 'AutoSalesDB',
            difficulty: 'Advanced',
            relevantTables: ['Salespeople', 'Dealerships', 'VehicleSales'],
            concepts: ['Window Function', 'DENSE_RANK', 'CTE'],
            prompt:
              'Aggregate units_sold and total_revenue per salesperson (full_name, region), then add network_rank = DENSE_RANK() OVER (ORDER BY total_revenue DESC), ordered by network_rank, full_name.',
            expectedColumns: ['full_name', 'region', 'units_sold', 'total_revenue', 'network_rank'],
            solutionSql: `WITH RepStats AS (
  SELECT
    s.full_name,
    d.region,
    COUNT(vs.sale_id) AS units_sold,
    ROUND(SUM(vs.sale_price), 2) AS total_revenue
  FROM Salespeople s
  JOIN Dealerships d ON s.dealership_id = d.dealership_id
  JOIN VehicleSales vs ON s.salesperson_id = vs.salesperson_id
  GROUP BY s.salesperson_id, s.full_name, d.region
)
SELECT
  full_name,
  region,
  units_sold,
  total_revenue,
  DENSE_RANK() OVER (ORDER BY total_revenue DESC) AS network_rank
FROM RepStats
ORDER BY network_rank, full_name;`,
            requireOrder: true,
            hints: [
              'Group by salesperson inside RepStats.',
              'Apply DENSE_RANK() OVER (ORDER BY total_revenue DESC).',
              'Order by network_rank, full_name.',
            ],
            syntaxNotes: 'Grouping before ranking lets you rank aggregated salesperson performance cleanly.',
          },
        ],
      },
      {
        id: 'w5d5',
        weekNumber: 5,
        dayNumber: 25,
        title: 'Week 5 Window Mastery Checkpoint',
        database: 'AutoSalesDB',
        focusSummary: 'Timed assessment on ranking, running totals, and LAG.',
        mappedLessonIds: ['les_5_1', 'les_5_2', 'les_5_3'],
        quickConceptNotes: [
          'Always place window functions in a CTE if you need to filter on their output.',
          'Use deterministic ORDER BY tie-breakers inside ROW_NUMBER().',
        ],
        isWeeklyAssessment: true,
        timeLimitMinutes: 25,
        practicalExample: {
          title: 'Body Type Revenue Ranking',
          scenario: 'Rank body types by total revenue.',
          sql: `WITH BodyRev AS (
  SELECT v.body_type, COUNT(*) AS units, ROUND(SUM(vs.sale_price), 2) AS rev
  FROM VehicleSales vs
  JOIN Vehicles v ON vs.vehicle_id = v.vehicle_id
  GROUP BY v.body_type
)
SELECT body_type, units, rev, RANK() OVER (ORDER BY rev DESC) AS rnk
FROM BodyRev;`,
          takeaway: 'CTEs + window functions keep analytical reporting structured.',
        },
        tasks: [
          {
            id: 't_w5d5_1',
            dayId: 'w5d5',
            title: 'Top 2 Customers Per Segment by Spend',
            kind: 'assessment',
            database: 'SalesDB',
            difficulty: 'Interview',
            relevantTables: ['Customers', 'Orders', 'OrderDetails'],
            concepts: ['Window Function', 'DENSE_RANK', 'CTE'],
            prompt:
              'Compute fulfilled spend (Completed/Shipped) per customer (customer_id, full_name, segment, total_spend), then rank within segment using DENSE_RANK() OVER (PARTITION BY segment ORDER BY total_spend DESC) AS seg_rank and return only seg_rank <= 2, ordered by segment, seg_rank.',
            expectedColumns: ['customer_id', 'full_name', 'segment', 'total_spend', 'seg_rank'],
            solutionSql: `WITH CustSpend AS (
  SELECT
    c.customer_id,
    c.first_name || ' ' || c.last_name AS full_name,
    c.segment,
    ROUND(SUM(od.quantity * od.unit_price), 2) AS total_spend
  FROM Customers c
  JOIN Orders o ON c.customer_id = o.customer_id
  JOIN OrderDetails od ON o.order_id = od.order_id
  WHERE o.status IN ('Completed', 'Shipped')
  GROUP BY c.customer_id, full_name, c.segment
),
Ranked AS (
  SELECT
    customer_id,
    full_name,
    segment,
    total_spend,
    DENSE_RANK() OVER (PARTITION BY segment ORDER BY total_spend DESC) AS seg_rank
  FROM CustSpend
)
SELECT customer_id, full_name, segment, total_spend, seg_rank
FROM Ranked
WHERE seg_rank <= 2
ORDER BY segment, seg_rank;`,
            requireOrder: true,
            hints: [
              'First CTE aggregates total_spend per customer.',
              'Second CTE computes DENSE_RANK() OVER (PARTITION BY segment ORDER BY total_spend DESC).',
              'Filter WHERE seg_rank <= 2.',
            ],
            syntaxNotes: 'Top-N per group is one of the top 3 SQL technical interview questions.',
          },
          {
            id: 't_w5d5_2',
            dayId: 'w5d5',
            title: 'Cumulative AdSpend by Channel',
            kind: 'assessment',
            database: 'MarketingDB',
            difficulty: 'Advanced',
            relevantTables: ['Channels', 'Campaigns', 'AdSpend'],
            concepts: ['Window Function', 'CTE', 'JOIN'],
            prompt:
              'Aggregate monthly spend per channel_name and spend_month, then compute cumulative_channel_spend = SUM(monthly_spend) OVER (PARTITION BY channel_name ORDER BY spend_month) ordered by channel_name, spend_month.',
            expectedColumns: ['channel_name', 'spend_month', 'monthly_spend', 'cumulative_channel_spend'],
            solutionSql: `WITH ChannelMonthly AS (
  SELECT
    ch.channel_name,
    a.spend_month,
    ROUND(SUM(a.amount_spent), 2) AS monthly_spend
  FROM AdSpend a
  JOIN Campaigns c ON a.campaign_id = c.campaign_id
  JOIN Channels ch ON c.channel_id = ch.channel_id
  GROUP BY ch.channel_name, a.spend_month
)
SELECT
  channel_name,
  spend_month,
  monthly_spend,
  ROUND(SUM(monthly_spend) OVER (PARTITION BY channel_name ORDER BY spend_month), 2) AS cumulative_channel_spend
FROM ChannelMonthly
ORDER BY channel_name, spend_month;`,
            requireOrder: true,
            hints: [
              'Aggregate spend by channel_name and spend_month in ChannelMonthly.',
              'Use SUM(monthly_spend) OVER (PARTITION BY channel_name ORDER BY spend_month).',
              'Order by channel_name, spend_month.',
            ],
            syntaxNotes: 'Partitioned running totals reset cleanly for each channel.',
          },
        ],
      },
    ],
  },
  {
    id: 'week_6',
    weekNumber: 6,
    title: 'Interview Readiness & Production SQL',
    subtitle: 'End-to-end business KPIs, ROAS, margins & timed mocks',
    days: [
      {
        id: 'w6d1',
        weekNumber: 6,
        dayNumber: 26,
        title: 'Revenue, Discounts & Gross Margin Modeling',
        database: 'SalesDB',
        focusSummary: 'Reconcile discounts and product costs for executive finance reporting.',
        mappedLessonIds: ['les_6_1'],
        quickConceptNotes: [
          'Always clarify whether revenue is gross (qty * price) or net (after discount_pct).',
          'Weighted margin % = SUM(profit) / SUM(net_revenue), never AVG(row_margin).',
        ],
        practicalExample: {
          title: 'Net Revenue vs Gross Margin by Department',
          scenario: 'Calculate net revenue after order discounts and subtract COGS.',
          sql: `SELECT
  c.department,
  ROUND(SUM(od.quantity * od.unit_price * (1 - o.discount_pct / 100.0)), 2) AS net_revenue,
  ROUND(SUM(od.quantity * p.unit_cost), 2) AS cogs,
  ROUND(SUM(od.quantity * od.unit_price * (1 - o.discount_pct / 100.0) - od.quantity * p.unit_cost), 2) AS net_margin
FROM OrderDetails od
JOIN Orders o ON od.order_id = o.order_id
JOIN Products p ON od.product_id = p.product_id
JOIN Categories c ON p.category_id = c.category_id
WHERE o.status IN ('Completed', 'Shipped')
GROUP BY c.department
ORDER BY net_margin DESC;`,
          takeaway: 'Net margin modeling connects granular order lines directly to P&L statements.',
        },
        tasks: [
          {
            id: 't_w6d1_1',
            dayId: 'w6d1',
            title: 'Net Margin % by Sales Channel',
            kind: 'business',
            database: 'SalesDB',
            difficulty: 'Interview',
            relevantTables: ['Orders', 'OrderDetails', 'Products'],
            concepts: ['JOIN', 'GROUP BY', 'Aggregate'],
            prompt:
              'For Completed/Shipped orders, group by sales_channel and return sales_channel, ROUND(SUM(od.quantity * od.unit_price * (1 - o.discount_pct / 100.0)), 2) AS net_revenue, ROUND(SUM(od.quantity * (od.unit_price * (1 - o.discount_pct / 100.0) - p.unit_cost)), 2) AS net_profit, and net_margin_pct rounded to 2 decimals ordered by net_profit DESC.',
            expectedColumns: ['sales_channel', 'net_revenue', 'net_profit', 'net_margin_pct'],
            solutionSql: `SELECT
  o.sales_channel,
  ROUND(SUM(od.quantity * od.unit_price * (1 - o.discount_pct / 100.0)), 2) AS net_revenue,
  ROUND(SUM(od.quantity * (od.unit_price * (1 - o.discount_pct / 100.0) - p.unit_cost)), 2) AS net_profit,
  ROUND(
    SUM(od.quantity * (od.unit_price * (1 - o.discount_pct / 100.0) - p.unit_cost)) * 100.0
    / NULLIF(SUM(od.quantity * od.unit_price * (1 - o.discount_pct / 100.0)), 0),
    2
  ) AS net_margin_pct
FROM OrderDetails od
JOIN Orders o ON od.order_id = o.order_id
JOIN Products p ON od.product_id = p.product_id
WHERE o.status IN ('Completed', 'Shipped')
GROUP BY o.sales_channel
ORDER BY net_profit DESC;`,
            requireOrder: true,
            hints: [
              'Multiply od.unit_price by (1 - o.discount_pct / 100.0) for net line price.',
              'Subtract p.unit_cost to get per-unit net profit.',
              'Divide total net_profit * 100.0 by total net_revenue.',
            ],
            syntaxNotes: 'Channel margin analysis helps leadership evaluate Direct discounts vs Partner fees.',
          },
          {
            id: 't_w6d1_2',
            dayId: 'w6d1',
            title: 'Repeat Buyer Rate by Country',
            kind: 'business',
            database: 'SalesDB',
            difficulty: 'Interview',
            relevantTables: ['Customers', 'Orders'],
            concepts: ['CTE', 'LEFT JOIN', 'CASE WHEN'],
            prompt:
              'In a CTE, count Completed/Shipped orders per customer (keeping 0-order customers via LEFT JOIN). Then group by country returning country, total_customers, repeat_buyers (orders >= 2), and ROUND(repeat_buyers * 100.0 / total_customers, 1) AS repeat_rate_pct ordered by repeat_rate_pct DESC, country ASC.',
            expectedColumns: ['country', 'total_customers', 'repeat_buyers', 'repeat_rate_pct'],
            solutionSql: `WITH CustCounts AS (
  SELECT
    c.customer_id,
    c.country,
    COUNT(o.order_id) AS fulfilled_orders
  FROM Customers c
  LEFT JOIN Orders o
    ON c.customer_id = o.customer_id
    AND o.status IN ('Completed', 'Shipped')
  GROUP BY c.customer_id, c.country
)
SELECT
  country,
  COUNT(*) AS total_customers,
  SUM(CASE WHEN fulfilled_orders >= 2 THEN 1 ELSE 0 END) AS repeat_buyers,
  ROUND(SUM(CASE WHEN fulfilled_orders >= 2 THEN 1 ELSE 0 END) * 100.0 / COUNT(*), 1) AS repeat_rate_pct
FROM CustCounts
GROUP BY country
ORDER BY repeat_rate_pct DESC, country ASC;`,
            requireOrder: true,
            hints: [
              'Place o.status IN (...) in the LEFT JOIN ON clause so zero-order customers are preserved.',
              'Count repeat buyers with CASE WHEN fulfilled_orders >= 2 THEN 1 ELSE 0 END.',
              'Order by repeat_rate_pct DESC, country ASC.',
            ],
            syntaxNotes: 'Putting status filters inside ON rather than WHERE is critical for LEFT JOIN retention cohorts.',
          },
        ],
      },
      {
        id: 'w6d2',
        weekNumber: 6,
        dayNumber: 27,
        title: 'Marketing Attribution & ROAS Pipelines',
        database: 'MarketingDB',
        focusSummary: 'Compute CAC, conversion rate, and ROAS across channels without fan-out.',
        mappedLessonIds: ['les_6_2'],
        quickConceptNotes: [
          'Always compute Spend, Leads, and Revenue in separate CTEs before joining to Channels or Campaigns.',
          'CAC = Total Spend / Converted Deals; ROAS = Total Deal Revenue / Total Spend.',
        ],
        practicalExample: {
          title: 'Channel Funnel Scorecard',
          scenario: 'Roll up AdSpend, Leads, and Conversions safely by Channel.',
          sql: `WITH ChSpend AS (
  SELECT c.channel_id, SUM(a.amount_spent) AS spend
  FROM AdSpend a JOIN Campaigns c ON a.campaign_id = c.campaign_id
  GROUP BY c.channel_id
),
ChRev AS (
  SELECT c.channel_id, COUNT(cv.conversion_id) AS deals, SUM(cv.deal_value) AS rev
  FROM Conversions cv
  JOIN Leads l ON cv.lead_id = l.lead_id
  JOIN Campaigns c ON l.campaign_id = c.campaign_id
  GROUP BY c.channel_id
)
SELECT
  ch.channel_name,
  ROUND(s.spend, 2) AS spend,
  r.deals,
  ROUND(r.rev, 2) AS rev,
  ROUND(r.rev * 1.0 / s.spend, 2) AS roas
FROM Channels ch
JOIN ChSpend s ON ch.channel_id = s.channel_id
JOIN ChRev r ON ch.channel_id = r.channel_id
ORDER BY roas DESC;`,
          takeaway: 'Aggregating at channel_id before joining produces exact attribution numbers.',
        },
        tasks: [
          {
            id: 't_w6d2_1',
            dayId: 'w6d2',
            title: 'Campaign CAC & Conversion Rate',
            kind: 'business',
            database: 'MarketingDB',
            difficulty: 'Interview',
            relevantTables: ['Campaigns', 'AdSpend', 'Leads', 'Conversions'],
            concepts: ['CTE', 'LEFT JOIN', 'Aggregate'],
            prompt:
              'Using separate CTEs at campaign_id grain for spend, total_leads, and converted_deals, return campaign_name, total_spend, total_leads, converted_deals, ROUND(converted_deals * 100.0 / NULLIF(total_leads, 0), 1) AS lead_to_deal_pct, and ROUND(total_spend * 1.0 / NULLIF(converted_deals, 0), 2) AS cac ordered by cac ASC.',
            expectedColumns: ['campaign_name', 'total_spend', 'total_leads', 'converted_deals', 'lead_to_deal_pct', 'cac'],
            solutionSql: `WITH SpendCte AS (
  SELECT campaign_id, ROUND(SUM(amount_spent), 2) AS total_spend
  FROM AdSpend GROUP BY campaign_id
),
LeadsCte AS (
  SELECT campaign_id, COUNT(*) AS total_leads
  FROM Leads GROUP BY campaign_id
),
DealsCte AS (
  SELECT l.campaign_id, COUNT(cv.conversion_id) AS converted_deals
  FROM Leads l
  JOIN Conversions cv ON l.lead_id = cv.lead_id
  GROUP BY l.campaign_id
)
SELECT
  c.campaign_name,
  COALESCE(s.total_spend, 0) AS total_spend,
  COALESCE(l.total_leads, 0) AS total_leads,
  COALESCE(d.converted_deals, 0) AS converted_deals,
  ROUND(COALESCE(d.converted_deals, 0) * 100.0 / NULLIF(l.total_leads, 0), 1) AS lead_to_deal_pct,
  ROUND(COALESCE(s.total_spend, 0) * 1.0 / NULLIF(d.converted_deals, 0), 2) AS cac
FROM Campaigns c
LEFT JOIN SpendCte s ON c.campaign_id = s.campaign_id
LEFT JOIN LeadsCte l ON c.campaign_id = l.campaign_id
LEFT JOIN DealsCte d ON c.campaign_id = d.campaign_id
ORDER BY cac ASC;`,
            requireOrder: true,
            hints: [
              'Build 3 separate campaign_id CTEs: SpendCte, LeadsCte, DealsCte.',
              'LEFT JOIN all three onto Campaigns.',
              'Use NULLIF(..., 0) in both denominators.',
            ],
            syntaxNotes: '3-CTE funnel architectures prevent double-counting across marketing touchpoints.',
          },
          {
            id: 't_w6d2_2',
            dayId: 'w6d2',
            title: 'Paid vs Organic Channel ROAS',
            kind: 'mixed',
            database: 'MarketingDB',
            difficulty: 'Interview',
            relevantTables: ['Channels', 'Campaigns', 'AdSpend', 'Leads', 'Conversions'],
            concepts: ['CTE', 'JOIN', 'Aggregate'],
            prompt:
              'Group by channel_group (Paid, Organic, Events, Partner) using grain-safe CTEs to return channel_group, total_spend, total_revenue, and ROUND(total_revenue * 1.0 / NULLIF(total_spend, 0), 2) AS roas ordered by roas DESC.',
            expectedColumns: ['channel_group', 'total_spend', 'total_revenue', 'roas'],
            solutionSql: `WITH GrpSpend AS (
  SELECT ch.channel_group, ROUND(SUM(a.amount_spent), 2) AS total_spend
  FROM AdSpend a
  JOIN Campaigns c ON a.campaign_id = c.campaign_id
  JOIN Channels ch ON c.channel_id = ch.channel_id
  GROUP BY ch.channel_group
),
GrpRev AS (
  SELECT ch.channel_group, ROUND(SUM(cv.deal_value), 2) AS total_revenue
  FROM Conversions cv
  JOIN Leads l ON cv.lead_id = l.lead_id
  JOIN Campaigns c ON l.campaign_id = c.campaign_id
  JOIN Channels ch ON c.channel_id = ch.channel_id
  GROUP BY ch.channel_group
)
SELECT
  s.channel_group,
  s.total_spend,
  COALESCE(r.total_revenue, 0) AS total_revenue,
  ROUND(COALESCE(r.total_revenue, 0) * 1.0 / NULLIF(s.total_spend, 0), 2) AS roas
FROM GrpSpend s
LEFT JOIN GrpRev r ON s.channel_group = r.channel_group
ORDER BY roas DESC;`,
            requireOrder: true,
            hints: [
              'Aggregate spend by channel_group in GrpSpend.',
              'Aggregate revenue by channel_group in GrpRev.',
              'Join GrpSpend and GrpRev on channel_group.',
            ],
            syntaxNotes: 'Executive channel-group rollups show organic vs paid efficiency clearly.',
          },
        ],
      },
      {
        id: 'w6d3',
        weekNumber: 6,
        dayNumber: 28,
        title: 'Interview Pattern: Top-N & Pareto Share',
        database: 'SalesDB',
        focusSummary: 'Calculate cumulative Pareto revenue concentration across products.',
        mappedLessonIds: ['les_6_1'],
        quickConceptNotes: [
          'Pareto (80/20) queries combine CTE product totals with SUM() OVER (ORDER BY rev DESC).',
          'Always explicitly state frame or unique ORDER BY ties for predictable running sums.',
        ],
        practicalExample: {
          title: 'Product Revenue Pareto Curve',
          scenario: 'Compute cumulative revenue % across top products.',
          sql: `WITH ProdRev AS (
  SELECT p.product_name, ROUND(SUM(od.quantity * od.unit_price), 2) AS rev
  FROM OrderDetails od
  JOIN Orders o ON od.order_id = o.order_id
  JOIN Products p ON od.product_id = p.product_id
  WHERE o.status IN ('Completed', 'Shipped')
  GROUP BY p.product_id, p.product_name
)
SELECT
  product_name,
  rev,
  ROUND(SUM(rev) OVER (ORDER BY rev DESC, product_name) * 100.0 / SUM(rev) OVER (), 1) AS cum_share_pct
FROM ProdRev
ORDER BY rev DESC, product_name;`,
          takeaway: 'Combining ordered running sum with grand total OVER() produces instant Pareto curves.',
        },
        tasks: [
          {
            id: 't_w6d3_1',
            dayId: 'w6d3',
            title: 'Top 3 Revenue Customers Pareto Share',
            kind: 'business',
            database: 'SalesDB',
            difficulty: 'Interview',
            relevantTables: ['Customers', 'Orders', 'OrderDetails'],
            concepts: ['Window Function', 'CTE'],
            prompt:
              'Compute fulfilled spend per customer, add cum_pct = ROUND(SUM(spend) OVER (ORDER BY spend DESC, customer_id) * 100.0 / SUM(spend) OVER (), 1) and rev_rank = ROW_NUMBER() OVER (ORDER BY spend DESC, customer_id), returning only rev_rank <= 5 ordered by rev_rank.',
            expectedColumns: ['customer_id', 'full_name', 'spend', 'cum_pct', 'rev_rank'],
            solutionSql: `WITH CustSpend AS (
  SELECT
    c.customer_id,
    c.first_name || ' ' || c.last_name AS full_name,
    ROUND(SUM(od.quantity * od.unit_price), 2) AS spend
  FROM Customers c
  JOIN Orders o ON c.customer_id = o.customer_id
  JOIN OrderDetails od ON o.order_id = od.order_id
  WHERE o.status IN ('Completed', 'Shipped')
  GROUP BY c.customer_id, full_name
),
WithPareto AS (
  SELECT
    customer_id,
    full_name,
    spend,
    ROUND(SUM(spend) OVER (ORDER BY spend DESC, customer_id) * 100.0 / SUM(spend) OVER (), 1) AS cum_pct,
    ROW_NUMBER() OVER (ORDER BY spend DESC, customer_id) AS rev_rank
  FROM CustSpend
)
SELECT customer_id, full_name, spend, cum_pct, rev_rank
FROM WithPareto
WHERE rev_rank <= 5
ORDER BY rev_rank;`,
            requireOrder: true,
            hints: [
              'Aggregate spend per customer in CustSpend.',
              'Compute running sum % and ROW_NUMBER() in WithPareto.',
              'Filter WHERE rev_rank <= 5.',
            ],
            syntaxNotes: 'Evaluating window functions before filtering rev_rank <= 5 ensures the denominator reflects 100% of customers.',
          },
          {
            id: 't_w6d3_2',
            dayId: 'w6d3',
            title: 'Most Recent Order Per Customer',
            kind: 'drill',
            database: 'SalesDB',
            difficulty: 'Interview',
            relevantTables: ['Customers', 'Orders'],
            concepts: ['Window Function', 'ROW_NUMBER', 'CTE'],
            prompt:
              'Use ROW_NUMBER() OVER (PARTITION BY o.customer_id ORDER BY o.order_date DESC, o.order_id DESC) to return each ordering customer latest order: customer_id, full_name, order_id, order_date, status ordered by customer_id.',
            expectedColumns: ['customer_id', 'full_name', 'order_id', 'order_date', 'status'],
            solutionSql: `WITH Latest AS (
  SELECT
    c.customer_id,
    c.first_name || ' ' || c.last_name AS full_name,
    o.order_id,
    o.order_date,
    o.status,
    ROW_NUMBER() OVER (
      PARTITION BY o.customer_id
      ORDER BY o.order_date DESC, o.order_id DESC
    ) AS rn
  FROM Orders o
  JOIN Customers c ON o.customer_id = c.customer_id
)
SELECT customer_id, full_name, order_id, order_date, status
FROM Latest
WHERE rn = 1
ORDER BY customer_id;`,
            requireOrder: true,
            hints: [
              'Partition ROW_NUMBER by o.customer_id ordered by o.order_date DESC, o.order_id DESC.',
              'Keep WHERE rn = 1.',
              'Order by customer_id.',
            ],
            syntaxNotes: 'Latest-record-per-entity is among the most common analytical SQL patterns.',
          },
        ],
      },
      {
        id: 'w6d4',
        weekNumber: 6,
        dayNumber: 29,
        title: 'Mock Technical Interview: HR & AutoSales',
        database: 'HRDB',
        focusSummary: 'Timed multi-table analytical queries across HRDB and AutoSalesDB.',
        mappedLessonIds: ['les_6_1', 'les_6_2'],
        quickConceptNotes: [
          'Read expected column names carefully before writing SQL.',
          'Check NULL edge cases and tie-breaking rules.',
        ],
        isWeeklyAssessment: true,
        timeLimitMinutes: 25,
        practicalExample: {
          title: 'Employee Above-Department-Average Audit',
          scenario: 'Compare each Active employee salary against their department average.',
          sql: `SELECT
  d.department_name,
  e.first_name || ' ' || e.last_name AS full_name,
  e.salary,
  ROUND(AVG(e.salary) OVER (PARTITION BY e.department_id), 2) AS dept_avg
FROM Employees e
JOIN Departments d ON e.department_id = d.department_id
WHERE e.employment_status = 'Active'
ORDER BY d.department_name, e.salary DESC;`,
          takeaway: 'Window averages let you compare row values to group averages in a single pass.',
        },
        tasks: [
          {
            id: 't_w6d4_1',
            dayId: 'w6d4',
            title: 'Employees Above Department Average Salary',
            kind: 'assessment',
            database: 'HRDB',
            difficulty: 'Interview',
            relevantTables: ['Employees', 'Departments'],
            concepts: ['Window Function', 'CTE', 'JOIN'],
            prompt:
              'For Active employees, use a CTE with AVG(e.salary) OVER (PARTITION BY e.department_id) AS dept_avg, then return department_name, full_name, salary, ROUND(dept_avg, 2) AS dept_avg where salary > dept_avg, ordered by salary DESC.',
            expectedColumns: ['department_name', 'full_name', 'salary', 'dept_avg'],
            solutionSql: `WITH EmpBench AS (
  SELECT
    d.department_name,
    e.first_name || ' ' || e.last_name AS full_name,
    e.salary,
    AVG(e.salary) OVER (PARTITION BY e.department_id) AS dept_avg
  FROM Employees e
  JOIN Departments d ON e.department_id = d.department_id
  WHERE e.employment_status = 'Active'
)
SELECT
  department_name,
  full_name,
  salary,
  ROUND(dept_avg, 2) AS dept_avg
FROM EmpBench
WHERE salary > dept_avg
ORDER BY salary DESC;`,
            requireOrder: true,
            hints: [
              'Use AVG(e.salary) OVER (PARTITION BY e.department_id) inside EmpBench.',
              'Filter WHERE salary > dept_avg.',
              'Order by salary DESC.',
            ],
            syntaxNotes: 'Window AVG avoids self-joining a department summary CTE.',
          },
          {
            id: 't_w6d4_2',
            dayId: 'w6d4',
            title: 'Top Model Per Region (AutoSalesDB)',
            kind: 'assessment',
            database: 'AutoSalesDB',
            difficulty: 'Interview',
            relevantTables: ['Dealerships', 'Vehicles', 'VehicleSales'],
            concepts: ['Window Function', 'DENSE_RANK', 'CTE'],
            prompt:
              'Aggregate units_sold and total_rev by region and model in AutoSalesDB, rank within region by total_rev DESC, and return only rank 1 per region (region, model, units_sold, total_rev), ordered by total_rev DESC.',
            expectedColumns: ['region', 'model', 'units_sold', 'total_rev'],
            solutionSql: `WITH RegModel AS (
  SELECT
    d.region,
    v.model,
    COUNT(*) AS units_sold,
    ROUND(SUM(vs.sale_price), 2) AS total_rev
  FROM VehicleSales vs
  JOIN Dealerships d ON vs.dealership_id = d.dealership_id
  JOIN Vehicles v ON vs.vehicle_id = v.vehicle_id
  GROUP BY d.region, v.model
),
Ranked AS (
  SELECT
    region,
    model,
    units_sold,
    total_rev,
    DENSE_RANK() OVER (PARTITION BY region ORDER BY total_rev DESC) AS rnk
  FROM RegModel
)
SELECT region, model, units_sold, total_rev
FROM Ranked
WHERE rnk = 1
ORDER BY total_rev DESC;`,
            requireOrder: true,
            hints: [
              'Group by d.region, v.model in RegModel.',
              'Rank with DENSE_RANK() OVER (PARTITION BY region ORDER BY total_rev DESC).',
              'Filter WHERE rnk = 1.',
            ],
            syntaxNotes: 'Grouping before window ranking is essential whenever summarizing entity totals.',
          },
        ],
      },
      {
        id: 'w6d5',
        weekNumber: 6,
        dayNumber: 30,
        title: 'Final Capstone SQL Assessment',
        database: 'SalesDB',
        focusSummary: 'Final timed graduation assessment combining CTEs, joins, and window functions.',
        mappedLessonIds: ['les_6_1', 'les_6_2'],
        quickConceptNotes: [
          'Verify column names, rounding precision, and sort direction.',
          'Congratulations on reaching Day 30 of the practical Data Analyst track!',
        ],
        isWeeklyAssessment: true,
        timeLimitMinutes: 30,
        practicalExample: {
          title: 'Executive Monthly KPI Board',
          scenario: 'Track orders, customers, and revenue per month.',
          sql: `SELECT
  STRFTIME('%Y-%m', o.order_date) AS order_month,
  COUNT(DISTINCT o.order_id) AS orders,
  COUNT(DISTINCT o.customer_id) AS active_buyers,
  ROUND(SUM(od.quantity * od.unit_price), 2) AS gross_revenue
FROM Orders o
JOIN OrderDetails od ON o.order_id = od.order_id
WHERE o.status IN ('Completed', 'Shipped')
GROUP BY order_month
ORDER BY order_month;`,
          takeaway: 'Clean executive rollups pair exact grain counts with deterministic ordering.',
        },
        tasks: [
          {
            id: 't_w6d5_1',
            dayId: 'w6d5',
            title: 'Monthly Net Revenue & Running Total',
            kind: 'assessment',
            database: 'SalesDB',
            difficulty: 'Interview',
            relevantTables: ['Orders', 'OrderDetails'],
            concepts: ['CTE', 'Window Function', 'Date'],
            prompt:
              'For Completed/Shipped orders, compute monthly net_revenue (after discount_pct) per order_month (STRFTIME("%Y-%m", order_date)), then return order_month, net_revenue, and cumulative_net_revenue = SUM(net_revenue) OVER (ORDER BY order_month) ordered by order_month.',
            expectedColumns: ['order_month', 'net_revenue', 'cumulative_net_revenue'],
            solutionSql: `WITH MonthlyNet AS (
  SELECT
    STRFTIME('%Y-%m', o.order_date) AS order_month,
    ROUND(SUM(od.quantity * od.unit_price * (1 - o.discount_pct / 100.0)), 2) AS net_revenue
  FROM Orders o
  JOIN OrderDetails od ON o.order_id = od.order_id
  WHERE o.status IN ('Completed', 'Shipped')
  GROUP BY STRFTIME('%Y-%m', o.order_date)
)
SELECT
  order_month,
  net_revenue,
  ROUND(SUM(net_revenue) OVER (ORDER BY order_month), 2) AS cumulative_net_revenue
FROM MonthlyNet
ORDER BY order_month;`,
            requireOrder: true,
            hints: [
              'Multiply line revenue by (1 - o.discount_pct / 100.0).',
              'Aggregate by order_month inside MonthlyNet.',
              'Apply SUM(net_revenue) OVER (ORDER BY order_month).',
            ],
            syntaxNotes: 'Combines date formatting, discount arithmetic, CTEs, and window running sums.',
          },
          {
            id: 't_w6d5_2',
            dayId: 'w6d5',
            title: 'Enterprise LTV & Order Rank',
            kind: 'assessment',
            database: 'SalesDB',
            difficulty: 'Interview',
            relevantTables: ['Customers', 'Orders', 'OrderDetails'],
            concepts: ['CTE', 'Window Function', 'DENSE_RANK'],
            prompt:
              'For Enterprise customers (Completed/Shipped orders), compute total_orders and gross_ltv (SUM(quantity * unit_price)), plus ltv_rank = DENSE_RANK() OVER (ORDER BY gross_ltv DESC), ordered by ltv_rank, customer_id.',
            expectedColumns: ['customer_id', 'full_name', 'total_orders', 'gross_ltv', 'ltv_rank'],
            solutionSql: `WITH EntLtv AS (
  SELECT
    c.customer_id,
    c.first_name || ' ' || c.last_name AS full_name,
    COUNT(DISTINCT o.order_id) AS total_orders,
    ROUND(SUM(od.quantity * od.unit_price), 2) AS gross_ltv
  FROM Customers c
  JOIN Orders o ON c.customer_id = o.customer_id
  JOIN OrderDetails od ON o.order_id = od.order_id
  WHERE c.segment = 'Enterprise'
    AND o.status IN ('Completed', 'Shipped')
  GROUP BY c.customer_id, full_name
)
SELECT
  customer_id,
  full_name,
  total_orders,
  gross_ltv,
  DENSE_RANK() OVER (ORDER BY gross_ltv DESC) AS ltv_rank
FROM EntLtv
ORDER BY ltv_rank, customer_id;`,
            requireOrder: true,
            hints: [
              'Filter segment = "Enterprise" and status IN ("Completed", "Shipped").',
              'Use COUNT(DISTINCT o.order_id) for accurate order counts.',
              'Rank with DENSE_RANK() OVER (ORDER BY gross_ltv DESC).',
            ],
            syntaxNotes: 'Graduation benchmark combining joins, DISTINCT counts, CTEs, and window ranking.',
          },
        ],
      },
    ],
  },
];

export const ALL_PLAN_DAYS: LearningPlanDay[] = SIX_WEEK_PLAN.flatMap((w) => w.days);

export const ALL_LEARNING_TASKS: LearningCodingTask[] = ALL_PLAN_DAYS.flatMap((d) => d.tasks);

export const LEARNING_DAY_BY_ID: Record<string, LearningPlanDay> = Object.fromEntries(
  ALL_PLAN_DAYS.map((d) => [d.id, d])
);

export const LEARNING_TASK_BY_ID: Record<string, LearningCodingTask> = Object.fromEntries(
  ALL_LEARNING_TASKS.map((t) => [t.id, t])
);

export const TOTAL_LEARNING_DAYS = ALL_PLAN_DAYS.length;
export const TOTAL_LEARNING_TASKS = ALL_LEARNING_TASKS.length;
