const { pool } = require('../db/connection');

async function list(req, res) {
  try {
    const [products] = await pool.execute(
      `SELECT p.*, c.name AS category_name FROM products p LEFT JOIN categories c ON p.category_id = c.id ORDER BY p.name`
    );
    const [stockRows] = await pool.execute(
      `SELECT s.*, l.name AS location_name, l.warehouse_id FROM stock s JOIN locations l ON s.location_id = l.id`
    );
    const stockByProduct = {};
    for (const s of stockRows) {
      if (!stockByProduct[s.product_id]) stockByProduct[s.product_id] = [];
      stockByProduct[s.product_id].push({ location_id: s.location_id, location_name: s.location_name, qty: Number(s.qty), warehouse_id: s.warehouse_id });
    }
    for (const p of products) {
      p.stock = stockByProduct[p.id] || [];
      p.onHand = (stockByProduct[p.id] || []).reduce((sum, s) => sum + Number(s.qty), 0);
    }
    res.json(products);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

async function getById(req, res) {
  try {
    const { id } = req.params;
    const [products] = await pool.execute(
      `SELECT p.*, c.name AS category_name FROM products p LEFT JOIN categories c ON p.category_id = c.id WHERE p.id = ?`,
      [id]
    );
    if (!products.length) return res.status(404).json({ error: 'Product not found' });
    const product = products[0];
    const [stockRows] = await pool.execute(
      `SELECT s.*, l.name AS location_name, w.name AS warehouse_name FROM stock s JOIN locations l ON s.location_id = l.id JOIN warehouses w ON l.warehouse_id = w.id WHERE s.product_id = ?`,
      [id]
    );
    product.stock = stockRows.map(s => ({ ...s, qty: Number(s.qty) }));
    const [history] = await pool.execute(
      `SELECT m.*, p.name AS product_name FROM move_history m JOIN products p ON m.product_id = p.id WHERE m.product_id = ? ORDER BY m.created_at DESC LIMIT 50`,
      [id]
    );
    product.moveHistory = history;
    res.json(product);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

async function create(req, res) {
  try {
    const { name, sku, category_id, unit, reorder_point, initialQty, warehouse_id, location_id } = req.body;
    if (!name || !sku) return res.status(400).json({ error: 'name and sku are required' });
    const [result] = await pool.execute(
      'INSERT INTO products (name, sku, category_id, unit, reorder_point) VALUES (?, ?, ?, ?, ?)',
      [name.trim(), sku.trim(), category_id || null, unit || null, reorder_point ?? 0]
    );
    const productId = result.insertId;
    if (initialQty > 0 && location_id) {
      await pool.execute(
        'INSERT INTO stock (product_id, location_id, qty) VALUES (?, ?, ?) ON DUPLICATE KEY UPDATE qty = qty + VALUES(qty)',
        [productId, location_id, initialQty]
      );
    }
    const [rows] = await pool.execute('SELECT * FROM products WHERE id = ?', [productId]);
    res.status(201).json(rows[0]);
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') return res.status(400).json({ error: 'SKU already exists' });
    res.status(500).json({ error: err.message });
  }
}

async function update(req, res) {
  try {
    const { id } = req.params;
    const { name, sku, category_id, unit, reorder_point } = req.body;
    await pool.execute(
      'UPDATE products SET name = ?, sku = ?, category_id = ?, unit = ?, reorder_point = ? WHERE id = ?',
      [name, sku, category_id, unit, reorder_point ?? 0, id]
    );
    const [rows] = await pool.execute('SELECT * FROM products WHERE id = ?', [id]);
    if (!rows.length) return res.status(404).json({ error: 'Product not found' });
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

async function remove(req, res) {
  try {
    const { id } = req.params;
    const [result] = await pool.execute('DELETE FROM products WHERE id = ?', [id]);
    if (result.affectedRows === 0) return res.status(404).json({ error: 'Product not found' });
    res.status(204).send();
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

module.exports = { list, getById, create, update, remove };
