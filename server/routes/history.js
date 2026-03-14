const express = require('express');
const { list, exportCsv } = require('../controllers/historyController');
const router = express.Router();
router.get('/', list);
router.get('/export', exportCsv);
module.exports = router;
