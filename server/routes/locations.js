const express = require('express');
const { deleteLocation } = require('../controllers/warehousesController');
const router = express.Router();
router.delete('/:id', deleteLocation);
module.exports = router;
