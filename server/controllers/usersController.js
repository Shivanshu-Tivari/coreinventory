const { pool } = require('../db/connection');

async function createUser(req, res) {
  try {
    const { name, email, firebase_uid } = req.body;
    if (!email || !firebase_uid) {
      return res.status(400).json({ error: 'email and firebase_uid are required' });
    }
    const [result] = await pool.execute(
      'INSERT INTO users (firebase_uid, name, email) VALUES (?, ?, ?) ON DUPLICATE KEY UPDATE name = VALUES(name), email = VALUES(email)',
      [firebase_uid, name || null, email]
    );
    const [rows] = await pool.execute('SELECT * FROM users WHERE firebase_uid = ?', [firebase_uid]);
    res.status(201).json(rows[0] || { id: result.insertId, firebase_uid, name, email });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

async function getMe(req, res) {
  try {
    const [rows] = await pool.execute('SELECT id, firebase_uid, name, email, created_at FROM users WHERE firebase_uid = ?', [req.user.uid]);
    if (!rows.length) return res.status(404).json({ error: 'User not found' });
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

module.exports = { createUser, getMe };
