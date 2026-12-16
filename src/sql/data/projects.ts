export interface ProjectAssignment {
  id: string;
  stepNumber: number;
  title: string;
  businessQuestion: string;
  deliverableSummary: string;
  requiredConcepts: string[];
  starterSql: string;
  verificationSql: string;
  requireOrder?: boolean;
}

export interface AnalystProject {
  id: string;
  title: string;
  domain: string;
  database: 'SalesDB' | 'HRDB' | 'MarketingDB' | 'AutoSalesDB';
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced' | 'Interview';
  estimatedTime: string;
  requiredConcepts: string[];
  scenario: string;
  finalAssessmentNote: string;
  assignments: ProjectAssignment[];
}

export const ANALYST_PROJECTS: AnalystProject[] = [
  {
    id: 'proj_retail_rev',
    title: 'E-Commerce Revenue & Margin Audit',
    domain: 'Retail & E-Commerce Finance',
    database: 'SalesDB',
    difficulty: 'Intermediate',
    estimatedTime: '45 mins',
    requiredConcepts: ['JOIN', 'GROUP BY', 'Aggregate', 'CTE'],
    scenario:
      'The VP of Finance wants a complete breakdown of fulfilled revenue, product category gross margins, and top enterprise accounts before the Q2 board meeting.',
    finalAssessmentNote:
      'All 3 deliverables reconcile line-item discounts and unit costs against Completed and Shipped orders.',
    assignments: [
      {
        id: 'proj_1_s1',
        stepNumber: 1,
        title: 'Category Revenue & Margin',
        businessQuestion:
          'Compute fulfilled gross_revenue, total_cogs, and gross_profit (rounded to 2 decimals) by category_name for Completed and Shipped orders, ordered by gross_profit DESC.',
        deliverableSummary: 'Columns: category_name, gross_revenue, total_cogs, gross_profit',
        requiredConcepts: ['JOIN', 'GROUP BY', 'Aggregate'],
        starterSql: `SELECT\n  c.category_name\nFROM OrderDetails od\nJOIN Orders o ON od.order_id = o.order_id\n`,
        verificationSql: `SELECT
  c.category_name,
  ROUND(SUM(od.quantity * od.unit_price), 2) AS gross_revenue,
  ROUND(SUM(od.quantity * p.unit_cost), 2) AS total_cogs,
  ROUND(SUM(od.quantity * (od.unit_price - p.unit_cost)), 2) AS gross_profit
FROM OrderDetails od
JOIN Orders o ON od.order_id = o.order_id
JOIN Products p ON od.product_id = p.product_id
JOIN Categories c ON p.category_id = c.category_id
WHERE o.status IN ('Completed', 'Shipped')
GROUP BY c.category_name
ORDER BY gross_profit DESC;`,
        requireOrder: true,
      },
      {
        id: 'proj_1_s2',
        stepNumber: 2,
        title: 'Monthly Net Revenue Trend',
        businessQuestion:
          'Compute monthly order_count and net_revenue (after order discount_pct) per order_month (STRFTIME("%Y-%m", order_date)) for Completed and Shipped orders, ordered by order_month.',
        deliverableSummary: 'Columns: order_month, order_count, net_revenue',
        requiredConcepts: ['JOIN', 'GROUP BY', 'Date'],
        starterSql: `SELECT\n  STRFTIME('%Y-%m', o.order_date) AS order_month\nFROM Orders o\n`,
        verificationSql: `SELECT
  STRFTIME('%Y-%m', o.order_date) AS order_month,
  COUNT(DISTINCT o.order_id) AS order_count,
  ROUND(SUM(od.quantity * od.unit_price * (1 - o.discount_pct / 100.0)), 2) AS net_revenue
FROM Orders o
JOIN OrderDetails od ON o.order_id = od.order_id
WHERE o.status IN ('Completed', 'Shipped')
GROUP BY STRFTIME('%Y-%m', o.order_date)
ORDER BY order_month;`,
        requireOrder: true,
      },
      {
        id: 'proj_1_s3',
        stepNumber: 3,
        title: 'Top 5 Customers by Net Spend',
        businessQuestion:
          'Return the top 5 customers (customer_id, full_name, country, net_spend) across Completed and Shipped orders, ordered by net_spend DESC.',
        deliverableSummary: 'Columns: customer_id, full_name, country, net_spend (LIMIT 5)',
        requiredConcepts: ['JOIN', 'GROUP BY', 'LIMIT'],
        starterSql: `SELECT\n  c.customer_id,\n  c.first_name || ' ' || c.last_name AS full_name\nFROM Customers c\n`,
        verificationSql: `SELECT
  c.customer_id,
  c.first_name || ' ' || c.last_name AS full_name,
  c.country,
  ROUND(SUM(od.quantity * od.unit_price * (1 - o.discount_pct / 100.0)), 2) AS net_spend
FROM Customers c
JOIN Orders o ON c.customer_id = o.customer_id
JOIN OrderDetails od ON o.order_id = od.order_id
WHERE o.status IN ('Completed', 'Shipped')
GROUP BY c.customer_id, full_name, c.country
ORDER BY net_spend DESC
LIMIT 5;`,
        requireOrder: true,
      },
    ],
  },
  {
    id: 'proj_hr_comp',
    title: 'Workforce Compensation & Hybrid Audit',
    domain: 'People Analytics & HR Ops',
    database: 'HRDB',
    difficulty: 'Intermediate',
    estimatedTime: '40 mins',
    requiredConcepts: ['JOIN', 'LEFT JOIN', 'Window Function', 'LAG'],
    scenario:
      'People Analytics is auditing departmental salary fairness, historical raise velocity, and March 2025 hybrid attendance.',
    finalAssessmentNote:
      'Combines organizational self-joins, salary history windows, and workforce attendance logs.',
    assignments: [
      {
        id: 'proj_2_s1',
        stepNumber: 1,
        title: 'Department Headcount & Salary Range',
        businessQuestion:
          'For Active employees, return department_name, headcount, MIN(salary) AS min_salary, MAX(salary) AS max_salary, and ROUND(AVG(salary), 2) AS avg_salary ordered by avg_salary DESC.',
        deliverableSummary: 'Columns: department_name, headcount, min_salary, max_salary, avg_salary',
        requiredConcepts: ['JOIN', 'GROUP BY', 'Aggregate'],
        starterSql: `SELECT\n  d.department_name\nFROM Departments d\nJOIN Employees e ON d.department_id = e.department_id\n`,
        verificationSql: `SELECT
  d.department_name,
  COUNT(*) AS headcount,
  MIN(e.salary) AS min_salary,
  MAX(e.salary) AS max_salary,
  ROUND(AVG(e.salary), 2) AS avg_salary
FROM Departments d
JOIN Employees e ON d.department_id = e.department_id
WHERE e.employment_status = 'Active'
GROUP BY d.department_name
ORDER BY avg_salary DESC;`,
        requireOrder: true,
      },
      {
        id: 'proj_2_s2',
        stepNumber: 2,
        title: 'Total Compensation Growth Per Employee',
        businessQuestion:
          'From SalaryHistory joined to Employees, return employee_id, full_name, MIN(annual_salary) AS starting_salary, MAX(annual_salary) AS latest_salary, and ROUND((MAX(annual_salary) - MIN(annual_salary)) * 100.0 / MIN(annual_salary), 1) AS total_growth_pct ordered by total_growth_pct DESC.',
        deliverableSummary: 'Columns: employee_id, full_name, starting_salary, latest_salary, total_growth_pct',
        requiredConcepts: ['JOIN', 'GROUP BY', 'Aggregate'],
        starterSql: `SELECT\n  e.employee_id\nFROM SalaryHistory sh\nJOIN Employees e ON sh.employee_id = e.employee_id\n`,
        verificationSql: `SELECT
  e.employee_id,
  e.first_name || ' ' || e.last_name AS full_name,
  MIN(sh.annual_salary) AS starting_salary,
  MAX(sh.annual_salary) AS latest_salary,
  ROUND((MAX(sh.annual_salary) - MIN(sh.annual_salary)) * 100.0 / MIN(sh.annual_salary), 1) AS total_growth_pct
FROM SalaryHistory sh
JOIN Employees e ON sh.employee_id = e.employee_id
GROUP BY e.employee_id, full_name
ORDER BY total_growth_pct DESC;`,
        requireOrder: true,
      },
      {
        id: 'proj_2_s3',
        stepNumber: 3,
        title: 'Hybrid Remote Ratio by Employee',
        businessQuestion:
          'Join Attendance and Employees for 2025-03. Return employee_id, full_name, days_present, days_remote, and ROUND(days_remote * 100.0 / (days_present + days_remote), 1) AS remote_share_pct ordered by remote_share_pct DESC.',
        deliverableSummary: 'Columns: employee_id, full_name, days_present, days_remote, remote_share_pct',
        requiredConcepts: ['JOIN', 'WHERE', 'ORDER BY'],
        starterSql: `SELECT\n  e.employee_id\nFROM Attendance a\nJOIN Employees e ON a.employee_id = e.employee_id\n`,
        verificationSql: `SELECT
  e.employee_id,
  e.first_name || ' ' || e.last_name AS full_name,
  a.days_present,
  a.days_remote,
  ROUND(a.days_remote * 100.0 / (a.days_present + a.days_remote), 1) AS remote_share_pct
FROM Attendance a
JOIN Employees e ON a.employee_id = e.employee_id
WHERE a.work_month = '2025-03'
ORDER BY remote_share_pct DESC;`,
        requireOrder: true,
      },
    ],
  },
  {
    id: 'proj_mkt_roas',
    title: 'Growth Marketing Attribution & ROAS',
    domain: 'Growth & Performance Marketing',
    database: 'MarketingDB',
    difficulty: 'Advanced',
    estimatedTime: '50 mins',
    requiredConcepts: ['CTE', 'LEFT JOIN', 'LAG', 'Aggregate'],
    scenario:
      'The CMO needs a grain-safe attribution model reconciling multi-month ad spend, lead conversion rates, and deal revenue across channels.',
    finalAssessmentNote:
      'Demonstrates fan-out-safe multi-CTE architecture and MoM spend tracking.',
    assignments: [
      {
        id: 'proj_3_s1',
        stepNumber: 1,
        title: 'Channel CTR & CPC Metrics',
        businessQuestion:
          'Join AdSpend, Campaigns, and Channels. Return channel_name, ROUND(SUM(amount_spent), 2) AS total_spend, SUM(clicks) AS total_clicks, ROUND(SUM(clicks) * 100.0 / SUM(impressions), 2) AS ctr_pct, and ROUND(SUM(amount_spent) * 1.0 / SUM(clicks), 2) AS cpc ordered by total_spend DESC.',
        deliverableSummary: 'Columns: channel_name, total_spend, total_clicks, ctr_pct, cpc',
        requiredConcepts: ['JOIN', 'GROUP BY', 'Aggregate'],
        starterSql: `SELECT\n  ch.channel_name\nFROM AdSpend a\n`,
        verificationSql: `SELECT
  ch.channel_name,
  ROUND(SUM(a.amount_spent), 2) AS total_spend,
  SUM(a.clicks) AS total_clicks,
  ROUND(SUM(a.clicks) * 100.0 / SUM(a.impressions), 2) AS ctr_pct,
  ROUND(SUM(a.amount_spent) * 1.0 / SUM(a.clicks), 2) AS cpc
FROM AdSpend a
JOIN Campaigns c ON a.campaign_id = c.campaign_id
JOIN Channels ch ON c.channel_id = ch.channel_id
GROUP BY ch.channel_name
ORDER BY total_spend DESC;`,
        requireOrder: true,
      },
      {
        id: 'proj_3_s2',
        stepNumber: 2,
        title: 'Grain-Safe Campaign ROAS Scorecard',
        businessQuestion:
          'Use separate Spend and Revenue CTEs at campaign_id grain before joining Campaigns. Return campaign_name, total_spend, total_revenue, and ROUND(total_revenue * 1.0 / NULLIF(total_spend, 0), 2) AS roas ordered by roas DESC.',
        deliverableSummary: 'Columns: campaign_name, total_spend, total_revenue, roas',
        requiredConcepts: ['CTE', 'LEFT JOIN', 'Aggregate'],
        starterSql: `WITH Spend AS (\n  SELECT campaign_id, SUM(amount_spent) AS total_spend\n  FROM AdSpend GROUP BY campaign_id\n)\n`,
        verificationSql: `WITH Spend AS (
  SELECT campaign_id, ROUND(SUM(amount_spent), 2) AS total_spend
  FROM AdSpend GROUP BY campaign_id
),
Rev AS (
  SELECT l.campaign_id, ROUND(SUM(cv.deal_value), 2) AS total_revenue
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
LEFT JOIN Spend s ON c.campaign_id = s.campaign_id
LEFT JOIN Rev r ON c.campaign_id = r.campaign_id
ORDER BY roas DESC;`,
        requireOrder: true,
      },
      {
        id: 'proj_3_s3',
        stepNumber: 3,
        title: 'Plan Tier Deal Mix',
        businessQuestion:
          'Group Conversions by plan_tier to return plan_tier, deal_count, ROUND(SUM(deal_value), 2) AS total_arr, and ROUND(AVG(deal_value), 2) AS avg_deal_size ordered by total_arr DESC.',
        deliverableSummary: 'Columns: plan_tier, deal_count, total_arr, avg_deal_size',
        requiredConcepts: ['GROUP BY', 'Aggregate'],
        starterSql: `SELECT\n  plan_tier\nFROM Conversions\n`,
        verificationSql: `SELECT
  plan_tier,
  COUNT(*) AS deal_count,
  ROUND(SUM(deal_value), 2) AS total_arr,
  ROUND(AVG(deal_value), 2) AS avg_deal_size
FROM Conversions
GROUP BY plan_tier
ORDER BY total_arr DESC;`,
        requireOrder: true,
      },
    ],
  },
  {
    id: 'proj_auto_network',
    title: 'Dealership Network Sales & EV Adoption',
    domain: 'Automotive Retail Analytics',
    database: 'AutoSalesDB',
    difficulty: 'Advanced',
    estimatedTime: '45 mins',
    requiredConcepts: ['JOIN', 'Window Function', 'DENSE_RANK', 'CASE WHEN'],
    scenario:
      'Apex Motors executives want to evaluate regional dealership performance, salesperson rankings, and EV/Hybrid adoption.',
    finalAssessmentNote:
      'Uses AutoSalesDB with window ranking and MSRP discount variance.',
    assignments: [
      {
        id: 'proj_4_s1',
        stepNumber: 1,
        title: 'Regional Revenue & EV Share',
        businessQuestion:
          'Join VehicleSales, Dealerships, and Vehicles. Group by region returning region, units_sold, ROUND(SUM(sale_price), 2) AS total_revenue, and ROUND(SUM(CASE WHEN fuel_type = "EV" THEN 1 ELSE 0 END) * 100.0 / COUNT(*), 1) AS ev_share_pct ordered by total_revenue DESC.',
        deliverableSummary: 'Columns: region, units_sold, total_revenue, ev_share_pct',
        requiredConcepts: ['JOIN', 'GROUP BY', 'CASE WHEN'],
        starterSql: `SELECT\n  d.region\nFROM VehicleSales vs\n`,
        verificationSql: `SELECT
  d.region,
  COUNT(*) AS units_sold,
  ROUND(SUM(vs.sale_price), 2) AS total_revenue,
  ROUND(SUM(CASE WHEN v.fuel_type = 'EV' THEN 1 ELSE 0 END) * 100.0 / COUNT(*), 1) AS ev_share_pct
FROM VehicleSales vs
JOIN Dealerships d ON vs.dealership_id = d.dealership_id
JOIN Vehicles v ON vs.vehicle_id = v.vehicle_id
GROUP BY d.region
ORDER BY total_revenue DESC;`,
        requireOrder: true,
      },
      {
        id: 'proj_4_s2',
        stepNumber: 2,
        title: 'Top Salesperson Per Dealership',
        businessQuestion:
          'Aggregate total_revenue per dealership_name and full_name, then filter with DENSE_RANK() OVER (PARTITION BY dealership_name ORDER BY total_revenue DESC) = 1 ordered by total_revenue DESC.',
        deliverableSummary: 'Columns: dealership_name, full_name, total_revenue, sales_rank',
        requiredConcepts: ['CTE', 'Window Function', 'DENSE_RANK'],
        starterSql: `WITH Totals AS (\n  SELECT d.dealership_name, s.full_name, SUM(vs.sale_price) AS total_revenue\n  FROM VehicleSales vs\n  JOIN Dealerships d ON vs.dealership_id = d.dealership_id\n  JOIN Salespeople s ON vs.salesperson_id = s.salesperson_id\n  GROUP BY d.dealership_name, s.full_name\n)\n`,
        verificationSql: `WITH Totals AS (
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
  FROM Totals
)
SELECT dealership_name, full_name, total_revenue, sales_rank
FROM Ranked
WHERE sales_rank = 1
ORDER BY total_revenue DESC;`,
        requireOrder: true,
      },
      {
        id: 'proj_4_s3',
        stepNumber: 3,
        title: 'Model Average Discount Off MSRP',
        businessQuestion:
          'Join VehicleSales and Vehicles, group by make and model, returning make, model, units_sold, ROUND(AVG(v.msrp - vs.sale_price), 2) AS avg_discount ordered by avg_discount DESC.',
        deliverableSummary: 'Columns: make, model, units_sold, avg_discount',
        requiredConcepts: ['JOIN', 'GROUP BY', 'Aggregate'],
        starterSql: `SELECT\n  v.make, v.model\nFROM VehicleSales vs\nJOIN Vehicles v ON vs.vehicle_id = v.vehicle_id\n`,
        verificationSql: `SELECT
  v.make,
  v.model,
  COUNT(*) AS units_sold,
  ROUND(AVG(v.msrp - vs.sale_price), 2) AS avg_discount
FROM VehicleSales vs
JOIN Vehicles v ON vs.vehicle_id = v.vehicle_id
GROUP BY v.make, v.model
ORDER BY avg_discount DESC;`,
        requireOrder: true,
      },
    ],
  },
  {
    id: 'proj_cohort_ltv',
    title: 'Customer Retention & Cohort LTV Study',
    domain: 'Customer Lifecycle Analytics',
    database: 'SalesDB',
    difficulty: 'Interview',
    estimatedTime: '45 mins',
    requiredConcepts: ['LEFT JOIN', 'CTE', 'Window Function', 'CASE WHEN'],
    scenario:
      'The Growth & Retention team wants to identify dormant signups, segment repeat purchase rates, and rank high-value cohorts.',
    finalAssessmentNote:
      'Focuses on LEFT JOIN safety, cohort bucketing, and customer Pareto contribution.',
    assignments: [
      {
        id: 'proj_5_s1',
        stepNumber: 1,
        title: 'Signup Cohort Retention Summary',
        businessQuestion:
          'Group Customers LEFT JOIN Orders (fulfilled statuses only in ON) by signup_month (STRFTIME("%Y-%m", c.signup_date)) returning signup_month, signups, and buyers_with_orders (COUNT DISTINCT o.customer_id) ordered by signup_month.',
        deliverableSummary: 'Columns: signup_month, signups, buyers_with_orders',
        requiredConcepts: ['LEFT JOIN', 'GROUP BY', 'Date'],
        starterSql: `SELECT\n  STRFTIME('%Y-%m', c.signup_date) AS signup_month\nFROM Customers c\n`,
        verificationSql: `SELECT
  STRFTIME('%Y-%m', c.signup_date) AS signup_month,
  COUNT(DISTINCT c.customer_id) AS signups,
  COUNT(DISTINCT o.customer_id) AS buyers_with_orders
FROM Customers c
LEFT JOIN Orders o
  ON c.customer_id = o.customer_id
  AND o.status IN ('Completed', 'Shipped')
GROUP BY STRFTIME('%Y-%m', c.signup_date)
ORDER BY signup_month;`,
        requireOrder: true,
      },
      {
        id: 'proj_5_s2',
        stepNumber: 2,
        title: 'Dormant & Churned Customer List',
        businessQuestion:
          'Find customers who have zero Completed or Shipped orders (including those with only Cancelled/Returned or no orders at all). Return customer_id, full_name, segment, signup_date ordered by customer_id.',
        deliverableSummary: 'Columns: customer_id, full_name, segment, signup_date',
        requiredConcepts: ['LEFT JOIN', 'NULL'],
        starterSql: `SELECT\n  c.customer_id\nFROM Customers c\n`,
        verificationSql: `SELECT
  c.customer_id,
  c.first_name || ' ' || c.last_name AS full_name,
  c.segment,
  c.signup_date
FROM Customers c
LEFT JOIN Orders o
  ON c.customer_id = o.customer_id
  AND o.status IN ('Completed', 'Shipped')
WHERE o.order_id IS NULL
ORDER BY c.customer_id;`,
        requireOrder: true,
      },
    ],
  },
  {
    id: 'proj_exec_scorecard',
    title: 'Executive Cross-Channel Revenue Ops',
    domain: 'Revenue Operations (RevOps)',
    database: 'SalesDB',
    difficulty: 'Interview',
    estimatedTime: '40 mins',
    requiredConcepts: ['CTE', 'Window Function', 'LAG', 'UNION ALL'],
    scenario:
      'RevOps needs a quarterly-ready dashboard covering channel revenue shares, MoM velocity, and payment settlement accuracy.',
    finalAssessmentNote:
      'End-to-end production SQL patterns tested in senior Data Analyst interviews.',
    assignments: [
      {
        id: 'proj_6_s1',
        stepNumber: 1,
        title: 'Channel Share of Gross Revenue',
        businessQuestion:
          'Aggregate gross_revenue per sales_channel for Completed/Shipped orders in a CTE, then compute channel_share_pct = ROUND(gross_revenue * 100.0 / SUM(gross_revenue) OVER (), 1) ordered by gross_revenue DESC.',
        deliverableSummary: 'Columns: sales_channel, gross_revenue, channel_share_pct',
        requiredConcepts: ['CTE', 'Window Function', 'GROUP BY'],
        starterSql: `WITH ChannelRev AS (\n  SELECT o.sales_channel, SUM(od.quantity * od.unit_price) AS gross_revenue\n  FROM Orders o JOIN OrderDetails od ON o.order_id = od.order_id\n  WHERE o.status IN ('Completed', 'Shipped')\n  GROUP BY o.sales_channel\n)\n`,
        verificationSql: `WITH ChannelRev AS (
  SELECT
    o.sales_channel,
    ROUND(SUM(od.quantity * od.unit_price), 2) AS gross_revenue
  FROM Orders o
  JOIN OrderDetails od ON o.order_id = od.order_id
  WHERE o.status IN ('Completed', 'Shipped')
  GROUP BY o.sales_channel
)
SELECT
  sales_channel,
  gross_revenue,
  ROUND(gross_revenue * 100.0 / SUM(gross_revenue) OVER (), 1) AS channel_share_pct
FROM ChannelRev
ORDER BY gross_revenue DESC;`,
        requireOrder: true,
      },
      {
        id: 'proj_6_s2',
        stepNumber: 2,
        title: 'Payment Method Settlement Mix',
        businessQuestion:
          'From Payments where payment_status = "Paid", return payment_method, COUNT(*) AS tx_count, ROUND(SUM(amount), 2) AS total_settled, and ROUND(SUM(amount) * 100.0 / SUM(SUM(amount)) OVER (), 1) AS pct_of_settled ordered by total_settled DESC.',
        deliverableSummary: 'Columns: payment_method, tx_count, total_settled, pct_of_settled',
        requiredConcepts: ['Window Function', 'GROUP BY', 'Aggregate'],
        starterSql: `SELECT\n  payment_method\nFROM Payments\nWHERE payment_status = 'Paid'\n`,
        verificationSql: `SELECT
  payment_method,
  COUNT(*) AS tx_count,
  ROUND(SUM(amount), 2) AS total_settled,
  ROUND(SUM(amount) * 100.0 / SUM(SUM(amount)) OVER (), 1) AS pct_of_settled
FROM Payments
WHERE payment_status = 'Paid'
GROUP BY payment_method
ORDER BY total_settled DESC;`,
        requireOrder: true,
      },
    ],
  },
];
