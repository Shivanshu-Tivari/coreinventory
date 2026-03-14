const { pool } = require('../db/connection');
const { Parser } = require('json2csv');

async function list(req, res) {
  try {
    const { type, product_id, from, to } = req.query;
    let sql = `SELECT m.*, p.name AS product_name, p.sku,
       fl.name AS from_location_name, tl.name AS to_location_name,
       u.email AS done_by_email
       FROM move_history m
       JOIN products p ON m.product_id = p.id
       LEFT JOIN locations fl ON m.from_location_id = fl.id
       LEFT JOIN locations tl ON m.to_location_id = tl.id
       LEFT JOIN users u ON m.done_by = u.id
       WHERE 1=1`;
    const params = [];
    if (type) { sql += ' AND m.type = ?'; params.push(type); }
    if (product_id) { sql += ' AND m.product_id = ?'; params.push(product_id); }
    if (from) { sql += ' AND m.created_at >= ?'; params.push(from); }
    if (to) { sql += ' AND m.created_at <= ?'; params.push(to + ' 23:59:59'); }
    sql += ' ORDER BY m.created_at DESC LIMIT 500';
    const [rows] = await pool.execute(sql, params);
    res.json(rows.map(r => ({ ...r, qty_change: Number(r.qty_change) })));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

async function exportCsv(req, res) {
  try {
    const { type, product_id, from, to } = req.query;
    let sql = `SELECT m.created_at, m.type, m.reference_id AS reference, p.name AS product_name, p.sku,
       fl.name AS from_location, tl.name AS to_location, m.qty_change, u.email AS done_by
       FROM move_history m
       JOIN products p ON m.product_id = p.id
       LEFT JOIN locations fl ON m.from_location_id = fl.id
       LEFT JOIN locations tl ON m.to_location_id = tl.id
       LEFT JOIN users u ON m.done_by = u.id
       WHERE 1=1`;
    const params = [];
    if (type) { sql += ' AND m.type = ?'; params.push(type); }
    if (product_id) { sql += ' AND m.product_id = ?'; params.push(product_id); }
    if (from) { sql += ' AND m.created_at >= ?'; params.push(from); }
    if (to) { sql += ' AND m.created_at <= ?'; params.push(to + ' 23:59:59'); }
    sql += ' ORDER BY m.created_at DESC';
    const [rows] = await pool.execute(sql, params);
    const parser = new Parser();
    const csv = parser.parse(rows);
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename=move-history.csv');
    res.send(csv);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

module.exports = { list, exportCsv };
