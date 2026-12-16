export interface PracticeChallenge {
  id: string;
  title: string;
  moduleId: string;
  moduleNumber: number;
  moduleTitle: string;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced' | 'Interview';
  database: 'SalesDB' | 'HRDB' | 'MarketingDB' | 'AutoSalesDB';
  relevantTables: string[];
  concepts: string[];
  businessContext: string;
  problemStatement: string;
  expectedOutputDescription: string;
  starterSql: string;
  solutionSql: string;
  requireOrder?: boolean;
  hints: [string, string, string];
  explanation: string;
}

export const PRACTICE_CHALLENGES: PracticeChallenge[] = [
  {
    id: 'ch_1',
    title: 'Enterprise Customers in North America',
    moduleId: 'mod_1',
    moduleNumber: 1,
    moduleTitle: 'SQL Foundations & Filtering',
    difficulty: 'Beginner',
    database: 'SalesDB',
    relevantTables: ['Customers'],
    concepts: ['SELECT', 'WHERE', 'ORDER BY'],
    businessContext:
      'Account executives need a clean list of Enterprise customers located in the USA or Canada.',
    problemStatement:
      'Return customer_id, full_name (first_name || " " || last_name), country, and city for Enterprise customers in USA or Canada, ordered by customer_id.',
    expectedOutputDescription: 'Columns: customer_id, full_name, country, city',
    starterSql: `-- Filter Enterprise customers in USA or Canada\nSELECT\n  customer_id,\n  first_name || ' ' || last_name AS full_name\nFROM Customers\n`,
    solutionSql: `SELECT
  customer_id,
  first_name || ' ' || last_name AS full_name,
  country,
  city
FROM Customers
WHERE segment = 'Enterprise'
  AND country IN ('USA', 'Canada')
ORDER BY customer_id;`,
    requireOrder: true,
    hints: [
      'Filter both segment and country in the WHERE clause.',
      "Use segment = 'Enterprise' AND country IN ('USA', 'Canada').",
      "SELECT customer_id, first_name || ' ' || last_name AS full_name, country, city FROM Customers WHERE ... ORDER BY customer_id;",
    ],
    explanation:
      'Combining exact equality on segment with IN on country keeps filters readable and index-friendly.',
  },
  {
    id: 'ch_2',
    title: 'Hardware Gross Margin Per Unit',
    moduleId: 'mod_1',
    moduleNumber: 1,
    moduleTitle: 'SQL Foundations & Filtering',
    difficulty: 'Beginner',
    database: 'SalesDB',
    relevantTables: ['Products', 'Categories'],
    concepts: ['SELECT', 'JOIN', 'ORDER BY'],
    businessContext:
      'Merchandising wants to rank Hardware products by per-unit gross margin dollars.',
    problemStatement:
      'Join Products and Categories for department = "Hardware". Return product_name, unit_price, unit_cost, and ROUND(unit_price - unit_cost, 2) AS unit_margin, ordered by unit_margin DESC.',
    expectedOutputDescription: 'Columns: product_name, unit_price, unit_cost, unit_margin',
    starterSql: `SELECT\n  p.product_name\nFROM Products p\nJOIN Categories c ON p.category_id = c.category_id\n`,
    solutionSql: `SELECT
  p.product_name,
  p.unit_price,
  p.unit_cost,
  ROUND(p.unit_price - p.unit_cost, 2) AS unit_margin
FROM Products p
JOIN Categories c ON p.category_id = c.category_id
WHERE c.department = 'Hardware'
ORDER BY unit_margin DESC;`,
    requireOrder: true,
    hints: [
      'Filter on c.department = \'Hardware\' after joining Categories.',
      'Compute ROUND(p.unit_price - p.unit_cost, 2) AS unit_margin.',
      'Order by unit_margin DESC to rank highest-margin hardware first.',
    ],
    explanation:
      'Joining the category lookup table lets you filter by department while computing arithmetic metrics on Products.',
  },
  {
    id: 'ch_3',
    title: 'Active Headcount & Payroll by Department',
    moduleId: 'mod_2',
    moduleNumber: 2,
    moduleTitle: 'Aggregations & Business Grouping',
    difficulty: 'Beginner',
    database: 'HRDB',
    relevantTables: ['Departments', 'Employees'],
    concepts: ['GROUP BY', 'Aggregate', 'JOIN'],
    businessContext:
      'Finance needs active headcount, average salary, and total payroll cost per department.',
    problemStatement:
      'Include only Active employees. Return department_name, headcount, ROUND(AVG(salary), 2) AS avg_salary, and ROUND(SUM(salary), 2) AS total_payroll ordered by total_payroll DESC.',
    expectedOutputDescription: 'Columns: department_name, headcount, avg_salary, total_payroll',
    starterSql: `SELECT\n  d.department_name\nFROM Departments d\nJOIN Employees e ON d.department_id = e.department_id\n`,
    solutionSql: `SELECT
  d.department_name,
  COUNT(*) AS headcount,
  ROUND(AVG(e.salary), 2) AS avg_salary,
  ROUND(SUM(e.salary), 2) AS total_payroll
FROM Departments d
JOIN Employees e ON d.department_id = e.department_id
WHERE e.employment_status = 'Active'
GROUP BY d.department_name
ORDER BY total_payroll DESC;`,
    requireOrder: true,
    hints: [
      "Filter WHERE e.employment_status = 'Active' before grouping.",
      'Group by d.department_name and use COUNT(*), AVG(e.salary), SUM(e.salary).',
      'Wrap averages and sums with ROUND(..., 2) and sort by total_payroll DESC.',
    ],
    explanation:
      'Filtering active employees in WHERE ensures employees on leave do not skew active payroll totals.',
  },
  {
    id: 'ch_4',
    title: 'High-Volume Product Categories',
    moduleId: 'mod_2',
    moduleNumber: 2,
    moduleTitle: 'Aggregations & Business Grouping',
    difficulty: 'Intermediate',
    database: 'SalesDB',
    relevantTables: ['Categories', 'Products', 'OrderDetails', 'Orders'],
    concepts: ['GROUP BY', 'HAVING', 'JOIN'],
    businessContext:
      'Supply chain wants to focus on categories that sold at least 10 fulfilled units.',
    problemStatement:
      'Across Completed and Shipped orders, compute total_units and gross_revenue per category_name, keeping only categories with SUM(quantity) >= 10, ordered by gross_revenue DESC.',
    expectedOutputDescription: 'Columns: category_name, total_units, gross_revenue',
    starterSql: `SELECT\n  c.category_name\nFROM OrderDetails od\n`,
    solutionSql: `SELECT
  c.category_name,
  SUM(od.quantity) AS total_units,
  ROUND(SUM(od.quantity * od.unit_price), 2) AS gross_revenue
FROM OrderDetails od
JOIN Orders o ON od.order_id = o.order_id
JOIN Products p ON od.product_id = p.product_id
JOIN Categories c ON p.category_id = c.category_id
WHERE o.status IN ('Completed', 'Shipped')
GROUP BY c.category_name
HAVING SUM(od.quantity) >= 10
ORDER BY gross_revenue DESC;`,
    requireOrder: true,
    hints: [
      'Filter order statuses in WHERE, not HAVING, because status is a row-level attribute.',
      'Group by c.category_name and aggregate quantity and quantity * unit_price.',
      'Apply HAVING SUM(od.quantity) >= 10 after GROUP BY.',
    ],
    explanation:
      'WHERE filters individual order lines before aggregation, whereas HAVING filters grouped category totals afterward.',
  },
  {
    id: 'ch_5',
    title: 'Customers Without Any Orders',
    moduleId: 'mod_3',
    moduleNumber: 3,
    moduleTitle: 'Relational Joins & Data Integrity',
    difficulty: 'Intermediate',
    database: 'SalesDB',
    relevantTables: ['Customers', 'Orders'],
    concepts: ['LEFT JOIN', 'NULL'],
    businessContext:
      'Lifecycle marketing wants to re-engage signed-up accounts that have never placed an order.',
    problemStatement:
      'Return customer_id, first_name, last_name, country, and signup_date for customers with zero rows in Orders, ordered by signup_date.',
    expectedOutputDescription: 'Columns: customer_id, first_name, last_name, country, signup_date',
    starterSql: `SELECT\n  c.customer_id\nFROM Customers c\n`,
    solutionSql: `SELECT
  c.customer_id,
  c.first_name,
  c.last_name,
  c.country,
  c.signup_date
FROM Customers c
LEFT JOIN Orders o ON c.customer_id = o.customer_id
WHERE o.order_id IS NULL
ORDER BY c.signup_date;`,
    requireOrder: true,
    hints: [
      'Start FROM Customers c and LEFT JOIN Orders o so customers without orders remain.',
      'Rows with no match have NULL in o.order_id.',
      'Filter WHERE o.order_id IS NULL and order by c.signup_date.',
    ],
    explanation:
      'A LEFT JOIN + IS NULL anti-join reliably surfaces zero-activity records without dropping rows from the primary table.',
  },
  {
    id: 'ch_6',
    title: 'Employee & Direct Manager Directory',
    moduleId: 'mod_3',
    moduleNumber: 3,
    moduleTitle: 'Relational Joins & Data Integrity',
    difficulty: 'Intermediate',
    database: 'HRDB',
    relevantTables: ['Employees', 'Departments'],
    concepts: ['LEFT JOIN', 'JOIN'],
    businessContext:
      'HR Ops needs an org directory showing every employee alongside their manager name (or "Executive Lead" if none).',
    problemStatement:
      'Return employee_name, job_title, department_name, and manager_name using COALESCE for top-level leaders, ordered by employee_id.',
    expectedOutputDescription: 'Columns: employee_name, job_title, department_name, manager_name',
    starterSql: `SELECT\n  e.first_name || ' ' || e.last_name AS employee_name\nFROM Employees e\n`,
    solutionSql: `SELECT
  e.first_name || ' ' || e.last_name AS employee_name,
  e.job_title,
  d.department_name,
  COALESCE(m.first_name || ' ' || m.last_name, 'Executive Lead') AS manager_name
FROM Employees e
JOIN Departments d ON e.department_id = d.department_id
LEFT JOIN Employees m ON e.manager_id = m.employee_id
ORDER BY e.employee_id;`,
    requireOrder: true,
    hints: [
      'Self-join Employees e LEFT JOIN Employees m ON e.manager_id = m.employee_id.',
      'Use LEFT JOIN so VPs/Directors with manager_id IS NULL are still returned.',
      "Wrap the manager full name expression in COALESCE(..., 'Executive Lead').",
    ],
    explanation:
      'Self-joins require distinct aliases for the employee and manager instances of the same table.',
  },
  {
    id: 'ch_7',
    title: 'Grain-Safe Campaign Spend vs Revenue (ROAS)',
    moduleId: 'mod_4',
    moduleNumber: 4,
    moduleTitle: 'Subqueries, CTEs & Set Operations',
    difficulty: 'Advanced',
    database: 'MarketingDB',
    relevantTables: ['Campaigns', 'AdSpend', 'Leads', 'Conversions'],
    concepts: ['CTE', 'LEFT JOIN', 'Aggregate'],
    businessContext:
      'Joining AdSpend and Conversions directly multiplies rows because each campaign has multiple months of spend AND multiple conversions!',
    problemStatement:
      'Use two CTEs (SpendByCampaign and RevenueByCampaign) before joining to Campaigns. Return campaign_name, total_spend, total_revenue, and ROUND(total_revenue * 1.0 / total_spend, 2) AS roas, ordered by roas DESC.',
    expectedOutputDescription: 'Columns: campaign_name, total_spend, total_revenue, roas',
    starterSql: `WITH SpendByCampaign AS (\n  SELECT campaign_id, SUM(amount_spent) AS total_spend\n  FROM AdSpend\n  GROUP BY campaign_id\n)\nSELECT * FROM SpendByCampaign;`,
    solutionSql: `WITH SpendByCampaign AS (
  SELECT
    campaign_id,
    ROUND(SUM(amount_spent), 2) AS total_spend
  FROM AdSpend
  GROUP BY campaign_id
),
RevenueByCampaign AS (
  SELECT
    l.campaign_id,
    ROUND(SUM(cv.deal_value), 2) AS total_revenue
  FROM Leads l
  JOIN Conversions cv ON l.lead_id = cv.lead_id
  GROUP BY l.campaign_id
)
SELECT
  c.campaign_name,
  COALESCE(s.total_spend, 0) AS total_spend,
  COALESCE(r.total_revenue, 0) AS total_revenue,
  ROUND(COALESCE(r.total_revenue, 0) * 1.0 / NULLIF(s.total_spend, 0), 2) AS roas
FROM Campaigns c
LEFT JOIN SpendByCampaign s ON c.campaign_id = s.campaign_id
LEFT JOIN RevenueByCampaign r ON c.campaign_id = r.campaign_id
ORDER BY roas DESC;`,
    requireOrder: true,
    hints: [
      'Aggregate AdSpend at campaign_id grain in one CTE, and Leads+Conversions at campaign_id grain in a second CTE.',
      'Join both 1-row-per-campaign CTEs onto Campaigns.',
      'Multiply numerator by 1.0 and guard denominator with NULLIF(s.total_spend, 0).',
    ],
    explanation:
      'Pre-aggregating independent fact tables in separate CTEs prevents fan-out / Cartesian inflation across many-to-many joins.',
  },
  {
    id: 'ch_8',
    title: 'Above-Average Order Value Customers',
    moduleId: 'mod_4',
    moduleNumber: 4,
    moduleTitle: 'Subqueries, CTEs & Set Operations',
    difficulty: 'Intermediate',
    database: 'SalesDB',
    relevantTables: ['Customers', 'Orders', 'OrderDetails'],
    concepts: ['CTE', 'Subquery', 'GROUP BY'],
    businessContext:
      'Finance wants to identify customers whose total fulfilled spend exceeds the average customer spend.',
    problemStatement:
      'Using a CTE of customer fulfilled spend (Completed or Shipped), return customer_id, full_name, and total_spend for customers strictly above the overall average customer spend, ordered by total_spend DESC.',
    expectedOutputDescription: 'Columns: customer_id, full_name, total_spend',
    starterSql: `WITH CustomerSpend AS (\n  SELECT\n    c.customer_id\n  FROM Customers c\n)\n`,
    solutionSql: `WITH CustomerSpend AS (
  SELECT
    c.customer_id,
    c.first_name || ' ' || c.last_name AS full_name,
    ROUND(SUM(od.quantity * od.unit_price), 2) AS total_spend
  FROM Customers c
  JOIN Orders o ON c.customer_id = o.customer_id
  JOIN OrderDetails od ON o.order_id = od.order_id
  WHERE o.status IN ('Completed', 'Shipped')
  GROUP BY c.customer_id, c.first_name, c.last_name
)
SELECT
  customer_id,
  full_name,
  total_spend
FROM CustomerSpend
WHERE total_spend > (SELECT AVG(total_spend) FROM CustomerSpend)
ORDER BY total_spend DESC;`,
    requireOrder: true,
    hints: [
      'Build CustomerSpend first with GROUP BY customer_id.',
      'Compare total_spend > (SELECT AVG(total_spend) FROM CustomerSpend) in the outer WHERE.',
      'Order descending by total_spend.',
    ],
    explanation:
      'A scalar subquery referencing a CTE cleanly compares each customer against the global customer mean.',
  },
  {
    id: 'ch_9',
    title: 'Top Salesperson Per Dealership',
    moduleId: 'mod_5',
    moduleNumber: 5,
    moduleTitle: 'Window Functions & Time-Series Analytics',
    difficulty: 'Advanced',
    database: 'AutoSalesDB',
    relevantTables: ['Dealerships', 'Salespeople', 'VehicleSales'],
    concepts: ['Window Function', 'DENSE_RANK', 'CTE'],
    businessContext:
      'Regional directors want to recognize the highest-revenue salesperson inside each dealership.',
    problemStatement:
      'Aggregate total vehicle sales revenue per dealership and salesperson, then use DENSE_RANK() OVER (PARTITION BY dealership_name ORDER BY total_revenue DESC) to return only rank 1 per dealership, ordered by total_revenue DESC.',
    expectedOutputDescription: 'Columns: dealership_name, full_name, total_revenue, sales_rank',
    starterSql: `WITH RepTotals AS (\n  SELECT\n    d.dealership_name,\n    s.full_name\n  FROM VehicleSales vs\n)\n`,
    solutionSql: `WITH RepTotals AS (
  SELECT
    d.dealership_name,
    s.full_name,
    ROUND(SUM(vs.sale_price), 2) AS total_revenue
  FROM VehicleSales vs
  JOIN Dealerships d ON vs.dealership_id = d.dealership_id
  JOIN Salespeople s ON vs.salesperson_id = s.salesperson_id
  GROUP BY d.dealership_name, s.full_name
),
Ranked AS (
  SELECT
    dealership_name,
    full_name,
    total_revenue,
    DENSE_RANK() OVER (PARTITION BY dealership_name ORDER BY total_revenue DESC) AS sales_rank
  FROM RepTotals
)
SELECT
  dealership_name,
  full_name,
  total_revenue,
  sales_rank
FROM Ranked
WHERE sales_rank = 1
ORDER BY total_revenue DESC;`,
    requireOrder: true,
    hints: [
      'Aggregate total_revenue per dealership and salesperson in a first CTE.',
      'Compute DENSE_RANK() OVER (PARTITION BY dealership_name ORDER BY total_revenue DESC) in a second CTE.',
      'Filter WHERE sales_rank = 1 in the final SELECT.',
    ],
    explanation:
      'Window functions execute after GROUP BY, so wrapping the ranking in a CTE lets you filter sales_rank = 1 cleanly.',
  },
  {
    id: 'ch_10',
    title: 'Monthly Cumulative Revenue Trajectory',
    moduleId: 'mod_5',
    moduleNumber: 5,
    moduleTitle: 'Window Functions & Time-Series Analytics',
    difficulty: 'Interview',
    database: 'SalesDB',
    relevantTables: ['Orders', 'OrderDetails'],
    concepts: ['Window Function', 'CTE', 'Date'],
    businessContext:
      'FP&A tracks both monthly fulfilled revenue and year-to-date cumulative revenue.',
    problemStatement:
      'Group Completed/Shipped orders by order_month (STRFTIME("%Y-%m", order_date)). Return order_month, monthly_revenue, and cumulative_revenue using SUM(monthly_revenue) OVER (ORDER BY order_month), ordered by order_month.',
    expectedOutputDescription: 'Columns: order_month, monthly_revenue, cumulative_revenue',
    starterSql: `WITH MonthlyRev AS (\n  SELECT\n    STRFTIME('%Y-%m', o.order_date) AS order_month\n  FROM Orders o\n)\n`,
    solutionSql: `WITH MonthlyRev AS (
  SELECT
    STRFTIME('%Y-%m', o.order_date) AS order_month,
    ROUND(SUM(od.quantity * od.unit_price), 2) AS monthly_revenue
  FROM Orders o
  JOIN OrderDetails od ON o.order_id = od.order_id
  WHERE o.status IN ('Completed', 'Shipped')
  GROUP BY STRFTIME('%Y-%m', o.order_date)
)
SELECT
  order_month,
  monthly_revenue,
  ROUND(SUM(monthly_revenue) OVER (ORDER BY order_month), 2) AS cumulative_revenue
FROM MonthlyRev
ORDER BY order_month;`,
    requireOrder: true,
    hints: [
      "Extract year-month with STRFTIME('%Y-%m', o.order_date).",
      'Aggregate monthly_revenue first inside a CTE.',
      'Apply SUM(monthly_revenue) OVER (ORDER BY order_month) in the outer query.',
    ],
    explanation:
      'Summing over an ordered window produces a running cumulative curve without self-joining monthly buckets.',
  },
  {
    id: 'ch_11',
    title: 'Month-over-Month Ad Spend Growth %',
    moduleId: 'mod_6',
    moduleNumber: 6,
    moduleTitle: 'Interview Readiness & Production SQL',
    difficulty: 'Interview',
    database: 'MarketingDB',
    relevantTables: ['AdSpend'],
    concepts: ['LAG', 'Window Function', 'CTE'],
    businessContext:
      'Growth leadership wants to monitor total monthly ad spend alongside the previous month spend and MoM % change.',
    problemStatement:
      'Aggregate total_spend per spend_month, use LAG(total_spend) OVER (ORDER BY spend_month) AS prev_month_spend, and compute ROUND((total_spend - prev_month_spend) * 100.0 / NULLIF(prev_month_spend, 0), 2) AS mom_pct_change, ordered by spend_month.',
    expectedOutputDescription: 'Columns: spend_month, total_spend, prev_month_spend, mom_pct_change',
    starterSql: `WITH MonthlySpend AS (\n  SELECT spend_month, SUM(amount_spent) AS total_spend\n  FROM AdSpend\n  GROUP BY spend_month\n)\n`,
    solutionSql: `WITH MonthlySpend AS (
  SELECT
    spend_month,
    ROUND(SUM(amount_spent), 2) AS total_spend
  FROM AdSpend
  GROUP BY spend_month
),
WithPrev AS (
  SELECT
    spend_month,
    total_spend,
    LAG(total_spend) OVER (ORDER BY spend_month) AS prev_month_spend
  FROM MonthlySpend
)
SELECT
  spend_month,
  total_spend,
  prev_month_spend,
  ROUND((total_spend - prev_month_spend) * 100.0 / NULLIF(prev_month_spend, 0), 2) AS mom_pct_change
FROM WithPrev
ORDER BY spend_month;`,
    requireOrder: true,
    hints: [
      'Aggregate AdSpend by spend_month first.',
      'Use LAG(total_spend) OVER (ORDER BY spend_month) to pull prior-month spend.',
      'Use NULLIF(..., 0) in the denominator so month 1 returns NULL instead of an error.',
    ],
    explanation:
      'Combining LAG with NULLIF is a classic SQL interview pattern for safe period-over-period growth reporting.',
  },
  {
    id: 'ch_12',
    title: 'Category Gross Profit & Margin % Audit',
    moduleId: 'mod_6',
    moduleNumber: 6,
    moduleTitle: 'Interview Readiness & Production SQL',
    difficulty: 'Interview',
    database: 'SalesDB',
    relevantTables: ['Categories', 'Products', 'OrderDetails', 'Orders'],
    concepts: ['JOIN', 'GROUP BY', 'Aggregate'],
    businessContext:
      'Executive finance reviews fulfilled revenue, COGS, gross profit, and gross margin % by product category.',
    problemStatement:
      'For Completed and Shipped orders, compute gross_revenue (quantity * od.unit_price), total_cogs (quantity * p.unit_cost), gross_profit, and margin_pct rounded to 2 decimals per category_name, ordered by gross_profit DESC.',
    expectedOutputDescription: 'Columns: category_name, gross_revenue, total_cogs, gross_profit, margin_pct',
    starterSql: `SELECT\n  c.category_name\nFROM OrderDetails od\n`,
    solutionSql: `SELECT
  c.category_name,
  ROUND(SUM(od.quantity * od.unit_price), 2) AS gross_revenue,
  ROUND(SUM(od.quantity * p.unit_cost), 2) AS total_cogs,
  ROUND(SUM(od.quantity * (od.unit_price - p.unit_cost)), 2) AS gross_profit,
  ROUND(SUM(od.quantity * (od.unit_price - p.unit_cost)) * 100.0 / NULLIF(SUM(od.quantity * od.unit_price), 0), 2) AS margin_pct
FROM OrderDetails od
JOIN Orders o ON od.order_id = o.order_id
JOIN Products p ON od.product_id = p.product_id
JOIN Categories c ON p.category_id = c.category_id
WHERE o.status IN ('Completed', 'Shipped')
GROUP BY c.category_name
ORDER BY gross_profit DESC;`,
    requireOrder: true,
    hints: [
      'Multiply quantity by od.unit_price for revenue and by p.unit_cost for COGS.',
      'Subtract COGS from revenue before dividing by SUM(od.quantity * od.unit_price).',
      'Sort descending by gross_profit.',
    ],
    explanation:
      'Computing weighted margin from aggregated profit divided by aggregated revenue avoids averaging-of-averages distortion.',
  },
];
