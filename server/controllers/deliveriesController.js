const { pool } = require('../db/connection');

function genRef() {
  return 'DEL-' + Date.now() + '-' + Math.random().toString(36).slice(2, 8);
}

async function list(req, res) {
  try {
    const [rows] = await pool.execute(
      `SELECT d.*, w.name AS warehouse_name FROM deliveries d LEFT JOIN warehouses w ON d.warehouse_id = w.id ORDER BY d.created_at DESC`
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

async function getById(req, res) {
  try {
    const { id } = req.params;
    const [deliveries] = await pool.execute(
      `SELECT d.*, w.name AS warehouse_name FROM deliveries d LEFT JOIN warehouses w ON d.warehouse_id = w.id WHERE d.id = ?`,
      [id]
    );
    if (!deliveries.length) return res.status(404).json({ error: 'Delivery not found' });
    const delivery = deliveries[0];
    const [lines] = await pool.execute(
      `SELECT dl.*, p.name AS product_name, p.sku FROM delivery_lines dl JOIN products p ON dl.product_id = p.id WHERE dl.delivery_id = ?`,
      [id]
    );
    delivery.lines = lines.map(l => ({ ...l, qty: Number(l.qty) }));
    res.json(delivery);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

async function create(req, res) {
  try {
    const { customer, date, warehouseId, notes, lines } = req.body;
    const [userRows] = await pool.execute('SELECT id FROM users WHERE firebase_uid = ?', [req.user.uid]);
    const userId = userRows[0]?.id || null;
    const reference = genRef();
    const [result] = await pool.execute(
      'INSERT INTO deliveries (reference, customer, warehouse_id, notes, date, created_by, status) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [reference, customer || null, warehouseId || null, notes || null, date || null, userId, 'Draft']
    );
    const deliveryId = result.insertId;
    if (Array.isArray(lines) && lines.length) {
      for (const line of lines) {
        await pool.execute(
          'INSERT INTO delivery_lines (delivery_id, product_id, qty) VALUES (?, ?, ?)',
          [deliveryId, line.productId, line.qty ?? 0]
        );
      }
    }
    const [rows] = await pool.execute('SELECT * FROM deliveries WHERE id = ?', [deliveryId]);
    res.status(201).json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

async function update(req, res) {
  try {
    const { id } = req.params;
    const { customer, date, warehouseId, notes, status, lines } = req.body;
    const [existing] = await pool.execute('SELECT * FROM deliveries WHERE id = ?', [id]);
    if (!existing.length) return res.status(404).json({ error: 'Delivery not found' });
    if (existing[0].status === 'Done') return res.status(400).json({ error: 'Cannot edit completed delivery' });

    if (customer !== undefined) await pool.execute('UPDATE deliveries SET customer = ? WHERE id = ?', [customer, id]);
    if (date !== undefined) await pool.execute('UPDATE deliveries SET date = ? WHERE id = ?', [date, id]);
    if (warehouseId !== undefined) await pool.execute('UPDATE deliveries SET warehouse_id = ? WHERE id = ?', [warehouseId, id]);
    if (notes !== undefined) await pool.execute('UPDATE deliveries SET notes = ? WHERE id = ?', [notes, id]);
    if (status !== undefined) await pool.execute('UPDATE deliveries SET status = ? WHERE id = ?', [status, id]);

    if (Array.isArray(lines)) {
      await pool.execute('DELETE FROM delivery_lines WHERE delivery_id = ?', [id]);
      for (const line of lines) {
        await pool.execute(
          'INSERT INTO delivery_lines (delivery_id, product_id, qty) VALUES (?, ?, ?)',
          [id, line.productId, line.qty ?? 0]
        );
      }
    }
    const [rows] = await pool.execute('SELECT * FROM deliveries WHERE id = ?', [id]);
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

async function validate(req, res) {
  try {
    const { id } = req.params;
    const [deliveries] = await pool.execute('SELECT * FROM deliveries WHERE id = ?', [id]);
    if (!deliveries.length) return res.status(404).json({ error: 'Delivery not found' });
    const delivery = deliveries[0];
    if (delivery.status === 'Done') return res.status(400).json({ error: 'Delivery already validated' });

    const [userRows] = await pool.execute('SELECT id FROM users WHERE firebase_uid = ?', [req.user.uid]);
    const userId = userRows[0]?.id || null;

    const [lines] = await pool.execute(
      'SELECT dl.* FROM delivery_lines dl WHERE dl.delivery_id = ?',
      [id]
    );
    if (!lines.length) return res.status(400).json({ error: 'No lines to validate' });

    const [locations] = await pool.execute(
      'SELECT l.id FROM locations l WHERE l.warehouse_id = ?',
      [delivery.warehouse_id]
    );
    const locIds = locations.map(l => l.id);
    if (!locIds.length) return res.status(400).json({ error: 'Warehouse has no locations' });

    for (const line of lines) {
      const placeholders = locIds.map(() => '?').join(',');
      const [stockRows] = await pool.execute(
        `SELECT location_id, qty FROM stock WHERE product_id = ? AND location_id IN (${placeholders})`,
        [line.product_id, ...locIds]
      );
      const total = stockRows.reduce((s, r) => s + Number(r.qty), 0);
      if (total < Number(line.qty)) {
        const [p] = await pool.execute('SELECT name, sku FROM products WHERE id = ?', [line.product_id]);
        return res.status(400).json({ error: `Insufficient stock for product ${p[0]?.name || line.product_id}. Available: ${total}, required: ${line.qty}` });
      }
    }

    const conn = await pool.getConnection();
    try {
      await conn.beginTransaction();
      for (const line of lines) {
        let remaining = Number(line.qty);
        const placeholders = locIds.map(() => '?').join(',');
        const [stockRows] = await conn.execute(
          `SELECT id, location_id, qty FROM stock WHERE product_id = ? AND location_id IN (${placeholders}) ORDER BY qty DESC`,
          [line.product_id, ...locIds]
        );
        for (const row of stockRows) {
          if (remaining <= 0) break;
          const take = Math.min(remaining, Number(row.qty));
          if (take <= 0) continue;
          await conn.execute('UPDATE stock SET qty = qty - ? WHERE id = ?', [take, row.id]);
          await conn.execute(
            'INSERT INTO move_history (type, reference_id, product_id, from_location_id, qty_change, done_by) VALUES (?, ?, ?, ?, ?, ?)',
            ['Delivery', parseInt(id), line.product_id, row.location_id, -take, userId]
          );
          remaining -= take;
        }
      }
      await conn.execute('UPDATE deliveries SET status = ? WHERE id = ?', ['Done', id]);
      await conn.commit();
    } catch (e) {
      await conn.rollback();
      throw e;
    } finally {
      conn.release();
    }

    const [updated] = await pool.execute('SELECT * FROM deliveries WHERE id = ?', [id]);
    res.json(updated[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

module.exports = { list, getById, create, update, validate };
