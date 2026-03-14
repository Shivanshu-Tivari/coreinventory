const { pool } = require('../db/connection');

async function list(req, res) {
  try {
    const [rows] = await pool.execute(
      `SELECT s.*, p.name AS product_name, p.sku, l.name AS location_name, w.name AS warehouse_name
       FROM stock s JOIN products p ON s.product_id = p.id JOIN locations l ON s.location_id = l.id JOIN warehouses w ON l.warehouse_id = w.id
       ORDER BY p.name, w.name, l.name`
    );
    res.json(rows.map(r => ({ ...r, qty: Number(r.qty) })));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

async function lowStock(req, res) {
  try {
    const [rows] = await pool.execute(
      `SELECT p.*, COALESCE(SUM(s.qty), 0) AS total_qty FROM products p
       LEFT JOIN stock s ON p.id = s.product_id GROUP BY p.id
       HAVING total_qty < p.reorder_point AND p.reorder_point > 0
       ORDER BY total_qty ASC`
    );
    res.json(rows.map(r => ({ ...r, total_qty: Number(r.total_qty) })));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

module.exports = { list, lowStock };
