INSERT INTO employees (id, employee_id, employee_name, email, department, employment_status)
VALUES
    (1, 'EMP-1001', 'Yogesh Kumar', 'yogeshk@gmail.com', 'Engineering', 'Active'),
    (2, 'EMP-1002', 'Mahesh Gowda', 'mahesh@gmail.com', 'Finance', 'Active'),
    (3, 'EMP-1003', 'Suresh Patel', 'sureshp@gmail.com', 'Operations', 'Active'),
    (4, 'EMP-1004', 'Ganesh Shetty', 'ganeshs@gmail.com', 'Engineering', 'Inactive'),
    (5, 'EMP-1005', 'Ramesh Naik', 'rameshn@gmail.com', 'People', 'Active')
ON CONFLICT (id) DO UPDATE SET
    employee_id = EXCLUDED.employee_id,
    employee_name = EXCLUDED.employee_name,
    email = EXCLUDED.email,
    department = EXCLUDED.department,
    employment_status = EXCLUDED.employment_status;

INSERT INTO assets (
    id, asset_code, asset_name, asset_category, brand, model, serial_number,
    purchase_date, purchase_price, warranty_expiry_date, asset_status,
    assigned_employee_id, notes
)
VALUES
    (1, 'AST-001', 'Engineering Laptop 01', 'Laptop', 'Lenovo', 'ThinkPad T14', 'SN-DEMO-0001', '2025-03-10', 118500.00, '2027-03-10', 'Assigned', 1, 'Fictional seed record'),
    (2, 'AST-002', 'Finance Laptop 01', 'Laptop', 'Dell', 'Latitude 5450', 'SN-DEMO-0002', '2025-05-15', 109900.00, '2027-05-15', 'Assigned', 2, 'Fictional seed record'),
    (3, 'AST-003', 'Operations Monitor 01', 'Monitor', 'Acer', 'Vero B7', 'SN-DEMO-0003', '2024-12-01', 24800.00, '2026-12-25', 'Assigned', 3, 'Warranty expires within 30 days'),
    (4, 'AST-004', 'Spare Desktop 01', 'Desktop', 'HP', 'ProDesk 400', 'SN-DEMO-0004', '2025-01-20', 76500.00, '2027-01-20', 'Available', NULL, 'Fictional seed record'),
    (5, 'AST-005', 'Mobile Phone 01', 'Mobile Phone', 'Samsung', 'Galaxy A55', 'SN-DEMO-0005', '2025-07-12', 42999.00, '2027-07-12', 'Available', NULL, 'Fictional seed record'),
    (6, 'AST-006', 'Network Switch 01', 'Networking Equipment', 'Netgear', 'GS724T', 'SN-DEMO-0006', '2024-08-03', 38900.00, '2026-12-30', 'Under Maintenance', NULL, 'Warranty expires within 30 days'),
    (7, 'AST-007', 'Keyboard and Mouse Set', 'Accessories', 'Logitech', 'MK850', 'SN-DEMO-0007', '2025-04-04', 8900.00, '2027-04-04', 'Available', NULL, 'Fictional seed record'),
    (8, 'AST-008', 'Retired Laptop 01', 'Laptop', 'ASUS', 'ExpertBook B1', 'SN-DEMO-0008', '2022-02-14', 64900.00, '2025-02-14', 'Retired', NULL, 'Retired demo asset'),
    (9, 'AST-009', 'Mobile Phone 02', 'Mobile Phone', 'Motorola', 'Edge 50', 'SN-DEMO-0009', '2025-02-01', 51999.00, '2027-02-01', 'Available', NULL, 'Fictional seed record'),
    (10, 'AST-010', 'Conference Display', 'Monitor', 'ViewSonic', 'VG2456', 'SN-DEMO-0010', '2024-12-18', 31900.00, '2027-01-08', 'Available', NULL, 'Warranty expires within 30 days')
ON CONFLICT (id) DO UPDATE SET
    asset_code = EXCLUDED.asset_code,
    asset_name = EXCLUDED.asset_name,
    asset_category = EXCLUDED.asset_category,
    brand = EXCLUDED.brand,
    model = EXCLUDED.model,
    serial_number = EXCLUDED.serial_number,
    purchase_date = EXCLUDED.purchase_date,
    purchase_price = EXCLUDED.purchase_price,
    warranty_expiry_date = EXCLUDED.warranty_expiry_date,
    asset_status = EXCLUDED.asset_status,
    assigned_employee_id = EXCLUDED.assigned_employee_id,
    notes = EXCLUDED.notes;

INSERT INTO subscriptions (
    id, subscription_name, service_provider, subscription_category,
    subscription_cost, billing_cycle, subscription_start_date, next_renewal_date,
    total_licenses, used_licenses, subscription_status, auto_renewal, notes
)
VALUES
    (1, 'Team Productivity Suite', 'Northstar Office', 'Productivity Software', 12000.00, 'Monthly', '2026-01-01', '2026-12-24', 20, 17, 'Active', TRUE, 'Fictional service; renews within 30 days'),
    (2, 'Source Hosting Team', 'Code Harbor', 'Developer Tools', 24000.00, 'Yearly', '2026-01-08', '2027-01-08', 12, 5, 'Active', TRUE, 'Fictional service; fewer than 50% of seats are used'),
    (3, 'Compute Platform', 'Cloud Orchard', 'Cloud Infrastructure', 30000.00, 'Quarterly', '2026-04-15', '2027-01-05', 8, 6, 'Active', FALSE, 'Fictional service; renews within 30 days'),
    (4, 'Design Workspace', 'Pixel Grove', 'Productivity Software', 18000.00, 'Half-Yearly', '2026-06-01', '2027-02-01', 10, 4, 'Active', TRUE, 'Fictional service'),
    (5, 'Threat Monitor', 'Copper Shield', 'Security', 9600.00, 'Yearly', '2024-11-01', '2025-11-01', 15, 9, 'Expired', FALSE, 'Excluded from recurring expense totals'),
    (6, 'AI Research API', 'Bright Circuit', 'Artificial Intelligence', 7500.00, 'Monthly', '2026-03-01', '2027-01-01', 5, 2, 'Active', TRUE, 'Fictional service'),
    (7, 'Project Tracker', 'Pebble Projects', 'Developer Tools', 15000.00, 'Quarterly', '2026-02-01', '2026-11-01', 25, 0, 'Cancelled', FALSE, 'Excluded from recurring expense totals'),
    (8, 'Domain and Email', 'Cloudberry Domains', 'Domain and Hosting', 7200.00, 'Yearly', '2026-07-01', '2027-07-01', 6, 6, 'Active', TRUE, 'Fictional service')
ON CONFLICT (id) DO UPDATE SET
    subscription_name = EXCLUDED.subscription_name,
    service_provider = EXCLUDED.service_provider,
    subscription_category = EXCLUDED.subscription_category,
    subscription_cost = EXCLUDED.subscription_cost,
    billing_cycle = EXCLUDED.billing_cycle,
    subscription_start_date = EXCLUDED.subscription_start_date,
    next_renewal_date = EXCLUDED.next_renewal_date,
    total_licenses = EXCLUDED.total_licenses,
    used_licenses = EXCLUDED.used_licenses,
    subscription_status = EXCLUDED.subscription_status,
    auto_renewal = EXCLUDED.auto_renewal,
    notes = EXCLUDED.notes;

INSERT INTO asset_assignment_history (asset_id, employee_id, action)
SELECT seed.asset_id, seed.employee_id, seed.action
FROM (VALUES (1, 1, 'Assigned'), (2, 2, 'Assigned'), (3, 3, 'Assigned'))
    AS seed(asset_id, employee_id, action)
WHERE NOT EXISTS (
    SELECT 1
    FROM asset_assignment_history AS history
    WHERE history.asset_id = seed.asset_id
      AND history.employee_id = seed.employee_id
      AND history.action = seed.action
);

SELECT setval(pg_get_serial_sequence('employees', 'id'), (SELECT MAX(id) FROM employees));
SELECT setval(pg_get_serial_sequence('assets', 'id'), (SELECT MAX(id) FROM assets));
SELECT setval(pg_get_serial_sequence('subscriptions', 'id'), (SELECT MAX(id) FROM subscriptions));
