require('dotenv').config();
const express = require('express');
const cors = require('cors');
const routes = require('./routes');
const { runSeed } = require('./db/seed');

const app = express();
const PORT = process.env.PORT || 5000;
const CLIENT_URL = process.env.CLIENT_URL || 'http://localhost:5173';

app.use(cors({ origin: CLIENT_URL, credentials: true }));
app.use(express.json());

app.use('/api', routes);

app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ error: err.message || 'Internal server error' });
});

async function start() {
  try {
    await runSeed();
  } catch (e) {
    console.warn('Seed skip or error:', e.message);
  }
  app.listen(PORT, () => console.log(`Server listening on port ${PORT}`));
}

start().catch(e => {
  console.error(e);
  process.exit(1);
});
