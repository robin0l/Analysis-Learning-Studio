export function buildSalesDbSql(): string {
  return `
CREATE TABLE Categories (
  category_id INTEGER PRIMARY KEY,
  category_name TEXT NOT NULL UNIQUE,
  department TEXT NOT NULL
);

CREATE TABLE Customers (
  customer_id INTEGER PRIMARY KEY,
  first_name TEXT NOT NULL,
  last_name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  country TEXT NOT NULL,
  city TEXT NOT NULL,
  segment TEXT NOT NULL,
  signup_date TEXT NOT NULL
);

CREATE TABLE Products (
  product_id INTEGER PRIMARY KEY,
  product_name TEXT NOT NULL,
  category_id INTEGER NOT NULL,
  unit_price REAL NOT NULL,
  unit_cost REAL NOT NULL,
  stock_qty INTEGER NOT NULL,
  FOREIGN KEY (category_id) REFERENCES Categories(category_id)
);

CREATE TABLE Orders (
  order_id INTEGER PRIMARY KEY,
  customer_id INTEGER NOT NULL,
  order_date TEXT NOT NULL,
  status TEXT NOT NULL,
  sales_channel TEXT NOT NULL,
  discount_pct REAL NOT NULL DEFAULT 0,
  FOREIGN KEY (customer_id) REFERENCES Customers(customer_id)
);

CREATE TABLE OrderDetails (
  order_detail_id INTEGER PRIMARY KEY,
  order_id INTEGER NOT NULL,
  product_id INTEGER NOT NULL,
  quantity INTEGER NOT NULL,
  unit_price REAL NOT NULL,
  FOREIGN KEY (order_id) REFERENCES Orders(order_id),
  FOREIGN KEY (product_id) REFERENCES Products(product_id)
);

CREATE TABLE Payments (
  payment_id INTEGER PRIMARY KEY,
  order_id INTEGER NOT NULL,
  payment_date TEXT NOT NULL,
  payment_method TEXT NOT NULL,
  amount REAL NOT NULL,
  payment_status TEXT NOT NULL,
  FOREIGN KEY (order_id) REFERENCES Orders(order_id)
);

CREATE INDEX idx_orders_customer_date ON Orders(customer_id, order_date);
CREATE INDEX idx_orderdetails_order ON OrderDetails(order_id);
CREATE INDEX idx_orderdetails_product ON OrderDetails(product_id);

INSERT INTO Categories (category_id, category_name, department) VALUES
  (1, 'Laptops & Workstations', 'Hardware'),
  (2, 'Displays & Monitors', 'Hardware'),
  (3, 'Audio & Peripherals', 'Accessories'),
  (4, 'Cloud & Analytics Software', 'Software'),
  (5, 'Workspace Ergonomics', 'Office');

INSERT INTO Customers (customer_id, first_name, last_name, email, country, city, segment, signup_date) VALUES
  (101, 'Elena', 'Rostova', 'elena.r@northstar.io', 'USA', 'Seattle', 'Enterprise', '2024-01-12'),
  (102, 'Marcus', 'Vance', 'mvance@blueoak.com', 'USA', 'Austin', 'Mid-Market', '2024-02-03'),
  (103, 'Priya', 'Nair', 'priya.nair@kinetix.in', 'India', 'Bengaluru', 'Enterprise', '2024-02-18'),
  (104, 'Lucas', 'Meyer', 'lucas.meyer@alpinelabs.de', 'Germany', 'Munich', 'SMB', '2024-03-09'),
  (105, 'Hannah', 'Abbott', 'habbott@sterling.co.uk', 'UK', 'London', 'Mid-Market', '2024-03-22'),
  (106, 'Daniel', 'Kim', 'dkim@pacificdata.ca', 'Canada', 'Toronto', 'Enterprise', '2024-04-05'),
  (107, 'Sofia', 'Mendoza', 'sofia@solaris.es', 'Spain', 'Madrid', 'SMB', '2024-04-28'),
  (108, 'Noah', 'Bennett', 'nbennett@granite.us', 'USA', 'Chicago', 'Consumer', '2024-05-11'),
  (109, 'Amara', 'Okafor', 'amara@finbridge.co.uk', 'UK', 'Manchester', 'Enterprise', '2024-06-02'),
  (110, 'Liam', 'OConnor', 'liam@emeraldtech.ie', 'Ireland', 'Dublin', 'SMB', '2024-06-19'),
  (111, 'Chloe', 'Dubois', 'chloe@lumiere.fr', 'France', 'Paris', 'Mid-Market', '2024-07-08'),
  (112, 'Arjun', 'Mehta', 'arjun@verve.in', 'India', 'Mumbai', 'Consumer', '2024-08-14');

INSERT INTO Products (product_id, product_name, category_id, unit_price, unit_cost, stock_qty) VALUES
  (201, 'AeroBook Pro 16', 1, 1899.00, 1180.00, 24),
  (202, 'ThinkStation Mini', 1, 1299.00, 790.00, 18),
  (203, 'UltraWide 34 QHD Monitor', 2, 649.00, 380.00, 40),
  (204, 'StudioColor 27 4K Display', 2, 529.00, 310.00, 32),
  (205, 'AcousticPro ANC Headset', 3, 249.00, 105.00, 85),
  (206, 'KeyChron Mechanical Pro', 3, 159.00, 68.00, 110),
  (207, 'BI Studio Team License (Annual)', 4, 480.00, 60.00, 999),
  (208, 'DataSync Connector Pack', 4, 299.00, 42.00, 999),
  (209, 'ErgoLift Standing Desk', 5, 599.00, 330.00, 19),
  (210, 'AeroMesh Task Chair', 5, 429.00, 215.00, 27);

INSERT INTO Orders (order_id, customer_id, order_date, status, sales_channel, discount_pct) VALUES
  (1001, 101, '2025-01-06', 'Completed', 'Direct', 5),
  (1002, 102, '2025-01-11', 'Completed', 'Web', 0),
  (1003, 103, '2025-01-19', 'Shipped', 'Partner', 10),
  (1004, 104, '2025-01-25', 'Completed', 'Web', 0),
  (1005, 101, '2025-02-04', 'Completed', 'Direct', 5),
  (1006, 105, '2025-02-09', 'Cancelled', 'Web', 0),
  (1007, 106, '2025-02-14', 'Completed', 'Direct', 10),
  (1008, 103, '2025-02-22', 'Completed', 'Partner', 5),
  (1009, 107, '2025-03-03', 'Shipped', 'Web', 0),
  (1010, 108, '2025-03-08', 'Completed', 'Web', 0),
  (1011, 109, '2025-03-14', 'Completed', 'Direct', 10),
  (1012, 101, '2025-03-21', 'Completed', 'Direct', 5),
  (1013, 102, '2025-04-02', 'Shipped', 'Web', 0),
  (1014, 106, '2025-04-11', 'Completed', 'Direct', 5),
  (1015, 110, '2025-04-17', 'Returned', 'Web', 0),
  (1016, 111, '2025-04-23', 'Completed', 'Partner', 0),
  (1017, 109, '2025-05-05', 'Completed', 'Direct', 10),
  (1018, 103, '2025-05-12', 'Shipped', 'Direct', 5);

INSERT INTO OrderDetails (order_detail_id, order_id, product_id, quantity, unit_price) VALUES
  (1, 1001, 201, 2, 1899.00),
  (2, 1001, 203, 2, 649.00),
  (3, 1001, 207, 4, 480.00),
  (4, 1002, 204, 1, 529.00),
  (5, 1002, 205, 2, 249.00),
  (6, 1003, 202, 3, 1299.00),
  (7, 1003, 208, 3, 299.00),
  (8, 1004, 206, 4, 159.00),
  (9, 1004, 210, 2, 429.00),
  (10, 1005, 207, 6, 480.00),
  (11, 1005, 208, 2, 299.00),
  (12, 1006, 209, 1, 599.00),
  (13, 1007, 201, 3, 1899.00),
  (14, 1007, 205, 5, 249.00),
  (15, 1008, 203, 4, 649.00),
  (16, 1008, 209, 2, 599.00),
  (17, 1009, 206, 3, 159.00),
  (18, 1010, 205, 1, 249.00),
  (19, 1011, 201, 4, 1899.00),
  (20, 1011, 207, 5, 480.00),
  (21, 1012, 204, 2, 529.00),
  (22, 1012, 210, 3, 429.00),
  (23, 1013, 202, 1, 1299.00),
  (24, 1013, 206, 2, 159.00),
  (25, 1014, 207, 8, 480.00),
  (26, 1014, 203, 2, 649.00),
  (27, 1015, 205, 2, 249.00),
  (28, 1016, 204, 2, 529.00),
  (29, 1016, 209, 2, 599.00),
  (30, 1017, 202, 2, 1299.00),
  (31, 1017, 208, 4, 299.00),
  (32, 1018, 201, 1, 1899.00),
  (33, 1018, 207, 3, 480.00);

INSERT INTO Payments (payment_id, order_id, payment_date, payment_method, amount, payment_status) VALUES
  (5001, 1001, '2025-01-06', 'Corporate Card', 6665.20, 'Paid'),
  (5002, 1002, '2025-01-11', 'Credit Card', 1027.00, 'Paid'),
  (5003, 1003, '2025-01-20', 'Wire Transfer', 4314.60, 'Paid'),
  (5004, 1004, '2025-01-25', 'Credit Card', 1494.00, 'Paid'),
  (5005, 1005, '2025-02-04', 'Invoice ACH', 3304.10, 'Paid'),
  (5006, 1006, '2025-02-09', 'Credit Card', 599.00, 'Voided'),
  (5007, 1007, '2025-02-14', 'Wire Transfer', 6247.80, 'Paid'),
  (5008, 1008, '2025-02-22', 'Invoice ACH', 3604.30, 'Paid'),
  (5009, 1009, '2025-03-04', 'Credit Card', 477.00, 'Paid'),
  (5010, 1010, '2025-03-08', 'PayPal', 249.00, 'Paid'),
  (5011, 1011, '2025-03-14', 'Wire Transfer', 8996.40, 'Paid'),
  (5012, 1012, '2025-03-21', 'Corporate Card', 2227.75, 'Paid'),
  (5013, 1013, '2025-04-02', 'Credit Card', 1617.00, 'Paid'),
  (5014, 1014, '2025-04-11', 'Invoice ACH', 4881.10, 'Paid'),
  (5015, 1015, '2025-04-18', 'Credit Card', 498.00, 'Refunded'),
  (5016, 1016, '2025-04-23', 'Wire Transfer', 2256.00, 'Paid'),
  (5017, 1017, '2025-05-05', 'Invoice ACH', 3414.60, 'Paid'),
  (5018, 1018, '2025-05-12', 'Wire Transfer', 3172.05, 'Pending');

CREATE VIEW CompletedRevenueSummary AS
SELECT
  o.order_id,
  o.order_date,
  c.country,
  c.segment,
  ROUND(SUM(od.quantity * od.unit_price), 2) AS gross_amount
FROM Orders o
JOIN Customers c ON o.customer_id = c.customer_id
JOIN OrderDetails od ON o.order_id = od.order_id
WHERE o.status IN ('Completed', 'Shipped')
GROUP BY o.order_id, o.order_date, c.country, c.segment;
`;
}

export function buildHrDbSql(): string {
  return `
CREATE TABLE Departments (
  department_id INTEGER PRIMARY KEY,
  department_name TEXT NOT NULL UNIQUE,
  cost_center TEXT NOT NULL,
  location TEXT NOT NULL
);

CREATE TABLE Employees (
  employee_id INTEGER PRIMARY KEY,
  first_name TEXT NOT NULL,
  last_name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  department_id INTEGER NOT NULL,
  manager_id INTEGER,
  job_title TEXT NOT NULL,
  hire_date TEXT NOT NULL,
  employment_status TEXT NOT NULL,
  salary REAL NOT NULL,
  FOREIGN KEY (department_id) REFERENCES Departments(department_id),
  FOREIGN KEY (manager_id) REFERENCES Employees(employee_id)
);

CREATE TABLE SalaryHistory (
  salary_id INTEGER PRIMARY KEY,
  employee_id INTEGER NOT NULL,
  effective_date TEXT NOT NULL,
  annual_salary REAL NOT NULL,
  change_reason TEXT NOT NULL,
  FOREIGN KEY (employee_id) REFERENCES Employees(employee_id)
);

CREATE TABLE Attendance (
  attendance_id INTEGER PRIMARY KEY,
  employee_id INTEGER NOT NULL,
  work_month TEXT NOT NULL,
  days_present INTEGER NOT NULL,
  days_remote INTEGER NOT NULL,
  pto_days INTEGER NOT NULL,
  FOREIGN KEY (employee_id) REFERENCES Employees(employee_id)
);

INSERT INTO Departments (department_id, department_name, cost_center, location) VALUES
  (1, 'Data & Analytics', 'CC-100', 'Seattle'),
  (2, 'Engineering', 'CC-200', 'San Francisco'),
  (3, 'Revenue Operations', 'CC-300', 'New York'),
  (4, 'Product Management', 'CC-400', 'Austin'),
  (5, 'People & Talent', 'CC-500', 'Chicago');

INSERT INTO Employees (employee_id, first_name, last_name, email, department_id, manager_id, job_title, hire_date, employment_status, salary) VALUES
  (1, 'Claire', 'Sterling', 'csterling@company.io', 1, NULL, 'VP of Data', '2020-03-15', 'Active', 185000),
  (2, 'Devon', 'Brooks', 'dbrooks@company.io', 1, 1, 'Lead Analytics Engineer', '2021-06-01', 'Active', 142000),
  (3, 'Maya', 'Lin', 'mlin@company.io', 1, 1, 'Senior Data Analyst', '2022-02-14', 'Active', 118000),
  (4, 'Ethan', 'Cole', 'ecole@company.io', 1, 2, 'BI Analyst', '2023-08-21', 'Active', 89000),
  (5, 'Nadia', 'Petrova', 'npetrova@company.io', 2, NULL, 'Director of Engineering', '2019-11-04', 'Active', 198000),
  (6, 'Karan', 'Sharma', 'ksharma@company.io', 2, 5, 'Staff Data Platform Eng', '2021-09-12', 'Active', 162000),
  (7, 'Grace', 'Hollis', 'ghollis@company.io', 2, 5, 'Backend Engineer', '2023-01-09', 'Active', 128000),
  (8, 'Victor', 'Alvarez', 'valvarez@company.io', 3, NULL, 'Head of RevOps', '2021-01-18', 'Active', 155000),
  (9, 'Hannah', 'Price', 'hprice@company.io', 3, 8, 'Sales Operations Analyst', '2023-05-15', 'Active', 92000),
  (10, 'Owen', 'Grant', 'ogrant@company.io', 4, NULL, 'Principal Product Manager', '2020-08-10', 'Active', 168000),
  (11, 'Zoe', 'Park', 'zpark@company.io', 4, 10, 'Product Analyst', '2024-01-08', 'Active', 96000),
  (12, 'Toby', 'Mercer', 'tmercer@company.io', 5, NULL, 'HR Analytics Lead', '2022-07-11', 'On Leave', 112000);

INSERT INTO SalaryHistory (salary_id, employee_id, effective_date, annual_salary, change_reason) VALUES
  (1, 2, '2021-06-01', 122000, 'Hire'),
  (2, 2, '2023-06-01', 134000, 'Promotion'),
  (3, 2, '2024-06-01', 142000, 'Merit'),
  (4, 3, '2022-02-14', 102000, 'Hire'),
  (5, 3, '2024-02-14', 118000, 'Promotion'),
  (6, 4, '2023-08-21', 84000, 'Hire'),
  (7, 4, '2024-09-01', 89000, 'Merit'),
  (8, 6, '2021-09-12', 145000, 'Hire'),
  (9, 6, '2024-01-01', 162000, 'Promotion'),
  (10, 9, '2023-05-15', 86000, 'Hire'),
  (11, 9, '2024-07-01', 92000, 'Merit');

INSERT INTO Attendance (attendance_id, employee_id, work_month, days_present, days_remote, pto_days) VALUES
  (1, 1, '2025-03', 14, 6, 1),
  (2, 2, '2025-03', 10, 11, 0),
  (3, 3, '2025-03', 12, 8, 1),
  (4, 4, '2025-03', 16, 4, 1),
  (5, 6, '2025-03', 8, 13, 0),
  (6, 9, '2025-03', 15, 5, 1),
  (7, 11, '2025-03', 17, 4, 0),
  (8, 12, '2025-03', 5, 5, 11);
`;
}

export function buildMarketingDbSql(): string {
  return `
CREATE TABLE Channels (
  channel_id INTEGER PRIMARY KEY,
  channel_name TEXT NOT NULL UNIQUE,
  channel_group TEXT NOT NULL
);

CREATE TABLE Campaigns (
  campaign_id INTEGER PRIMARY KEY,
  campaign_name TEXT NOT NULL,
  channel_id INTEGER NOT NULL,
  start_date TEXT NOT NULL,
  end_date TEXT NOT NULL,
  budget REAL NOT NULL,
  target_region TEXT NOT NULL,
  FOREIGN KEY (channel_id) REFERENCES Channels(channel_id)
);

CREATE TABLE AdSpend (
  spend_id INTEGER PRIMARY KEY,
  campaign_id INTEGER NOT NULL,
  spend_month TEXT NOT NULL,
  amount_spent REAL NOT NULL,
  impressions INTEGER NOT NULL,
  clicks INTEGER NOT NULL,
  FOREIGN KEY (campaign_id) REFERENCES Campaigns(campaign_id)
);

CREATE TABLE Leads (
  lead_id INTEGER PRIMARY KEY,
  campaign_id INTEGER NOT NULL,
  lead_date TEXT NOT NULL,
  company_size TEXT NOT NULL,
  lead_status TEXT NOT NULL,
  FOREIGN KEY (campaign_id) REFERENCES Campaigns(campaign_id)
);

CREATE TABLE Conversions (
  conversion_id INTEGER PRIMARY KEY,
  lead_id INTEGER NOT NULL,
  conversion_date TEXT NOT NULL,
  deal_value REAL NOT NULL,
  plan_tier TEXT NOT NULL,
  FOREIGN KEY (lead_id) REFERENCES Leads(lead_id)
);

INSERT INTO Channels (channel_id, channel_name, channel_group) VALUES
  (1, 'Paid Search', 'Paid'),
  (2, 'LinkedIn Ads', 'Paid'),
  (3, 'Organic SEO', 'Organic'),
  (4, 'Product Webinar', 'Events'),
  (5, 'Partner Referral', 'Partner');

INSERT INTO Campaigns (campaign_id, campaign_name, channel_id, start_date, end_date, budget, target_region) VALUES
  (10, 'Q1 Analytics Search', 1, '2025-01-01', '2025-03-31', 18000, 'North America'),
  (11, 'BI Leaders LinkedIn', 2, '2025-01-15', '2025-04-15', 22000, 'North America'),
  (12, 'SQL Mastery Content Hub', 3, '2025-01-01', '2025-06-30', 6000, 'Global'),
  (13, 'Executive Dashboard Webinar', 4, '2025-02-01', '2025-03-31', 9500, 'EMEA'),
  (14, 'Cloud Partner Co-Sell', 5, '2025-02-10', '2025-05-30', 12000, 'Global');

INSERT INTO AdSpend (spend_id, campaign_id, spend_month, amount_spent, impressions, clicks) VALUES
  (1, 10, '2025-01', 5400, 145000, 4200),
  (2, 10, '2025-02', 6100, 162000, 4850),
  (3, 10, '2025-03', 5900, 158000, 4610),
  (4, 11, '2025-01', 4800, 92000, 1820),
  (5, 11, '2025-02', 7400, 134000, 2650),
  (6, 11, '2025-03', 7900, 141000, 2890),
  (7, 12, '2025-01', 1500, 210000, 9400),
  (8, 12, '2025-02', 1650, 238000, 10900),
  (9, 13, '2025-02', 4500, 58000, 2100),
  (10, 13, '2025-03', 4200, 52000, 1940),
  (11, 14, '2025-02', 3800, 31000, 980),
  (12, 14, '2025-03', 4100, 34500, 1120);

INSERT INTO Leads (lead_id, campaign_id, lead_date, company_size, lead_status) VALUES
  (501, 10, '2025-01-12', 'Mid-Market', 'Converted'),
  (502, 10, '2025-01-24', 'Enterprise', 'Converted'),
  (503, 10, '2025-02-09', 'SMB', 'Qualified'),
  (504, 10, '2025-03-04', 'Mid-Market', 'Converted'),
  (505, 11, '2025-01-29', 'Enterprise', 'Converted'),
  (506, 11, '2025-02-16', 'Enterprise', 'Converted'),
  (507, 11, '2025-03-10', 'Mid-Market', 'Disqualified'),
  (508, 12, '2025-01-18', 'SMB', 'Converted'),
  (509, 12, '2025-02-21', 'Mid-Market', 'Converted'),
  (510, 12, '2025-03-14', 'Enterprise', 'Qualified'),
  (511, 13, '2025-02-19', 'Enterprise', 'Converted'),
  (512, 13, '2025-03-08', 'Mid-Market', 'Qualified'),
  (513, 14, '2025-02-27', 'Enterprise', 'Converted'),
  (514, 14, '2025-03-19', 'Enterprise', 'Converted');

INSERT INTO Conversions (conversion_id, lead_id, conversion_date, deal_value, plan_tier) VALUES
  (901, 501, '2025-01-25', 9600, 'Growth'),
  (902, 502, '2025-02-05', 24000, 'Enterprise'),
  (903, 504, '2025-03-15', 11200, 'Growth'),
  (904, 505, '2025-02-14', 32000, 'Enterprise'),
  (905, 506, '2025-03-01', 28500, 'Enterprise'),
  (906, 508, '2025-01-28', 4800, 'Starter'),
  (907, 509, '2025-03-03', 10500, 'Growth'),
  (908, 511, '2025-03-05', 21000, 'Enterprise'),
  (909, 513, '2025-03-12', 26000, 'Enterprise'),
  (910, 514, '2025-03-28', 19500, 'Enterprise');
`;
}

export function buildAutoSalesDbSql(): string {
  return `
CREATE TABLE Dealerships (
  dealership_id INTEGER PRIMARY KEY,
  dealership_name TEXT NOT NULL,
  region TEXT NOT NULL,
  city TEXT NOT NULL
);

CREATE TABLE Vehicles (
  vehicle_id INTEGER PRIMARY KEY,
  make TEXT NOT NULL,
  model TEXT NOT NULL,
  body_type TEXT NOT NULL,
  fuel_type TEXT NOT NULL,
  msrp REAL NOT NULL
);

CREATE TABLE Salespeople (
  salesperson_id INTEGER PRIMARY KEY,
  full_name TEXT NOT NULL,
  dealership_id INTEGER NOT NULL,
  hire_year INTEGER NOT NULL,
  FOREIGN KEY (dealership_id) REFERENCES Dealerships(dealership_id)
);

CREATE TABLE VehicleSales (
  sale_id INTEGER PRIMARY KEY,
  dealership_id INTEGER NOT NULL,
  vehicle_id INTEGER NOT NULL,
  salesperson_id INTEGER NOT NULL,
  sale_date TEXT NOT NULL,
  sale_price REAL NOT NULL,
  financing_type TEXT NOT NULL,
  FOREIGN KEY (dealership_id) REFERENCES Dealerships(dealership_id),
  FOREIGN KEY (vehicle_id) REFERENCES Vehicles(vehicle_id),
  FOREIGN KEY (salesperson_id) REFERENCES Salespeople(salesperson_id)
);

INSERT INTO Dealerships (dealership_id, dealership_name, region, city) VALUES
  (1, 'Apex Motors West', 'West', 'Seattle'),
  (2, 'Apex Motors Central', 'Central', 'Dallas'),
  (3, 'Apex Motors East', 'East', 'Boston');

INSERT INTO Vehicles (vehicle_id, make, model, body_type, fuel_type, msrp) VALUES
  (101, 'Toyota', 'RAV4 Hybrid', 'SUV', 'Hybrid', 36800),
  (102, 'Honda', 'Accord Touring', 'Sedan', 'Hybrid', 38500),
  (103, 'Ford', 'F-150 Lightning', 'Truck', 'EV', 54900),
  (104, 'Tesla', 'Model Y', 'SUV', 'EV', 47900),
  (105, 'Mazda', 'CX-5', 'SUV', 'Gas', 31900),
  (106, 'Hyundai', 'Ioniq 6', 'Sedan', 'EV', 43500);

INSERT INTO Salespeople (salesperson_id, full_name, dealership_id, hire_year) VALUES
  (1, 'Jordan Wells', 1, 2021),
  (2, 'Avery Chen', 1, 2022),
  (3, 'Carlos Diaz', 2, 2020),
  (4, 'Morgan Lee', 2, 2023),
  (5, 'Taylor Brooks', 3, 2021);

INSERT INTO VehicleSales (sale_id, dealership_id, vehicle_id, salesperson_id, sale_date, sale_price, financing_type) VALUES
  (1001, 1, 101, 1, '2025-01-08', 36200, 'Loan'),
  (1002, 1, 104, 2, '2025-01-14', 47200, 'Lease'),
  (1003, 2, 103, 3, '2025-01-21', 53800, 'Loan'),
  (1004, 2, 105, 4, '2025-02-03', 31200, 'Cash'),
  (1005, 3, 102, 5, '2025-02-11', 37900, 'Loan'),
  (1006, 1, 106, 1, '2025-02-18', 42800, 'Lease'),
  (1007, 1, 104, 1, '2025-03-02', 47500, 'Loan'),
  (1008, 2, 101, 3, '2025-03-09', 36400, 'Loan'),
  (1009, 3, 104, 5, '2025-03-16', 46900, 'Cash'),
  (1010, 3, 103, 5, '2025-03-25', 54100, 'Loan'),
  (1011, 2, 106, 4, '2025-04-04', 43100, 'Lease'),
  (1012, 1, 101, 2, '2025-04-12', 36600, 'Cash');
`;
}
