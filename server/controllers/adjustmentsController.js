const { pool } = require('../db/connection');

function genRef() {
  return 'ADJ-' + Date.now() + '-' + Math.random().toString(36).slice(2, 8);
}

async function list(req, res) {
  try {
    const [rows] = await pool.execute(
      `SELECT a.*, p.name AS product_name, p.sku, l.name AS location_name
       FROM adjustments a LEFT JOIN products p ON a.product_id = p.id LEFT JOIN locations l ON a.location_id = l.id
       ORDER BY a.created_at DESC`
    );
    res.json(rows.map(r => ({
      ...r,
      recorded_qty: r.recorded_qty != null ? Number(r.recorded_qty) : null,
      counted_qty: r.counted_qty != null ? Number(r.counted_qty) : null,
      difference: r.difference != null ? Number(r.difference) : null,
    })));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

async function getById(req, res) {
  try {
    const { id } = req.params;
    const [rows] = await pool.execute(
      `SELECT a.*, p.name AS product_name, p.sku, l.name AS location_name, w.name AS warehouse_name
       FROM adjustments a LEFT JOIN products p ON a.product_id = p.id LEFT JOIN locations l ON a.location_id = l.id LEFT JOIN warehouses w ON l.warehouse_id = w.id
       WHERE a.id = ?`,
      [id]
    );
    if (!rows.length) return res.status(404).json({ error: 'Adjustment not found' });
    const r = rows[0];
    res.json({
      ...r,
      recorded_qty: r.recorded_qty != null ? Number(r.recorded_qty) : null,
      counted_qty: r.counted_qty != null ? Number(r.counted_qty) : null,
      difference: r.difference != null ? Number(r.difference) : null,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

async function create(req, res) {
  try {
    const { productId, locationId, countedQty, reason, notes, date } = req.body;
    if (!productId || !locationId || countedQty == null) return res.status(400).json({ error: 'productId, locationId and countedQty are required' });
    const [userRows] = await pool.execute('SELECT id FROM users WHERE firebase_uid = ?', [req.user.uid]);
    const userId = userRows[0]?.id || null;

    const [stockRows] = await pool.execute('SELECT qty FROM stock WHERE product_id = ? AND location_id = ?', [productId, locationId]);
    const recordedQty = stockRows[0] ? Number(stockRows[0].qty) : 0;
    const counted = Number(countedQty);
    const difference = counted - recordedQty;

    const reference = genRef();
    await pool.execute(
      'INSERT INTO adjustments (reference, product_id, location_id, recorded_qty, counted_qty, difference, reason, notes, date, created_by, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [reference, productId, locationId, recordedQty, counted, difference, reason || null, notes || null, date || new Date().toISOString().slice(0, 10), userId, 'Draft']
    );
    const [rows] = await pool.execute('SELECT * FROM adjustments WHERE reference = ?', [reference]);
    const r = rows[0];
    res.status(201).json({
      ...r,
      recorded_qty: Number(r.recorded_qty),
      counted_qty: Number(r.counted_qty),
      difference: Number(r.difference),
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

async function apply(req, res) {
  try {
    const { id } = req.params;
    const [adjustments] = await pool.execute('SELECT * FROM adjustments WHERE id = ?', [id]);
    if (!adjustments.length) return res.status(404).json({ error: 'Adjustment not found' });
    const adj = adjustments[0];
    if (adj.status === 'Done') return res.status(400).json({ error: 'Adjustment already applied' });

    const [userRows] = await pool.execute('SELECT id FROM users WHERE firebase_uid = ?', [req.user.uid]);
    const userId = userRows[0]?.id || null;
    const difference = Number(adj.difference);

    await pool.execute(
      'INSERT INTO stock (product_id, location_id, qty) VALUES (?, ?, ?) ON DUPLICATE KEY UPDATE qty = ?',
      [adj.product_id, adj.location_id, Number(adj.counted_qty), Number(adj.counted_qty)]
    );
    await pool.execute(
      'INSERT INTO move_history (type, reference_id, product_id, from_location_id, to_location_id, qty_change, done_by) VALUES (?, ?, ?, ?, ?, ?, ?)',
      ['Adjustment', parseInt(id), adj.product_id, adj.location_id, adj.location_id, difference, userId]
    );
    await pool.execute('UPDATE adjustments SET status = ? WHERE id = ?', ['Done', id]);

    const [updated] = await pool.execute('SELECT * FROM adjustments WHERE id = ?', [id]);
    res.json(updated[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

module.exports = { list, getById, create, apply };
