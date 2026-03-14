const { pool } = require('../db/connection');

async function get(req, res) {
  try {
    const [[{ totalProducts }]] = await pool.execute('SELECT COUNT(*) AS totalProducts FROM products');
    const [lowStock] = await pool.execute(
      `SELECT COUNT(*) AS c FROM products p LEFT JOIN (SELECT product_id, SUM(qty) AS total FROM stock GROUP BY product_id) s ON p.id = s.product_id WHERE COALESCE(s.total, 0) < p.reorder_point AND p.reorder_point > 0`
    );
    const [outOfStock] = await pool.execute(
      `SELECT COUNT(DISTINCT p.id) AS c FROM products p LEFT JOIN (SELECT product_id, SUM(qty) AS total FROM stock GROUP BY product_id) s ON p.id = s.product_id WHERE COALESCE(s.total, 0) = 0 AND p.reorder_point > 0`
    );
    const [[{ pendingReceipts }]] = await pool.execute("SELECT COUNT(*) AS pendingReceipts FROM receipts WHERE status IN ('Draft','Waiting','Ready')");
    const [[{ pendingDeliveries }]] = await pool.execute("SELECT COUNT(*) AS pendingDeliveries FROM deliveries WHERE status IN ('Draft','Waiting','Ready')");
    const [[{ scheduledTransfers }]] = await pool.execute("SELECT COUNT(*) AS scheduledTransfers FROM transfers WHERE status IN ('Draft','Waiting','Ready')");

    const [recentActivity] = await pool.execute(
      `SELECT m.*, p.name AS product_name, fl.name AS from_location_name, tl.name AS to_location_name
       FROM move_history m JOIN products p ON m.product_id = p.id
       LEFT JOIN locations fl ON m.from_location_id = fl.id
       LEFT JOIN locations tl ON m.to_location_id = tl.id
       ORDER BY m.created_at DESC LIMIT 10`
    );

    res.json({
      totalProducts: totalProducts || 0,
      lowStockCount: lowStock[0]?.c || 0,
      outOfStockCount: outOfStock[0]?.c || 0,
      pendingReceipts: pendingReceipts || 0,
      pendingDeliveries: pendingDeliveries || 0,
      scheduledTransfers: scheduledTransfers || 0,
      recentActivity: recentActivity.map(r => ({ ...r, qty_change: Number(r.qty_change) })),
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

module.exports = { get };
