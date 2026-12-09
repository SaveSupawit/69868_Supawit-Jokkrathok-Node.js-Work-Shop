const express = require('express');
const authRoutes = require('./auth.routes');
const productRoutes = require('./products.routes');
const orderRoutes = require('./orders.routes');

const router = express.Router();

router.use(authRoutes);
router.use(productRoutes);
router.use(orderRoutes);

module.exports = router;
