const express = require('express');
const { list, getById, create, apply } = require('../controllers/adjustmentsController');
const router = express.Router();
router.get('/', list);
router.get('/:id', getById);
router.post('/', create);
router.post('/:id/apply', apply);
module.exports = router;
