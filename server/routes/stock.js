const express = require('express');
const { list, lowStock } = require('../controllers/stockController');
const router = express.Router();
router.get('/', list);
router.get('/low', lowStock);
module.exports = router;
