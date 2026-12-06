
const pool = require('../config/db');

// ==========================================
// GET ALL CUSTOMER ORDERS
// ==========================================

exports.getAllOrders = async (req, res) => {
    try {
        const [rows] = await pool.query(`
            SELECT
                o.id AS order_id,
                o.user_id,
                u.full_name,
                u.email,
                o.total_amount,
                o.status,
                o.shipping_address,
                o.created_at,
                oi.product_id,
                p.name AS product_name,
                oi.quantity,
                oi.price
            FROM orders o
            INNER JOIN users u ON o.user_id = u.id
            LEFT JOIN order_items oi ON o.id = oi.order_id
            LEFT JOIN products p ON oi.product_id = p.id
            ORDER BY o.created_at DESC
        `);

        const ordersMap = {};

        rows.forEach(row => {
            if (!ordersMap[row.order_id]) {
                ordersMap[row.order_id] = {
                    id: row.order_id,
                    user_id: row.user_id,
                    customer_name: row.full_name,
                    customer_email: row.email,
                    total_amount: row.total_amount,
                    status: row.status,
                    shipping_address: row.shipping_address,
                    created_at: row.created_at,
                    items: []
                };
            }

            if (row.product_id) {
                ordersMap[row.order_id].items.push({
                    product_id: row.product_id,
                    name: row.product_name,
                    quantity: row.quantity,
                    price: row.price
                });
            }
        });

        const orders = Object.values(ordersMap);

        res.status(200).json({
            success: true,
            count: orders.length,
            orders
        });

    } catch (error) {
        console.error('Admin orders error:', error);

        res.status(500).json({
            success: false,
            message: 'Could not retrieve customer orders.'
        });
    }
};

// ==========================================
// UPDATE ORDER STATUS
// ==========================================

exports.updateOrderStatus = async (req, res) => {
    try {
        const orderId = Number(req.params.id);
        const { status } = req.body;

        const allowedStatuses = [
            'pending',
            'processing',
            'shipped',
            'delivered',
            'cancelled'
        ];

        if (!Number.isInteger(orderId) || orderId <= 0) {
            return res.status(400).json({
                success: false,
                message: 'Invalid order ID.'
            });
        }

        if (!allowedStatuses.includes(status)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid order status.'
            });
        }

        const [result] = await pool.query(
            'UPDATE orders SET status = ? WHERE id = ?',
            [status, orderId]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                success: false,
                message: 'Order not found.'
            });
        }

        res.status(200).json({
            success: true,
            message: 'Order status updated successfully.',
            orderId,
            status
        });

    } catch (error) {
        console.error('Update order status error:', error);

        res.status(500).json({
            success: false,
            message: 'Could not update order status.'
        });
    }
};
