
const express = require('express');
const router = express.Router();

const orderController = require('../controllers/orderController');
const authMiddleware = require('../middleware/authMiddleware');



router.get(
    '/my-orders',
    authMiddleware.protect,
    orderController.getMyOrders
);

router.post(
    '/',
    authMiddleware.protect,
    orderController.createOrder
);

module.exports = router;
