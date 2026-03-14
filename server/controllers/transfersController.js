const { pool } = require('../db/connection');

function genRef() {
  return 'TRF-' + Date.now() + '-' + Math.random().toString(36).slice(2, 8);
}

async function list(req, res) {
  try {
    const [rows] = await pool.execute(
      `SELECT t.*, fl.name AS from_location_name, tl.name AS to_location_name
       FROM transfers t
       LEFT JOIN locations fl ON t.from_location_id = fl.id
       LEFT JOIN locations tl ON t.to_location_id = tl.id
       ORDER BY t.created_at DESC`
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

async function getById(req, res) {
  try {
    const { id } = req.params;
    const [transfers] = await pool.execute(
      `SELECT t.*, fl.name AS from_location_name, tl.name AS to_location_name
       FROM transfers t LEFT JOIN locations fl ON t.from_location_id = fl.id LEFT JOIN locations tl ON t.to_location_id = tl.id WHERE t.id = ?`,
      [id]
    );
    if (!transfers.length) return res.status(404).json({ error: 'Transfer not found' });
    const transfer = transfers[0];
    const [lines] = await pool.execute(
      `SELECT tl.*, p.name AS product_name, p.sku FROM transfer_lines tl JOIN products p ON tl.product_id = p.id WHERE tl.transfer_id = ?`,
      [id]
    );
    transfer.lines = lines.map(l => ({ ...l, qty: Number(l.qty) }));
    res.json(transfer);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

async function create(req, res) {
  try {
    const { fromLocationId, toLocationId, date, notes, lines } = req.body;
    if (!fromLocationId || !toLocationId) return res.status(400).json({ error: 'fromLocationId and toLocationId are required' });
    const [userRows] = await pool.execute('SELECT id FROM users WHERE firebase_uid = ?', [req.user.uid]);
    const userId = userRows[0]?.id || null;
    const reference = genRef();
    const [result] = await pool.execute(
      'INSERT INTO transfers (reference, from_location_id, to_location_id, notes, date, created_by, status) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [reference, fromLocationId, toLocationId, notes || null, date || null, userId, 'Draft']
    );
    const transferId = result.insertId;
    if (Array.isArray(lines) && lines.length) {
      for (const line of lines) {
        await pool.execute(
          'INSERT INTO transfer_lines (transfer_id, product_id, qty) VALUES (?, ?, ?)',
          [transferId, line.productId, line.qty ?? 0]
        );
      }
    }
    const [rows] = await pool.execute('SELECT * FROM transfers WHERE id = ?', [transferId]);
    res.status(201).json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

async function update(req, res) {
  try {
    const { id } = req.params;
    const { fromLocationId, toLocationId, date, notes, status, lines } = req.body;
    const [existing] = await pool.execute('SELECT * FROM transfers WHERE id = ?', [id]);
    if (!existing.length) return res.status(404).json({ error: 'Transfer not found' });
    if (existing[0].status === 'Done') return res.status(400).json({ error: 'Cannot edit completed transfer' });

    if (fromLocationId !== undefined) await pool.execute('UPDATE transfers SET from_location_id = ? WHERE id = ?', [fromLocationId, id]);
    if (toLocationId !== undefined) await pool.execute('UPDATE transfers SET to_location_id = ? WHERE id = ?', [toLocationId, id]);
    if (date !== undefined) await pool.execute('UPDATE transfers SET date = ? WHERE id = ?', [date, id]);
    if (notes !== undefined) await pool.execute('UPDATE transfers SET notes = ? WHERE id = ?', [notes, id]);
    if (status !== undefined) await pool.execute('UPDATE transfers SET status = ? WHERE id = ?', [status, id]);

    if (Array.isArray(lines)) {
      await pool.execute('DELETE FROM transfer_lines WHERE transfer_id = ?', [id]);
      for (const line of lines) {
        await pool.execute(
          'INSERT INTO transfer_lines (transfer_id, product_id, qty) VALUES (?, ?, ?)',
          [id, line.productId, line.qty ?? 0]
        );
      }
    }
    const [rows] = await pool.execute('SELECT * FROM transfers WHERE id = ?', [id]);
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

async function validate(req, res) {
  try {
    const { id } = req.params;
    const [transfers] = await pool.execute('SELECT * FROM transfers WHERE id = ?', [id]);
    if (!transfers.length) return res.status(404).json({ error: 'Transfer not found' });
    const transfer = transfers[0];
    if (transfer.status === 'Done') return res.status(400).json({ error: 'Transfer already validated' });

    const [userRows] = await pool.execute('SELECT id FROM users WHERE firebase_uid = ?', [req.user.uid]);
    const userId = userRows[0]?.id || null;

    const [lines] = await pool.execute('SELECT * FROM transfer_lines WHERE transfer_id = ?', [id]);
    if (!lines.length) return res.status(400).json({ error: 'No lines to validate' });

    for (const line of lines) {
      const [stockRows] = await pool.execute(
        'SELECT id, qty FROM stock WHERE product_id = ? AND location_id = ?',
        [line.product_id, transfer.from_location_id]
      );
      const available = stockRows[0] ? Number(stockRows[0].qty) : 0;
      if (available < Number(line.qty)) {
        const [p] = await pool.execute('SELECT name FROM products WHERE id = ?', [line.product_id]);
        return res.status(400).json({ error: `Insufficient stock at source for ${p[0]?.name || line.product_id}. Available: ${available}, required: ${line.qty}` });
      }
    }

    const conn = await pool.getConnection();
    try {
      await conn.beginTransaction();
      for (const line of lines) {
        const qty = Number(line.qty);
        await conn.execute(
          'UPDATE stock SET qty = qty - ? WHERE product_id = ? AND location_id = ?',
          [qty, line.product_id, transfer.from_location_id]
        );
        await conn.execute(
          'INSERT INTO stock (product_id, location_id, qty) VALUES (?, ?, ?) ON DUPLICATE KEY UPDATE qty = qty + ?',
          [line.product_id, transfer.to_location_id, qty, qty]
        );
        await conn.execute(
          'INSERT INTO move_history (type, reference_id, product_id, from_location_id, to_location_id, qty_change, done_by) VALUES (?, ?, ?, ?, ?, ?, ?)',
          ['Transfer', parseInt(id), line.product_id, transfer.from_location_id, transfer.to_location_id, qty, userId]
        );
      }
      await conn.execute('UPDATE transfers SET status = ? WHERE id = ?', ['Done', id]);
      await conn.commit();
    } catch (e) {
      await conn.rollback();
      throw e;
    } finally {
      conn.release();
    }

    const [updated] = await pool.execute('SELECT * FROM transfers WHERE id = ?', [id]);
    res.json(updated[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

module.exports = { list, getById, create, update, validate };
