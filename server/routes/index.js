const express = require('express');
const { verifyToken } = require('../middleware/verifyToken');
const health = require('./health');
const users = require('./users');
const products = require('./products');
const categories = require('./categories');
const warehouses = require('./warehouses');
const locations = require('./locations');
const stock = require('./stock');
const receipts = require('./receipts');
const deliveries = require('./deliveries');
const transfers = require('./transfers');
const adjustments = require('./adjustments');
const history = require('./history');
const dashboard = require('./dashboard');

const router = express.Router();

router.use('/health', health);

router.use(verifyToken);
router.use('/users', users);
router.use('/products', products);
router.use('/categories', categories);
router.use('/warehouses', warehouses);
router.use('/locations', locations);
router.use('/stock', stock);
router.use('/receipts', receipts);
router.use('/deliveries', deliveries);
router.use('/transfers', transfers);
router.use('/adjustments', adjustments);
router.use('/history', history);
router.use('/dashboard', dashboard);

module.exports = router;
