require('dotenv').config();
const { pool } = require('./connection');

async function runSeed() {
  const [whRows] = await pool.execute('SELECT COUNT(*) AS c FROM warehouses');
  if (whRows[0].c > 0) {
    return;
  }

  await pool.execute(
    'INSERT INTO warehouses (name, code, address) VALUES (?, ?, ?)',
    ['Main Warehouse', 'MW', 'Industrial Zone, Block 1']
  );
  const [[{ id: whId }]] = await pool.execute('SELECT id FROM warehouses WHERE code = ?', ['MW']);
  await pool.execute('INSERT INTO locations (warehouse_id, name) VALUES (?, ?)', [whId, 'Rack A']);
  await pool.execute('INSERT INTO locations (warehouse_id, name) VALUES (?, ?)', [whId, 'Rack B']);
  await pool.execute('INSERT INTO locations (warehouse_id, name) VALUES (?, ?)', [whId, 'Production Floor']);

  await pool.execute('INSERT INTO categories (name) VALUES (?)', ['Raw Materials']);
  await pool.execute('INSERT INTO categories (name) VALUES (?)', ['Finished Goods']);
  await pool.execute('INSERT INTO categories (name) VALUES (?)', ['Packaging']);

  const [[{ id: catRaw }]] = await pool.execute('SELECT id FROM categories WHERE name = ?', ['Raw Materials']);
  const [[{ id: catPack }]] = await pool.execute('SELECT id FROM categories WHERE name = ?', ['Packaging']);
  const [[locRackA]] = await pool.execute('SELECT id FROM locations WHERE name = ? AND warehouse_id = ?', ['Rack A', whId]);
  const [[locRackB]] = await pool.execute('SELECT id FROM locations WHERE name = ? AND warehouse_id = ?', ['Rack B', whId]);

  await pool.execute(
    'INSERT INTO products (name, sku, category_id, unit, reorder_point) VALUES (?, ?, ?, ?, ?)',
    ['Steel Rods', 'STL-001', catRaw, 'kg', 20]
  );
  await pool.execute(
    'INSERT INTO products (name, sku, category_id, unit, reorder_point) VALUES (?, ?, ?, ?, ?)',
    ['Wooden Planks', 'WD-001', catRaw, 'pcs', 15]
  );
  await pool.execute(
    'INSERT INTO products (name, sku, category_id, unit, reorder_point) VALUES (?, ?, ?, ?, ?)',
    ['Cardboard Box', 'CB-001', catPack, 'pcs', 30]
  );

  const [[pSteel]] = await pool.execute('SELECT id FROM products WHERE sku = ?', ['STL-001']);
  const [[pWood]] = await pool.execute('SELECT id FROM products WHERE sku = ?', ['WD-001']);
  const [[pBox]] = await pool.execute('SELECT id FROM products WHERE sku = ?', ['CB-001']);

  await pool.execute('INSERT INTO stock (product_id, location_id, qty) VALUES (?, ?, ?)', [pSteel.id, locRackA.id, 100]);
  await pool.execute('INSERT INTO stock (product_id, location_id, qty) VALUES (?, ?, ?)', [pWood.id, locRackB.id, 50]);
  await pool.execute('INSERT INTO stock (product_id, location_id, qty) VALUES (?, ?, ?)', [pBox.id, locRackB.id, 10]);

  await pool.execute(
    'INSERT INTO receipts (reference, supplier, warehouse_id, status, notes, date) VALUES (?, ?, ?, ?, ?, ?)',
    ['REC-001', 'Steel Corp', whId, 'Done', '100kg Steel Rods received', new Date().toISOString().slice(0, 10)]
  );
  await pool.execute(
    'INSERT INTO receipts (reference, supplier, warehouse_id, status, notes, date) VALUES (?, ?, ?, ?, ?, ?)',
    ['REC-002', 'Wood World', whId, 'Draft', '30 Wooden Planks pending', new Date().toISOString().slice(0, 10)]
  );
  const [[r1]] = await pool.execute('SELECT id FROM receipts WHERE reference = ?', ['REC-001']);
  await pool.execute('INSERT INTO receipt_lines (receipt_id, product_id, expected_qty, received_qty) VALUES (?, ?, ?, ?)', [r1.id, pSteel.id, 100, 100]);

  await pool.execute(
    'INSERT INTO deliveries (reference, customer, warehouse_id, status, notes, date) VALUES (?, ?, ?, ?, ?, ?)',
    ['DEL-001', 'ABC Manufacturing', whId, 'Done', '20 Steel Rods delivered', new Date().toISOString().slice(0, 10)]
  );
  const [[d1]] = await pool.execute('SELECT id FROM deliveries WHERE reference = ?', ['DEL-001']);
  await pool.execute('INSERT INTO delivery_lines (delivery_id, product_id, qty) VALUES (?, ?, ?)', [d1.id, pSteel.id, 20]);

  await pool.execute(
    'INSERT INTO move_history (type, reference_id, product_id, to_location_id, qty_change) VALUES (?, ?, ?, ?, ?)',
    ['Receipt', r1.id, pSteel.id, locRackA.id, 100]
  );
  await pool.execute(
    'INSERT INTO move_history (type, reference_id, product_id, from_location_id, qty_change) VALUES (?, ?, ?, ?, ?)',
    ['Delivery', d1.id, pSteel.id, locRackA.id, -20]
  );

  console.log('Seed completed');
}

if (require.main === module) {
  runSeed().then(() => process.exit(0)).catch(e => { console.error(e); process.exit(1); });
}

module.exports = { runSeed };
