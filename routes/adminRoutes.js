const express = require('express');
const router = express.Router();

const adminController = require('../controllers/adminController');
const { protect, adminOnly } = require('../middleware/authMiddleware');

// Get all customer orders
router.get(
    '/orders',
    protect,
    adminOnly,
    adminController.getAllOrders
);

// Update an order's status
router.put(
    '/orders/:id/status',
    protect,
    adminOnly,
    adminController.updateOrderStatus
);

module.exports = router;