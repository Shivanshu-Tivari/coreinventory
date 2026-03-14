const express = require('express');
const { createUser, getMe } = require('../controllers/usersController');
const router = express.Router();
router.post('/', createUser);
router.get('/me', getMe);
module.exports = router;
