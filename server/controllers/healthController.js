function getHealth(req, res) {
  try {
    res.json({ status: 'ok' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

module.exports = { getHealth };
