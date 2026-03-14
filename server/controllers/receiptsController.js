const { pool } = require('../db/connection');

function genRef() {
  return 'REC-' + Date.now() + '-' + Math.random().toString(36).slice(2, 8);
}

async function list(req, res) {
  try {
    const [rows] = await pool.execute(
      `SELECT r.*, w.name AS warehouse_name FROM receipts r LEFT JOIN warehouses w ON r.warehouse_id = w.id ORDER BY r.created_at DESC`
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

async function getById(req, res) {
  try {
    const { id } = req.params;
    const [receipts] = await pool.execute(
      `SELECT r.*, w.name AS warehouse_name FROM receipts r LEFT JOIN warehouses w ON r.warehouse_id = w.id WHERE r.id = ?`,
      [id]
    );
    if (!receipts.length) return res.status(404).json({ error: 'Receipt not found' });
    const receipt = receipts[0];
    const [lines] = await pool.execute(
      `SELECT rl.*, p.name AS product_name, p.sku FROM receipt_lines rl JOIN products p ON rl.product_id = p.id WHERE rl.receipt_id = ?`,
      [id]
    );
    receipt.lines = lines.map(l => ({ ...l, expected_qty: Number(l.expected_qty), received_qty: Number(l.received_qty) }));
    res.json(receipt);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

async function create(req, res) {
  try {
    const { supplier, date, warehouseId, notes, lines } = req.body;
    const [userRows] = await pool.execute('SELECT id FROM users WHERE firebase_uid = ?', [req.user.uid]);
    const userId = userRows[0]?.id || null;
    const reference = genRef();
    const [result] = await pool.execute(
      'INSERT INTO receipts (reference, supplier, warehouse_id, notes, date, created_by, status) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [reference, supplier || null, warehouseId || null, notes || null, date || null, userId, 'Draft']
    );
    const receiptId = result.insertId;
    if (Array.isArray(lines) && lines.length) {
      for (const line of lines) {
        await pool.execute(
          'INSERT INTO receipt_lines (receipt_id, product_id, expected_qty, received_qty) VALUES (?, ?, ?, ?)',
          [receiptId, line.productId, line.expectedQty ?? 0, line.receivedQty ?? 0]
        );
      }
    }
    const [rows] = await pool.execute('SELECT * FROM receipts WHERE id = ?', [receiptId]);
    res.status(201).json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

async function update(req, res) {
  try {
    const { id } = req.params;
    const { supplier, date, warehouseId, notes, status, lines } = req.body;
    const [existing] = await pool.execute('SELECT * FROM receipts WHERE id = ?', [id]);
    if (!existing.length) return res.status(404).json({ error: 'Receipt not found' });
    if (existing[0].status === 'Done') return res.status(400).json({ error: 'Cannot edit completed receipt' });

    if (supplier !== undefined) await pool.execute('UPDATE receipts SET supplier = ? WHERE id = ?', [supplier, id]);
    if (date !== undefined) await pool.execute('UPDATE receipts SET date = ? WHERE id = ?', [date, id]);
    if (warehouseId !== undefined) await pool.execute('UPDATE receipts SET warehouse_id = ? WHERE id = ?', [warehouseId, id]);
    if (notes !== undefined) await pool.execute('UPDATE receipts SET notes = ? WHERE id = ?', [notes, id]);
    if (status !== undefined) await pool.execute('UPDATE receipts SET status = ? WHERE id = ?', [status, id]);

    if (Array.isArray(lines)) {
      await pool.execute('DELETE FROM receipt_lines WHERE receipt_id = ?', [id]);
      for (const line of lines) {
        await pool.execute(
          'INSERT INTO receipt_lines (receipt_id, product_id, expected_qty, received_qty) VALUES (?, ?, ?, ?)',
          [id, line.productId, line.expectedQty ?? 0, line.receivedQty ?? 0]
        );
      }
    }
    const [rows] = await pool.execute('SELECT * FROM receipts WHERE id = ?', [id]);
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

async function validate(req, res) {
  try {
    const { id } = req.params;
    const [receipts] = await pool.execute('SELECT * FROM receipts WHERE id = ?', [id]);
    if (!receipts.length) return res.status(404).json({ error: 'Receipt not found' });
    const receipt = receipts[0];
    if (receipt.status === 'Done') return res.status(400).json({ error: 'Receipt already validated' });

    const [userRows] = await pool.execute('SELECT id FROM users WHERE firebase_uid = ?', [req.user.uid]);
    const userId = userRows[0]?.id || null;

    const [lines] = await pool.execute(
      'SELECT rl.*, p.name AS product_name FROM receipt_lines rl JOIN products p ON rl.product_id = p.id WHERE rl.receipt_id = ?',
      [id]
    );
    if (!lines.length) return res.status(400).json({ error: 'No lines to validate' });

    let defaultLocationId = null;
    if (receipt.warehouse_id) {
      const [locRows] = await pool.execute('SELECT id FROM locations WHERE warehouse_id = ? LIMIT 1', [receipt.warehouse_id]);
      defaultLocationId = locRows[0]?.id || null;
    }
    if (!defaultLocationId) return res.status(400).json({ error: 'Receipt must have a warehouse with at least one location to validate' });

    const conn = await pool.getConnection();
    try {
      await conn.beginTransaction();
      for (const line of lines) {
        const received = Number(line.received_qty) || 0;
        if (received <= 0) continue;
        const locId = defaultLocationId;
        await conn.execute(
          'INSERT INTO stock (product_id, location_id, qty) VALUES (?, ?, ?) ON DUPLICATE KEY UPDATE qty = qty + ?',
          [line.product_id, locId, received, received]
        );
        await conn.execute(
          'INSERT INTO move_history (type, reference_id, product_id, to_location_id, qty_change, done_by) VALUES (?, ?, ?, ?, ?, ?)',
          ['Receipt', parseInt(id), line.product_id, locId, received, userId]
        );
      }
      await conn.execute('UPDATE receipts SET status = ? WHERE id = ?', ['Done', id]);
      await conn.commit();
    } catch (e) {
      await conn.rollback();
      throw e;
    } finally {
      conn.release();
    }

    const [updated] = await pool.execute('SELECT * FROM receipts WHERE id = ?', [id]);
    res.json(updated[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

module.exports = { list, getById, create, update, validate };
