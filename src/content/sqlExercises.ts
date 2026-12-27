import type { SqlExercise } from '../lib/interactive/sql'

const sales = `CREATE TABLE customers (
  id INTEGER PRIMARY KEY, name TEXT
);
INSERT INTO customers VALUES
  (7, 'Maya'), (8, 'Asha'), (9, 'Ravi');
CREATE TABLE orders (
  id INTEGER PRIMARY KEY,
  customer_id INTEGER, status TEXT
);
INSERT INTO orders VALUES
  (42, 7, 'paid'), (43, 7, 'paid'),
  (44, 9, 'open');`

/** Each exercise starts from the same rows on every run, even after a successful write. */
export const sqlExercises: Record<string, SqlExercise> = {
  't35-c1': {
    task: 'Find the two newest order IDs for phone 5550. The digits are already clean. Look for a SEARCH using phone_time in the plan.',
    variants: ['How should the query match the phone?', 'trim(phone)', 'phone', 'substr(phone, 1)'],
    setup: `CREATE TABLE orders (
  id INTEGER PRIMARY KEY,
  phone TEXT NOT NULL, placed INTEGER
);
CREATE INDEX phone_time ON orders (phone, placed DESC);
INSERT INTO orders VALUES
  (10, '5550', 822), (11, '5123', 855),
  (12, '5550', 907), (13, '5550', 901);`,
    starter: `SELECT id FROM orders
WHERE trim(phone) = '5550'
ORDER BY placed DESC LIMIT 2;`,
    example: `SELECT id FROM orders
WHERE phone = '5550'
ORDER BY placed DESC LIMIT 2;`,
    searchIndex: 'phone_time',
    expected: [[12], [13]],
    checks: [{
      change: "INSERT INTO orders VALUES (14, '5550', 934), (15, '5000', 935);",
      expected: [[14], [12]],
      feedback: 'A later order arrived for each of two phones. Keep the phone filter and read the first two matches in descending time order.',
    }],
    hint: 'The index stores phone numbers as written. Compare the column itself with the digits. Check whether the plan changes from SCAN to SEARCH.',
    solved: 'SQLite can look up 5550 and read in time order. The same two rows came back without having to trim each phone number.',
  },
  't40-c2': {
    task: 'Maya retried key K7 for two notebooks. Find a receipt to replay only if the shopper, key and quantity match. An empty result means the server must investigate.',
    variants: ['What must match?', "retry_key = 'K7'", "retry_key = 'K7' AND qty = 2", "retry_key = 'K7' AND qty = 2 AND shopper = 'Maya'"],
    setup: `CREATE TABLE receipts (
  shopper TEXT, retry_key TEXT,
  qty INTEGER, order_id INTEGER,
  PRIMARY KEY (shopper, retry_key)
);
INSERT INTO receipts VALUES
  ('Maya', 'K7', 1, 42),
  ('Jo', 'K7', 2, 43),
  ('Maya', 'K8', 2, 44);`,
    starter: `SELECT order_id FROM receipts
WHERE retry_key = 'K7';`,
    example: `SELECT order_id FROM receipts
WHERE retry_key = 'K7'
  AND qty = 2 AND shopper = 'Maya';`,
    expected: [],
    checks: [{
      change: 'UPDATE receipts SET qty = 2 WHERE order_id = 42;',
      expected: [[42]],
      feedback: 'On an exact retry, Maya should get order 42. Check all three fields instead of always returning an empty list.',
    }],
    hint: 'The key belongs to one shopper. Jo used the same letters. Restrict the lookup to Maya and the requested quantity too.',
    solved: 'No receipt matches all three fields. K7 already belongs to a different basket for Maya, so report a conflict. An exact retry in the second test returned 42.',
  },
  't505-c3': {
    task: 'The backfill brings order 42 at version 8 from Delhi. Update an existing row only when that version is newer. Keep the city and version together.',
    variants: ['Accept the incoming row when', 'id = 42', 'id = 42 AND version < 8', 'id = 42 AND version > 8'],
    setup: `CREATE TABLE delivery (
  id INTEGER PRIMARY KEY,
  city TEXT, version INTEGER
);
INSERT INTO delivery VALUES
  (41, 'Surat', 2), (42, 'Pune', 9);`,
    starter: `UPDATE delivery
SET city = 'Delhi', version = 8
WHERE id = 42;`,
    example: `UPDATE delivery
SET city = 'Delhi', version = 8
WHERE id = 42 AND version < 8;`,
    inspect: 'SELECT id, city, version FROM delivery ORDER BY id',
    expected: [[41, 'Surat', 2], [42, 'Pune', 9]],
    checks: [{
      change: "UPDATE delivery SET city = 'Agra', version = 7 WHERE id = 42;",
      expected: [[41, 'Surat', 2], [42, 'Delhi', 8]],
      feedback: 'The same batch also ran against version 7. This time the copy should advance the city to Delhi and the version to 8.',
    }, {
      change: "UPDATE delivery SET city = 'Noida', version = 8 WHERE id = 42;",
      expected: [[41, 'Surat', 2], [42, 'Noida', 8]],
      feedback: 'Two different addresses claim version 8. Leave the current row untouched and flag the conflict for investigation.',
    }],
    hint: 'Compare the saved version with 8 in the same UPDATE that changes the address.',
    solved: 'The backfill kept Pune at v9, advanced the older copy and left an equal version alone. Both the live writer and the batch need the same ordering rule.',
  },
  't539-c2': {
    task: 'Payment 72 names only a worker. Follow its job reference to return the initiating agent, the affected customer and the worker, in that order.',
    variants: ['Which reference links a payment to its approval?', 'p.id = a.job', 'p.job = a.job', 'p.job = a.agent'],
    setup: `CREATE TABLE approvals (
  job INTEGER PRIMARY KEY, agent INTEGER,
  customer INTEGER
);
INSERT INTO approvals VALUES
  (72, 14, 29), (81, 17, 52);
CREATE TABLE payments (
  id INTEGER PRIMARY KEY, job INTEGER,
  worker TEXT
);
INSERT INTO payments VALUES
  (72, 81, 'refund-worker');`,
    starter: `SELECT a.agent, a.customer, p.worker
FROM payments p JOIN approvals a
  ON p.id = a.job
WHERE p.id = 72;`,
    example: `SELECT a.agent, a.customer, p.worker
FROM payments p JOIN approvals a
  ON p.job = a.job
WHERE p.id = 72;`,
    expected: [[17, 52, 'refund-worker']],
    checks: [{
      change: "UPDATE payments SET job = 72 WHERE id = 72; INSERT INTO payments VALUES (73, 81, 'refund-worker');",
      expected: [[14, 29, 'refund-worker']],
      feedback: 'A different job now links payment 72 to its approval. Select the payment first and follow its own job reference.',
    }],
    hint: 'Payment IDs and job IDs can use the same numbers. Both tables carry the job reference.',
    solved: 'The approval for job 81 names agent 17 and customer 52. The payment identifies the service that sent it. Nobody needed to copy the agent’s login.',
  },
  't743-c3': {
    variants: ['Which labels should change?', 'platform IS NOT NULL', 'board_label = NULL', 'board_label IS NULL'],
    task: 'Fill blank board labels from the platform column. Departure 43 already has a custom label. Keep that edit and preserve the original platform numbers.',
    setup: `CREATE TABLE departures (
  id INTEGER PRIMARY KEY,
  platform TEXT NOT NULL,
  board_label TEXT
);
INSERT INTO departures VALUES
  (42, '4', NULL),
  (43, '2', '2 East');`,
    starter: `UPDATE departures
SET board_label = platform
WHERE platform IS NOT NULL;`,
    example: `UPDATE departures
SET board_label = platform
WHERE board_label IS NULL;`,
    inspect: 'SELECT id, platform, board_label FROM departures ORDER BY id',
    expected: [[42, '4', '4'], [43, '2', '2 East']],
    checks: [{
      change: "UPDATE departures SET board_label = '4 West' WHERE id = 42; INSERT INTO departures VALUES (44, '6', NULL);",
      expected: [[42, '4', '4 West'], [43, '2', '2 East'], [44, '6', '6']],
      feedback: 'Departure 42 now has an edit too. Keep it and fill the new blank on 44. Test the current label instead of a specific row ID.',
    }, {
      change: 'UPDATE departures SET board_label = platform WHERE board_label IS NULL;',
      expected: [[42, '4', '4'], [43, '2', '2 East']],
      feedback: 'A second run should leave an already completed migration unchanged.',
    }],
    hint: 'The old platform is present in both rows. Check the new field for NULL with IS NULL before copying.',
    solved: 'Both apps still have their data. The same update also preserves an edit made just before the job and works again after a completed run.',
  },
  't667-c3': {
    variants: ['Which row can change?', 'id = 42', 'claimed_by IS NULL', 'id = 42 AND claimed_by IS NULL'],
    task: 'Order A asks to claim voucher 42. It already belongs to B. Leave B’s claim intact. Your query also runs on a fresh voucher, which A should get.',
    setup: `CREATE TABLE vouchers (
  id INTEGER PRIMARY KEY,
  claimed_by TEXT
);
INSERT INTO vouchers VALUES
  (41, NULL), (42, 'B');`,
    starter: `UPDATE vouchers
SET claimed_by = 'A'
WHERE id = 42;`,
    example: `UPDATE vouchers
SET claimed_by = 'A'
WHERE id = 42 AND claimed_by IS NULL;`,
    inspect: 'SELECT id, claimed_by FROM vouchers ORDER BY id',
    expected: [[41, null], [42, 'B']],
    checks: [{
      change: 'UPDATE vouchers SET claimed_by = NULL WHERE id = 42;',
      expected: [[41, null], [42, 'A']],
      feedback: 'The existing claim stayed safe. When 42 is free, A needs to claim it without changing 41.',
    }, {
      change: "UPDATE vouchers SET claimed_by = 'C' WHERE id = 42;",
      expected: [[41, null], [42, 'C']],
      feedback: 'A different order already owns the voucher. Check that the claim is empty, regardless of the owner’s name.',
    }],
    hint: 'Keep id = 42 and also require an empty claim. SQL uses IS NULL to check that a field is empty here.',
    solved: 'B kept this voucher and A got the unused one on the separate run. Check the updated row count before applying a credit.',
  },
  't622-c6': {
    variants: ['On repeated rows', 'INSERT', 'INSERT OR IGNORE', 'INSERT OR REPLACE'],
    task: 'The app lost a batch receipt. A1 was already saved and A2 is new. Save A2 once and keep the original row for A1.',
    setup: `CREATE TABLE imports (
  code TEXT PRIMARY KEY,
  units INTEGER NOT NULL
);
INSERT INTO imports VALUES ('A1', 4);`,
    starter: `INSERT INTO imports (code, units)
VALUES ('A1', 4), ('A2', 7);`,
    example: `INSERT INTO imports (code, units)
VALUES ('A1', 4), ('A2', 7)
ON CONFLICT (code) DO NOTHING;`,
    inspect: 'SELECT code, units FROM imports ORDER BY code',
    expected: [['A1', 4], ['A2', 7]],
    checks: [{
      change: "INSERT INTO imports VALUES ('A2', 7);",
      expected: [['A1', 4], ['A2', 7]],
      feedback: 'That worked once. The same batch failed when A2 also existed. Handle either key being present.',
    }, {
      change: 'DELETE FROM imports;',
      expected: [['A1', 4], ['A2', 7]],
      feedback: 'When neither row exists, the first run still has to insert A1 and A2. Let the unique key decide what to skip.',
    }, {
      change: 'UPDATE imports SET units = 6;',
      expected: [['A1', 6], ['A2', 7]],
      feedback: 'A1 had a later correction. Replacing it lost that edit. Skip existing codes and leave conflicting values for review.',
    }],
    hint: 'Keep both input rows and put ON CONFLICT (code) DO NOTHING just before the final semicolon.',
    solved: 'The import also worked on a fresh table and when both rows already existed. This policy suits identical retries. Handle conflicting corrections separately.',
  },
  't555-c4': {
    variants: ['End date', 'valid_to >=', 'valid_to =', 'valid_to >'],
    task: 'Return the price of item 5 on 3 March 2026. A new price takes effect at the start of that day.',
    setup: `CREATE TABLE prices (
  item INTEGER, price INTEGER,
  valid_from TEXT, valid_to TEXT
);
INSERT INTO prices VALUES
  (5, 100, '2026-02-01', '2026-03-03'),
  (5, 140, '2026-03-03', '2026-04-20'),
  (5, 160, '2026-04-20', NULL),
  (6, 120, '2026-01-01', NULL);`,
    starter: `SELECT price FROM prices
WHERE item = 5
  AND valid_from <= '2026-03-03'
  AND (valid_to >= '2026-03-03' OR valid_to IS NULL);`,
    example: `SELECT price FROM prices
WHERE item = 5
  AND valid_from <= '2026-03-03'
  AND (valid_to > '2026-03-03' OR valid_to IS NULL);`,
    expected: [[140]],
    checks: [{
      change: "DELETE FROM prices WHERE item = 5 AND price = 160; UPDATE prices SET valid_to = NULL WHERE item = 5 AND price = 140;",
      expected: [[140]],
      feedback: 'The result also has to work if the March price stays current. An open end is represented by NULL.',
    }, {
      change: 'UPDATE prices SET price = 145 WHERE price = 140;',
      expected: [[145]],
      feedback: 'The same date now has a corrected price. Read the amount from the matching row.',
    }],
    hint: 'The end date is the first day the old price no longer applies. Change the comparison on valid_to.',
    solved: 'Only the new ₹140 price includes 3 March. The old price ends just before that date, and the later change has not yet begun.',
  },
  't72-c3': {
    variants: ['Version check', 'version = 7', 'version = 8', 'version >= 7'],
    task: 'Mira saved a draft from version 7. Dev has already saved ₹180 as version 8. After checking his change, apply only Mira’s label to version 8. Keep the version check.',
    setup: `CREATE TABLE menu (
  id INTEGER PRIMARY KEY,
  price INTEGER, label TEXT,
  version INTEGER NOT NULL
);
INSERT INTO menu VALUES (3, 180, 'soup', 8);`,
    starter: `UPDATE menu
SET label = 'vegan soup', version = version + 1
WHERE id = 3 AND version = 7;`,
    example: `UPDATE menu
SET label = 'vegan soup', version = version + 1
WHERE id = 3 AND version = 8;`,
    inspect: 'SELECT price, label, version FROM menu ORDER BY id',
    expected: [[180, 'vegan soup', 9]],
    checks: [{
      change: "UPDATE menu SET label = 'spiced soup', version = 9;",
      expected: [[180, 'spiced soup', 9]],
      feedback: 'Your first edit worked. On replay it also changed a newer version 9. Require version 8 so a second conflict keeps the saved edit intact.',
    }],
    hint: 'The stale version changes no rows. Read the saved record and check the version you reviewed in the WHERE clause.',
    solved: 'The saved row now contains both edits at version 9. Check that a newer save would still fail your version condition.',
  },
  't267-c2': {
    variants: ['New quantity', '9', '8', 'quantity - 1'],
    task: 'The shelf started at 10. One buyer has already taken a unit. Apply a second sale to the latest quantity. Keep the check for available stock.',
    setup: `CREATE TABLE stock (
  id INTEGER PRIMARY KEY,
  quantity INTEGER NOT NULL CHECK (quantity >= 0)
);
INSERT INTO stock VALUES (42, 9);`,
    starter: `UPDATE stock
SET quantity = 9
WHERE id = 42 AND quantity > 0;`,
    example: `UPDATE stock
SET quantity = quantity - 1
WHERE id = 42 AND quantity > 0;`,
    inspect: 'SELECT id, quantity FROM stock ORDER BY id',
    expected: [[42, 8]],
    checks: [{
      change: 'UPDATE stock SET quantity = 3;',
      expected: [[42, 2]],
      feedback: 'Eight is right for this sale. Replaying your update with three left should leave two. Calculate from quantity.',
    }, {
      change: 'UPDATE stock SET quantity = 0;',
      expected: [[42, 0]],
      feedback: 'Your first sale worked, but a replay with no stock failed. Only change rows where quantity is positive.',
    }],
    hint: 'A fixed 9 came from an earlier read. Name the stored column in the expression on the right of SET.',
    solved: 'Two units sold and eight remain. Use a relative update so a third sale works with the next value too.',
  },
  't624-c2': {
    variants: ['Rank by', 'mean_ms DESC', 'seconds DESC', 'calls DESC'],
    task: 'The slowest call is at the top. Put the statement with the most total time first instead. Return its name and total seconds for this hour.',
    setup: `CREATE TABLE stats (
  name TEXT, calls INTEGER, mean_ms INTEGER
);
INSERT INTO stats VALUES
  ('Export', 100, 2000),
  ('Product', 200000, 5),
  ('Orders', 1000, 40);`,
    starter: `SELECT name, calls * mean_ms / 1000.0 AS seconds
FROM stats
ORDER BY mean_ms DESC
LIMIT 1;`,
    example: `SELECT name, calls * mean_ms / 1000.0 AS seconds
FROM stats
ORDER BY seconds DESC
LIMIT 1;`,
    expected: [['Product', 1000]],
    checks: [{
      change: "UPDATE stats SET calls = 600 WHERE name = 'Export';",
      expected: [['Export', 1200]],
      feedback: 'The busiest statement stayed the same, but exports now take 1,200 seconds. Compare the totals across all calls.',
    }],
    hint: 'The calculation already includes frequency. Which value should ORDER BY use to bring the largest hourly total to the top?',
    solved: 'The product lookup takes just 5 ms per call. At this volume it accounts for 1,000 seconds, five times the export total.',
  },
  't265-c3': {
    variants: ['Date filter', "substr(paid, 1, 7) = '2026-06'", "paid >= '2026-06-01'", "paid >= '2026-06-01' AND paid < '2026-07-01'"],
    task: 'Return payment IDs for June 2026 in ascending order. Keep the answer and turn the scan into a search on paid_date.',
    setup: `CREATE TABLE payments (
  id INTEGER PRIMARY KEY,
  paid TEXT NOT NULL
);
INSERT INTO payments VALUES
  (9, '2026-05-31'), (10, '2026-06-01'),
  (11, '2026-06-30'), (12, '2026-07-01');
CREATE INDEX paid_date ON payments(paid);`,
    starter: `SELECT id FROM payments
WHERE substr(paid, 1, 7) = '2026-06'
ORDER BY id;`,
    example: `SELECT id FROM payments
WHERE paid >= '2026-06-01'
  AND paid < '2026-07-01'
ORDER BY id;`,
    searchIndex: 'paid_date',
    expected: [[10], [11]],
    checks: [{
      change: "INSERT INTO payments VALUES (21, '2026-06-16');",
      expected: [[10], [11], [21]],
      feedback: 'A new June payment has ID 21. Filter on the date so the result includes it in ID order.',
    }],
    hint: 'With years first and two-digit months and days, these strings sort by date. Compare paid directly to two boundaries. Include 1 June and exclude 1 July.',
    solved: 'Both rows stayed. SQLite could search the indexed date range because the filter now compares the stored value directly.',
  },
  't551-c3': {
    variants: ['Name match', "upper(name) = 'CEDAR'", "lower(name) = 'cedar'", "name = 'cedar'"],
    task: 'Find the shop named Cedar, ignoring case. Keep the name as entered and get SQLite to search the index named shop_name.',
    setup: `CREATE TABLE shops (name TEXT);
INSERT INTO shops VALUES
  ('Cedar'), ('Maple'), ('Oak');
CREATE UNIQUE INDEX shop_name
  ON shops(lower(name));`,
    starter: `SELECT name FROM shops
WHERE upper(name) = 'CEDAR';`,
    example: `SELECT name FROM shops
WHERE lower(name) = 'cedar';`,
    searchIndex: 'shop_name',
    expected: [['Cedar']],
    checks: [{
      change: "UPDATE shops SET name = 'CeDAR' WHERE name = 'Cedar';",
      expected: [['CeDAR']],
      feedback: 'The shop changed its lettering to CeDAR. Keep the original spelling in the result and ignore case only in the filter.',
    }],
    hint: 'The stored keys use lower(name). Try matching that expression and the value’s case. Check SCAN versus SEARCH below.',
    solved: 'The name is identical in both runs. Matching the index expression also gave the planner a direct search for cedar.',
  },
  't560-c5': {
    variants: ['Comparison', "json_extract(data, '$.qty') > '5'", "CAST(json_extract(data, '$.qty') AS INTEGER) > 5", "json_extract(data, '$.qty') > 5"],
    task: 'This shop stores quantities as JSON strings. Fix the filter for stock over five. Keep the item and original string in ID order.',
    setup: `CREATE TABLE stock (
  id INTEGER PRIMARY KEY,
  item TEXT, data TEXT
);
INSERT INTO stock VALUES
  (1, 'Cup', '{"qty":"7"}'),
  (2, 'Pen', '{"qty":"12"}'),
  (3, 'Key', '{"qty":"3"}'),
  (4, 'Bag', '{}');`,
    starter: `SELECT item, json_extract(data, '$.qty') AS qty
FROM stock
WHERE json_extract(data, '$.qty') > '5'
ORDER BY id;`,
    example: `SELECT item, json_extract(data, '$.qty') AS qty
FROM stock
WHERE CAST(json_extract(data, '$.qty') AS INTEGER) > 5
ORDER BY id;`,
    expected: [['Cup', '7'], ['Pen', '12']],
    checks: [{
      change: `INSERT INTO stock VALUES (5, 'Pin', '{"qty":"50"}'), (6, 'Fan', '{"qty":"5"}');`,
      expected: [['Cup', '7'], ['Pen', '12'], ['Pin', '50']],
      feedback: 'Another row has 50 items and one has 5. Keep quantities strictly above five, even for newly added items.',
    }],
    hint: 'Compare as numbers in WHERE. Wrap the extracted string in CAST(… AS INTEGER) and use 5 without quotes.',
    solved: 'Both 7 and 12 exceed five. The missing quantity yields NULL. This SQLite example uses strings deliberately. PostgreSQL’s ->> also extracts numbers as text.',
  },
  't557-c3': {
    variants: ['Invoice ID', '91', '7', '41'],
    task: 'Record a £5 line for company 7. Its invoice is 41. Keep the company and price fixed and correct the invoice ID.',
    setup: `CREATE TABLE invoices (
  company INTEGER NOT NULL,
  id INTEGER NOT NULL,
  PRIMARY KEY (company, id)
);
INSERT INTO invoices VALUES (3, 91), (7, 41);
CREATE TABLE lines (
  company INTEGER NOT NULL,
  invoice INTEGER NOT NULL,
  pounds INTEGER NOT NULL,
  FOREIGN KEY (company, invoice)
    REFERENCES invoices(company, id)
);`,
    starter: 'INSERT INTO lines\nVALUES (7, 91, 5);',
    example: 'INSERT INTO lines\nVALUES (7, 41, 5);',
    inspect: 'SELECT * FROM lines ORDER BY company, invoice',
    expected: [[7, 41, 5]],
    hint: 'Look for the pair starting with company 7 in invoices. The ID in the second position has to belong to that company.',
    solved: 'The pair exists, so the line fits. This checks a link between two rows. A separate access policy controls who can read them.',
  },
  't8-c2': {
    variants: ['Page boundary', "placed < '09:15'", "(placed, id) < ('09:15', 43)", "placed <= '09:15'"],
    task: 'The previous page ended at (09:15, 43). Fetch the next two order IDs, including the other order from 09:15.',
    setup: `CREATE TABLE orders (
  id INTEGER PRIMARY KEY,
  placed TEXT NOT NULL
);
INSERT INTO orders VALUES
  (40, '09:12'), (41, '09:14'),
  (42, '09:15'), (43, '09:15'),
  (44, '09:17');
CREATE INDEX by_time ON orders(placed, id);`,
    starter: `SELECT id FROM orders
WHERE placed < '09:15'
ORDER BY placed DESC, id DESC
LIMIT 2;`,
    example: `SELECT id FROM orders
WHERE (placed, id) < ('09:15', 43)
ORDER BY placed DESC, id DESC
LIMIT 2;`,
    expected: [[42], [41]],
    checks: [{
      change: "INSERT INTO orders VALUES (87, '09:14');",
      expected: [[42], [87]],
      feedback: 'Another order appeared at 09:14. It has a higher ID but an earlier time than the cursor. Compare time first, then ID.',
    }],
    hint: 'Keep older orders and also those at 09:15 with an ID below 43. Compare the pair of columns in the same order as the sort.',
    solved: 'You kept 42, skipped 43 and included the next earlier order. The pair gives a precise boundary.',
  },
  't24-c2': {
    variants: ['Seller field', 'o.printed', 's.id', 's.name'],
    task: 'Show each order number with the seller’s current name, oldest order first. The seller renamed the shop after order 42.',
    setup: `CREATE TABLE sellers (
  id INTEGER PRIMARY KEY, name TEXT
);
INSERT INTO sellers VALUES (7, 'Ink House');
CREATE TABLE orders (
  id INTEGER PRIMARY KEY,
  seller_id INTEGER, printed TEXT
);
INSERT INTO orders VALUES
  (42, 7, 'Indigo'), (43, 7, 'Ink House');`,
    starter: `SELECT o.id, o.printed
FROM orders o
JOIN sellers s ON s.id = o.seller_id
ORDER BY o.id;`,
    example: `SELECT o.id, s.name
FROM orders o
JOIN sellers s ON s.id = o.seller_id
ORDER BY o.id;`,
    expected: [[42, 'Ink House'], [43, 'Ink House']],
    checks: [{
      change: "UPDATE sellers SET name = 'Tinta';",
      expected: [[42, 'Tinta'], [43, 'Tinta']],
      feedback: 'The seller now trades under Tinta. Join to the current seller name so both orders follow the change.',
    }],
    hint: 'The join already finds the seller. Change the second column to read from the seller named s.',
    solved: 'Both rows now show the current shop. The printed name on the first receipt is still Indigo.',
  },
  't262-c2': {
    variants: ['Count', 'COUNT(*)', 'COUNT(o.id)', 'COUNT(c.id)'],
    task: 'Count orders per customer, paid or open. Keep all three names in ID order, including Asha with zero.',
    setup: sales,
    starter: `SELECT c.name, COUNT(*) AS orders
FROM customers c
LEFT JOIN orders o
  ON o.customer_id = c.id
GROUP BY c.id, c.name
ORDER BY c.id;`,
    example: `SELECT c.name, COUNT(o.id) AS orders
FROM customers c
LEFT JOIN orders o
  ON o.customer_id = c.id
GROUP BY c.id, c.name
ORDER BY c.id;`,
    expected: [['Maya', 2], ['Asha', 0], ['Ravi', 1]],
    checks: [{
      change: "INSERT INTO orders VALUES (45, 8, 'open');",
      expected: [['Maya', 2], ['Asha', 1], ['Ravi', 1]],
      feedback: 'Asha made her first order. Count matching order IDs so her result rises to one.',
    }],
    hint: 'Asha gets an empty order in the join. Count a field that has a value only on real orders.',
    solved: 'Asha’s row stays in the report. The count skips her missing order ID.',
  },
  't262-c6': {
    variants: ['Before the status check', 'WHERE', 'OR', 'AND'],
    task: 'Show the three customers in ID order with their paid order counts. Ravi has only an open order.',
    setup: sales,
    starter: `SELECT c.name, COUNT(o.id) AS paid
FROM customers c
LEFT JOIN orders o ON o.customer_id = c.id
WHERE o.status = 'paid'
GROUP BY c.id, c.name
ORDER BY c.id;`,
    example: `SELECT c.name, COUNT(o.id) AS paid
FROM customers c
LEFT JOIN orders o ON o.customer_id = c.id
  AND o.status = 'paid'
GROUP BY c.id, c.name
ORDER BY c.id;`,
    expected: [['Maya', 2], ['Asha', 0], ['Ravi', 0]],
    checks: [{
      change: "UPDATE orders SET status = 'paid' WHERE id = 44;",
      expected: [['Maya', 2], ['Asha', 0], ['Ravi', 1]],
      feedback: 'Ravi has just paid. Filter matches by the order status so his payment now counts.',
    }],
    hint: 'Keep the test on status, but make it part of the matching rule. Try AND in place of WHERE.',
    solved: 'Asha and Ravi both have zero paid orders. The join kept their names even when no paid order matched.',
  },
  't553-c2': {
    variants: ['Start at', 'id = 1', 'id = 9', 'id = 4'],
    task: 'Find the Photos folder (4) and its descendants. Return their names and depths, starting at 0, in ID order. Leave Music out.',
    setup: `CREATE TABLE folders (
  id INTEGER PRIMARY KEY,
  name TEXT,
  parent_id INTEGER REFERENCES folders(id)
);
INSERT INTO folders VALUES
  (1, 'Home', NULL),
  (4, 'Photos', 1),
  (5, 'Music', 1),
  (9, 'Trips', 4),
  (10, 'Kochi', 9);`,
    starter: `WITH RECURSIVE tree(id, name, depth) AS (
  SELECT id, name, 0 FROM folders WHERE id = 1
  UNION ALL
  SELECT f.id, f.name, t.depth + 1
  FROM folders f JOIN tree t ON f.parent_id = t.id
  WHERE t.depth < 8
)
SELECT name, depth FROM tree ORDER BY id;`,
    example: `WITH RECURSIVE tree(id, name, depth) AS (
  SELECT id, name, 0 FROM folders WHERE id = 4
  UNION ALL
  SELECT f.id, f.name, t.depth + 1
  FROM folders f JOIN tree t ON f.parent_id = t.id
  WHERE t.depth < 8
)
SELECT name, depth FROM tree ORDER BY id;`,
    expected: [['Photos', 0], ['Trips', 1], ['Kochi', 2]],
    checks: [{
      change: "INSERT INTO folders VALUES (11, '2026', 10);",
      expected: [['Photos', 0], ['Trips', 1], ['Kochi', 2], ['2026', 3]],
      feedback: 'Kochi now has a subfolder. The recursive part needs to follow it to depth three.',
    }],
    hint: 'Change the ID in the first SELECT. Watch how the rest of the query follows parent_id without naming Trips or Kochi.',
    solved: 'Photos is the starting row. Trips is its child, and Kochi appears one step further down.',
  },
  't261-c3': {
    variants: ['Customer ID', '99', '7', '8'],
    task: 'Save order 42 for Maya. Her customer ID is 7 and the total is ₹500. Run the import once to see why it fails.',
    setup: `CREATE TABLE customers (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL
);
INSERT INTO customers VALUES
  (7, 'Maya'), (8, 'Asha');
CREATE TABLE orders (
  id INTEGER PRIMARY KEY,
  customer_id INTEGER NOT NULL REFERENCES customers(id),
  total INTEGER NOT NULL CHECK (total >= 0)
);`,
    starter: 'INSERT INTO orders\nVALUES (42, 99, 500);',
    example: 'INSERT INTO orders\nVALUES (42, 7, 500);',
    inspect: 'SELECT o.id, c.name AS owner, o.total FROM orders o JOIN customers c ON c.id = o.customer_id ORDER BY o.id',
    expected: [[42, 'Maya', 500]],
    hint: 'The middle value names a customer. ID 8 is valid too, but whose order would that be?',
    solved: 'Order 42 points to Maya. A foreign key can verify that the customer exists. You still have to pick the right person.',
  },
  't263-c2': {
    variants: ['Which customers?', "city = 'Mumbai'", 'id = 8', 'id = 7'],
    task: 'Maya moved to Pune. Change her current city once. Asha still lives in Mumbai.',
    setup: `CREATE TABLE customers (
  id INTEGER PRIMARY KEY,
  name TEXT, city TEXT
);
INSERT INTO customers VALUES
  (7, 'Maya', 'Mumbai'),
  (8, 'Asha', 'Mumbai');
CREATE TABLE orders (
  id INTEGER PRIMARY KEY,
  customer_id INTEGER REFERENCES customers(id)
);
INSERT INTO orders VALUES
  (42, 7), (43, 8), (44, 7);`,
    starter: "UPDATE customers\nSET city = 'Pune'\nWHERE city = 'Mumbai';",
    example: "UPDATE customers\nSET city = 'Pune'\nWHERE id = 7;",
    inspect: 'SELECT o.id AS sale, c.name, c.city FROM orders o JOIN customers c ON c.id = o.customer_id ORDER BY o.id',
    expected: [[42, 'Maya', 'Pune'], [43, 'Asha', 'Mumbai'], [44, 'Maya', 'Pune']],
    hint: 'The result joins each order to its owner. Which column identifies Maya alone?',
    solved: 'Both of Maya’s orders now show Pune. The orders still store the same customer IDs.',
  },
}
