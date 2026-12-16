import { toCellKey } from './excelEngine';
import type { CellData, CellStyle, WorkbookData, WorksheetData } from './types';

export function makeSheetFromRows(
  id: string,
  name: string,
  rows: (string | number | boolean | null)[][],
  options?: {
    headerBg?: string;
    colFormats?: Record<number, CellStyle>;
    colWidths?: Record<number, number>;
    freezeRow?: number;
  }
): WorksheetData {
  const cells: Record<string, CellData> = {};
  const headerStyle: CellStyle = {
    bold: true,
    bgColor: options?.headerBg || '#1E293B',
    fontColor: '#F8FAFC',
    borders: { bottom: true },
  };

  for (let r = 0; r < rows.length; r++) {
    const row = rows[r];
    for (let c = 0; c < row.length; c++) {
      const val = row[c];
      if (val === null || val === undefined || val === '') continue;
      const key = toCellKey(r, c);
      if (r === 0) {
        cells[key] = { raw: val, style: headerStyle };
      } else {
        const colFmt = options?.colFormats?.[c];
        cells[key] = colFmt ? { raw: val, style: { ...colFmt } } : { raw: val };
      }
    }
  }

  return {
    id,
    name,
    cells,
    colWidths: options?.colWidths || {},
    rowHeights: {},
    hiddenCols: [],
    hiddenRows: [],
    merges: [],
    freezeRow: options?.freezeRow ?? 1,
    freezeCol: 0,
    conditionalFormats: [],
    validations: [],
  };
}

export function createSampleWorkbooks(): WorkbookData[] {
  const now = new Date().toISOString();

  // 1. Retail Sales Workbook (Multi-sheet: Orders, Products, Customers, Dashboard Summary)
  const ordersSheet = makeSheetFromRows(
    'sh_orders',
    'Orders',
    [
      ['OrderID', 'OrderDate', 'CustomerID', 'ProductID', 'Region', 'Channel', 'Quantity', 'UnitPrice', 'Discount', 'Revenue'],
      ['ORD-1001', '2026-01-05', 'CUST-01', 'PRD-01', 'North', 'Online', 2, 129.99, 0.05, '=G2*H2*(1-I2)'],
      ['ORD-1002', '2026-01-08', 'CUST-02', 'PRD-03', 'West', 'Direct', 5, 49.50, 0, '=G3*H3*(1-I3)'],
      ['ORD-1003', '2026-01-12', 'CUST-03', 'PRD-02', 'South', 'Partner', 1, 299.00, 0.10, '=G4*H4*(1-I4)'],
      ['ORD-1004', '2026-01-18', 'CUST-04', 'PRD-04', 'East', 'Online', 4, 79.00, 0, '=G5*H5*(1-I5)'],
      ['ORD-1005', '2026-02-02', 'CUST-01', 'PRD-05', 'North', 'Online', 3, 159.00, 0.05, '=G6*H6*(1-I6)'],
      ['ORD-1006', '2026-02-09', 'CUST-05', 'PRD-01', 'West', 'Direct', 2, 129.99, 0, '=G7*H7*(1-I7)'],
      ['ORD-1007', '2026-02-14', 'CUST-06', 'PRD-02', 'East', 'Online', 2, 299.00, 0.10, '=G8*H8*(1-I8)'],
      ['ORD-1008', '2026-02-22', 'CUST-02', 'PRD-06', 'West', 'Partner', 6, 35.00, 0, '=G9*H9*(1-I9)'],
      ['ORD-1009', '2026-03-04', 'CUST-03', 'PRD-04', 'South', 'Online', 3, 79.00, 0.05, '=G10*H10*(1-I10)'],
      ['ORD-1010', '2026-03-11', 'CUST-04', 'PRD-03', 'East', 'Direct', 8, 49.50, 0.10, '=G11*H11*(1-I11)'],
      ['ORD-1011', '2026-03-19', 'CUST-05', 'PRD-05', 'West', 'Online', 2, 159.00, 0, '=G12*H12*(1-I12)'],
      ['ORD-1012', '2026-03-25', 'CUST-06', 'PRD-01', 'East', 'Partner', 4, 129.99, 0.05, '=G13*H13*(1-I13)'],
    ],
    {
      headerBg: '#065F46',
      colFormats: {
        6: { numberFormat: 'number', align: 'right' },
        7: { numberFormat: 'currency', align: 'right' },
        8: { numberFormat: 'percentage', align: 'right' },
        9: { numberFormat: 'currency', align: 'right', bold: true },
      },
      colWidths: { 0: 105, 1: 110, 2: 110, 3: 105, 4: 85, 5: 90, 9: 115 },
    }
  );

  const productsSheet = makeSheetFromRows(
    'sh_products',
    'Products',
    [
      ['ProductID', 'ProductName', 'Category', 'UnitPrice', 'UnitCost', 'StockQty'],
      ['PRD-01', 'Ergonomic Mouse Pro', 'Peripherals', 129.99, 54.00, 145],
      ['PRD-02', '27" 4K Analytics Monitor', 'Monitors', 299.00, 165.00, 42],
      ['PRD-03', 'USB-C Hub Dock', 'Accessories', 49.50, 18.00, 230],
      ['PRD-04', 'Mechanical Keyboard', 'Peripherals', 79.00, 32.50, 88],
      ['PRD-05', 'Noise-Canceling Headset', 'Audio', 159.00, 68.00, 64],
      ['PRD-06', 'Laptop Desk Stand', 'Accessories', 35.00, 12.00, 310],
    ],
    {
      headerBg: '#065F46',
      colFormats: {
        3: { numberFormat: 'currency', align: 'right' },
        4: { numberFormat: 'currency', align: 'right' },
        5: { numberFormat: 'number', align: 'right' },
      },
      colWidths: { 1: 200, 2: 120 },
    }
  );

  const customersSheet = makeSheetFromRows(
    'sh_customers',
    'Customers',
    [
      ['CustomerID', 'CustomerName', 'Segment', 'Country', 'SignupDate'],
      ['CUST-01', 'Northwind Analytics', 'Enterprise', 'USA', '2024-06-15'],
      ['CUST-02', 'Pacific Retail Co', 'SMB', 'USA', '2024-09-01'],
      ['CUST-03', 'Sunbelt Logistics', 'Mid-Market', 'Canada', '2025-01-20'],
      ['CUST-04', 'Atlantic Cloud Ltd', 'Enterprise', 'UK', '2025-03-10'],
      ['CUST-05', 'Sierra Health Group', 'Mid-Market', 'USA', '2025-05-14'],
      ['CUST-06', 'Metro FinTech', 'Enterprise', 'Germany', '2025-08-22'],
    ],
    {
      headerBg: '#065F46',
      colWidths: { 1: 185, 2: 115, 4: 110 },
    }
  );

  const summarySheet = makeSheetFromRows(
    'sh_summary',
    'Executive Summary',
    [
      ['KPI Metric', 'Formula Result', 'Target', 'Status'],
      ['Total Orders', '=COUNTA(Orders!A2:A13)', 10, '=IF(B2>=C2,"On Track","Behind")'],
      ['Total Units Sold', '=SUM(Orders!G2:G13)', 35, '=IF(B3>=C3,"On Track","Behind")'],
      ['Total Gross Revenue', '=SUM(Orders!J2:J13)', 3500, '=IF(B4>=C4,"On Track","Behind")'],
      ['Average Order Value', '=AVERAGE(Orders!J2:J13)', 250, '=IF(B5>=C5,"On Track","Behind")'],
      ['Online Revenue', '=SUMIF(Orders!F2:F13,"Online",Orders!J2:J13)', 1800, '=IF(B6>=C6,"On Track","Behind")'],
    ],
    {
      headerBg: '#0F172A',
      colFormats: {
        1: { numberFormat: 'number', align: 'right', bold: true },
        2: { numberFormat: 'number', align: 'right' },
      },
      colWidths: { 0: 195, 1: 135, 2: 110, 3: 115 },
    }
  );
  // Format currency rows in summary
  summarySheet.cells['B4'].style = { numberFormat: 'currency', align: 'right', bold: true };
  summarySheet.cells['C4'].style = { numberFormat: 'currency', align: 'right' };
  summarySheet.cells['B5'].style = { numberFormat: 'currency', align: 'right', bold: true };
  summarySheet.cells['C5'].style = { numberFormat: 'currency', align: 'right' };
  summarySheet.cells['B6'].style = { numberFormat: 'currency', align: 'right', bold: true };
  summarySheet.cells['C6'].style = { numberFormat: 'currency', align: 'right' };

  const retailWb: WorkbookData = {
    id: 'wb_retail_sales',
    name: 'Retail Sales Workbook',
    description: 'Multi-sheet retail orders, products, customers, and executive KPI summary.',
    isSample: true,
    activeSheetId: ordersSheet.id,
    sheets: [ordersSheet, productsSheet, customersSheet, summarySheet],
    tables: [
      {
        id: 'tbl_orders',
        name: 'OrdersTable',
        sheetName: 'Orders',
        range: 'A1:J13',
        headers: ['OrderID', 'OrderDate', 'CustomerID', 'ProductID', 'Region', 'Channel', 'Quantity', 'UnitPrice', 'Discount', 'Revenue'],
      },
    ],
    charts: [
      {
        id: 'ch_rev_summary',
        title: 'Online vs Total Revenue',
        type: 'column',
        sheetName: 'Orders',
        labelRange: 'A2:A13',
        seriesRanges: [{ name: 'Revenue', range: 'J2:J13', color: '#10B981' }],
        showLegend: true,
      },
    ],
    pivots: [
      {
        id: 'piv_region_channel',
        name: 'Revenue by Region & Channel',
        sourceSheet: 'Orders',
        sourceRange: 'A1:J13',
        rowField: 'Region',
        colField: 'Channel',
        valueField: 'Revenue',
        aggregation: 'SUM',
        slicerField: 'Region',
      },
    ],
    createdAt: now,
    updatedAt: now,
  };

  // 2. HR & Payroll Workbook
  const empSheet = makeSheetFromRows(
    'sh_employees',
    'Employees',
    [
      ['EmpID', 'FullName', 'Department', 'Role', 'BaseSalary', 'BonusPct', 'TotalComp', 'Rating', 'HireDate'],
      ['EMP-101', 'Elena Rostova', 'Analytics', 'Senior BI Analyst', 105000, 0.12, '=E2*(1+F2)', 4.8, '2022-03-14'],
      ['EMP-102', 'Marcus Vance', 'Engineering', 'Data Engineer', 118000, 0.10, '=E3*(1+F3)', 4.6, '2021-11-01'],
      ['EMP-103', 'Priya Nair', 'Finance', 'FP&A Analyst', 88000, 0.08, '=E4*(1+F4)', 4.4, '2023-05-20'],
      ['EMP-104', 'Liam OConnor', 'Sales', 'Revenue Ops', 82000, 0.15, '=E5*(1+F5)', 4.1, '2024-01-08'],
      ['EMP-105', 'Sofia Chen', 'Analytics', 'Junior Analyst', 72000, 0.06, '=E6*(1+F6)', 4.5, '2024-07-15'],
      ['EMP-106', 'David Kim', 'Marketing', 'Growth Analyst', 91000, 0.10, '=E7*(1+F7)', 3.9, '2023-09-12'],
      ['EMP-107', 'Amara Okafor', 'Engineering', 'Analytics Eng', 112000, 0.12, '=E8*(1+F8)', 4.9, '2022-08-01'],
      ['EMP-108', 'Lucas Meyer', 'Finance', 'Controller', 124000, 0.14, '=E9*(1+F9)', 4.7, '2020-04-18'],
    ],
    {
      headerBg: '#1D4ED8',
      colFormats: {
        4: { numberFormat: 'currency', align: 'right' },
        5: { numberFormat: 'percentage', align: 'right' },
        6: { numberFormat: 'currency', align: 'right', bold: true },
        7: { numberFormat: 'number', align: 'right' },
      },
      colWidths: { 1: 155, 2: 115, 3: 155, 4: 115, 6: 115 },
    }
  );

  const hrWb: WorkbookData = {
    id: 'wb_hr_payroll',
    name: 'HR & Payroll Workbook',
    description: 'Employee compensation, department budgets, bonus tiers, and performance ratings.',
    isSample: true,
    activeSheetId: empSheet.id,
    sheets: [empSheet],
    tables: [],
    charts: [
      {
        id: 'ch_hr_salary',
        title: 'Total Compensation by Employee',
        type: 'bar',
        sheetName: 'Employees',
        labelRange: 'B2:B9',
        seriesRanges: [{ name: 'Total Comp', range: 'G2:G9', color: '#0EA5E9' }],
        showLegend: false,
      },
    ],
    pivots: [
      {
        id: 'piv_hr_dept',
        name: 'Payroll by Department',
        sourceSheet: 'Employees',
        sourceRange: 'A1:I9',
        rowField: 'Department',
        valueField: 'TotalComp',
        aggregation: 'AVERAGE',
      },
    ],
    createdAt: now,
    updatedAt: now,
  };

  // 3. Marketing Attribution & ROAS Workbook
  const mktSheet = makeSheetFromRows(
    'sh_campaigns',
    'Campaigns',
    [
      ['CampaignID', 'Month', 'Channel', 'CampaignName', 'AdSpend', 'Clicks', 'Conversions', 'Revenue', 'ROAS', 'ConvRate'],
      ['CMP-01', '2026-01', 'Google Ads', 'Brand Search Q1', 4200, 8400, 420, 21000, '=H2/E2', '=G2/F2'],
      ['CMP-02', '2026-01', 'LinkedIn', 'B2B CFO Outreach', 6500, 3100, 95, 19500, '=H3/E3', '=G3/F3'],
      ['CMP-03', '2026-02', 'Meta Ads', 'Retargeting Core', 3800, 9200, 310, 14800, '=H4/E4', '=G4/F4'],
      ['CMP-04', '2026-02', 'Google Ads', 'Non-Brand SQL Tools', 5400, 6800, 290, 18900, '=H5/E5', '=G5/F5'],
      ['CMP-05', '2026-03', 'Email', 'Webinar Nurture', 1100, 4100, 245, 16200, '=H6/E6', '=G6/F6'],
      ['CMP-06', '2026-03', 'LinkedIn', 'BI Leaders ABM', 7200, 2950, 112, 24600, '=H7/E7', '=G7/F7'],
    ],
    {
      headerBg: '#6D28D9',
      colFormats: {
        4: { numberFormat: 'currency', align: 'right' },
        5: { numberFormat: 'number', align: 'right' },
        6: { numberFormat: 'number', align: 'right' },
        7: { numberFormat: 'currency', align: 'right' },
        8: { numberFormat: 'number', align: 'right', bold: true },
        9: { numberFormat: 'percentage', align: 'right' },
      },
      colWidths: { 2: 115, 3: 175, 4: 110, 7: 110 },
    }
  );

  const mktWb: WorkbookData = {
    id: 'wb_marketing_roas',
    name: 'Marketing Performance Workbook',
    description: 'Campaign ad spend, clicks, conversions, ROAS, and channel attribution.',
    isSample: true,
    activeSheetId: mktSheet.id,
    sheets: [mktSheet],
    tables: [],
    charts: [
      {
        id: 'ch_mkt_combo',
        title: 'Ad Spend vs Revenue by Campaign',
        type: 'combo',
        sheetName: 'Campaigns',
        labelRange: 'D2:D7',
        seriesRanges: [
          { name: 'Ad Spend', range: 'E2:E7', color: '#F59E0B' },
          { name: 'Revenue', range: 'H2:H7', color: '#10B981', asLine: true },
        ],
        showLegend: true,
      },
    ],
    pivots: [
      {
        id: 'piv_mkt_channel',
        name: 'Channel Performance Summary',
        sourceSheet: 'Campaigns',
        sourceRange: 'A1:J7',
        rowField: 'Channel',
        valueField: 'Revenue',
        aggregation: 'SUM',
      },
    ],
    createdAt: now,
    updatedAt: now,
  };

  // 4. Messy Data Cleaning Workbook
  const messySheet = makeSheetFromRows(
    'sh_messy',
    'RawCustomers',
    [
      ['RawID', 'DirtyName', 'RawEmail', 'Phone', 'Country', 'Spend'],
      [1, '  alice johnson ', 'ALICE.JOHNSON@GMAIL.COM', '555-0101', 'usa', 450],
      [2, 'Bob   Smith', 'bob.smith@company.com ', '555-0102', 'United States', 820],
      [3, '  alice johnson ', 'ALICE.JOHNSON@GMAIL.COM', '555-0101', 'usa', 450],
      [4, 'carol   DAVIS', 'Carol.Davis@Yahoo.Com', '', 'Canada', 310],
      [5, '  david lee  ', 'david.lee@outlook.com', '555-0105', 'UK', 990],
      [6, 'EVA MARTINEZ', 'eva@startup.io', '555-0106', 'U.S.A.', 640],
    ],
    {
      headerBg: '#B45309',
      colWidths: { 1: 165, 2: 220, 3: 110, 4: 130 },
    }
  );

  const messyWb: WorkbookData = {
    id: 'wb_messy_data',
    name: 'Messy Customer Data Workbook',
    description: 'Practice TRIM, PROPER, LOWER, duplicate removal, and blank handling.',
    isSample: true,
    activeSheetId: messySheet.id,
    sheets: [messySheet],
    tables: [],
    charts: [],
    pivots: [],
    createdAt: now,
    updatedAt: now,
  };

  return [retailWb, hrWb, mktWb, messyWb];
}
