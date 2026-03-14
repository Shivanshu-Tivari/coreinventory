const express = require('express');
const { get } = require('../controllers/dashboardController');
const router = express.Router();
router.get('/', get);
module.exports = router;
