const express = require('express');
const { list, create, update, addLocation } = require('../controllers/warehousesController');
const router = express.Router();
router.get('/', list);
router.post('/', create);
router.put('/:id', update);
router.post('/:id/locations', addLocation);
module.exports = router;
