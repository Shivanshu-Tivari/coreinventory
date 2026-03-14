const { pool } = require('../db/connection');

async function list(req, res) {
  try {
    const [warehouses] = await pool.execute('SELECT * FROM warehouses ORDER BY name');
    for (const w of warehouses) {
      const [locs] = await pool.execute('SELECT * FROM locations WHERE warehouse_id = ? ORDER BY name', [w.id]);
      w.locations = locs;
    }
    res.json(warehouses);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

async function create(req, res) {
  try {
    const { name, code, address } = req.body;
    if (!name || !code) return res.status(400).json({ error: 'name and code are required' });
    const [result] = await pool.execute(
      'INSERT INTO warehouses (name, code, address) VALUES (?, ?, ?)',
      [name.trim(), code.trim(), address || null]
    );
    const [rows] = await pool.execute('SELECT * FROM warehouses WHERE id = ?', [result.insertId]);
    res.status(201).json(rows[0]);
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') return res.status(400).json({ error: 'Warehouse code already exists' });
    res.status(500).json({ error: err.message });
  }
}

async function update(req, res) {
  try {
    const { id } = req.params;
    const { name, code, address } = req.body;
    await pool.execute('UPDATE warehouses SET name = ?, code = ?, address = ? WHERE id = ?', [name, code, address, id]);
    const [rows] = await pool.execute('SELECT * FROM warehouses WHERE id = ?', [id]);
    if (!rows.length) return res.status(404).json({ error: 'Warehouse not found' });
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

async function addLocation(req, res) {
  try {
    const { id } = req.params;
    const { name } = req.body;
    if (!name) return res.status(400).json({ error: 'name is required' });
    const [result] = await pool.execute('INSERT INTO locations (warehouse_id, name) VALUES (?, ?)', [id, name.trim()]);
    const [rows] = await pool.execute('SELECT * FROM locations WHERE id = ?', [result.insertId]);
    res.status(201).json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

async function deleteLocation(req, res) {
  try {
    const { id } = req.params;
    const [result] = await pool.execute('DELETE FROM locations WHERE id = ?', [id]);
    if (result.affectedRows === 0) return res.status(404).json({ error: 'Location not found' });
    res.status(204).send();
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

module.exports = { list, create, update, addLocation, deleteLocation };
