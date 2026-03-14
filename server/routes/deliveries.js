const express = require('express');
const { list, getById, create, update, validate } = require('../controllers/deliveriesController');
const router = express.Router();
router.get('/', list);
router.get('/:id', getById);
router.post('/', create);
router.put('/:id', update);
router.post('/:id/validate', validate);
module.exports = router;
