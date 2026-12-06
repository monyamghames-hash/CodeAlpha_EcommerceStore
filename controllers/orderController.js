
const pool = require('../config/db');

// ======================================
// CREATE CUSTOMER ORDER / CHECKOUT
// ======================================

exports.createOrder = async (req, res) => {
    let connection;

    try {
        const { shipping_address } = req.body;

        if (
            typeof shipping_address !== 'string' ||
            shipping_address.trim().length < 10 ||
            shipping_address.trim().length > 500
        ) {
            return res.status(400).json({
                success: false,
                message: 'Please enter a valid shipping address (10–500 characters).'
            });
        }

        connection = await pool.getConnection();
        await connection.beginTransaction();

        const [cartItems] = await connection.query(
            `SELECT
                ci.product_id,
                ci.quantity,
                p.name,
                p.price,
                p.stock
             FROM cart_items ci
             INNER JOIN products p ON ci.product_id = p.id
             WHERE ci.user_id = ?
             FOR UPDATE`,
            [req.user.id]
        );

        if (cartItems.length === 0) {
            await connection.rollback();

            return res.status(400).json({
                success: false,
                message: 'Your cart is empty.'
            });
        }

        let totalAmount = 0;

        for (const item of cartItems) {
            if (
                Number(item.quantity) < 1 ||
                Number(item.quantity) > Number(item.stock)
            ) {
                await connection.rollback();

                return res.status(400).json({
                    success: false,
                    message: `Insufficient stock for ${item.name}.`
                });
            }

            totalAmount += Number(item.price) * Number(item.quantity);
        }

        totalAmount = Number(totalAmount.toFixed(2));

        const [orderResult] = await connection.query(
            `INSERT INTO orders
                (user_id, total_amount, status, shipping_address)
             VALUES (?, ?, 'pending', ?)`,
            [
                req.user.id,
                totalAmount,
                shipping_address.trim()
            ]
        );

        const orderId = orderResult.insertId;

        for (const item of cartItems) {
            await connection.query(
                `INSERT INTO order_items
                    (order_id, product_id, quantity, price)
                 VALUES (?, ?, ?, ?)`,
                [
                    orderId,
                    item.product_id,
                    item.quantity,
                    item.price
                ]
            );

            const [stockResult] = await connection.query(
                `UPDATE products
                 SET stock = stock - ?
                 WHERE id = ? AND stock >= ?`,
                [
                    item.quantity,
                    item.product_id,
                    item.quantity
                ]
            );

            if (stockResult.affectedRows !== 1) {
                throw new Error(
                    `Stock changed while processing ${item.name}. Please try again.`
                );
            }
        }

        await connection.query(
            'DELETE FROM cart_items WHERE user_id = ?',
            [req.user.id]
        );

        await connection.commit();

        res.status(201).json({
            success: true,
            message: 'Your order has been placed successfully!',
            order: {
                id: orderId,
                total_amount: totalAmount,
                status: 'pending',
                shipping_address: shipping_address.trim()
            }
        });

    } catch (error) {
        if (connection) {
            await connection.rollback();
        }

        console.error('Create order error:', error.message);

        res.status(500).json({
            success: false,
            message: 'Could not place your order. Please try again.'
        });

    } finally {
        if (connection) {
            connection.release();
        }
    }
}; // IMPORTANT: createOrder ends here!


// ======================================
// GET LOGGED-IN CUSTOMER'S ORDER HISTORY
// ======================================

exports.getMyOrders = async (req, res) => {
    try {
        const [rows] = await pool.query(
            `SELECT
                o.id AS order_id,
                o.total_amount,
                o.status,
                o.shipping_address,
                o.created_at,
                oi.quantity,
                oi.price,
                p.name AS product_name,
                p.image AS product_image
             FROM orders o
             LEFT JOIN order_items oi ON o.id = oi.order_id
             LEFT JOIN products p ON oi.product_id = p.id
             WHERE o.user_id = ?
             ORDER BY o.created_at DESC, o.id DESC`,
            [req.user.id]
        );

        const ordersMap = {};

        for (const row of rows) {
            if (!ordersMap[row.order_id]) {
                ordersMap[row.order_id] = {
                    id: row.order_id,
                    total_amount: row.total_amount,
                    status: row.status,
                    shipping_address: row.shipping_address,
                    created_at: row.created_at,
                    items: []
                };
            }

            if (row.product_name) {
                ordersMap[row.order_id].items.push({
                    name: row.product_name,
                    image: row.product_image,
                    quantity: row.quantity,
                    price: row.price
                });
            }
        }

        res.status(200).json({
            success: true,
            count: Object.keys(ordersMap).length,
            orders: Object.values(ordersMap)
        });

    } catch (error) {
        console.error('Get my orders error:', error.message);

        res.status(500).json({
            success: false,
            message: 'Could not retrieve your orders.'
        });
    }
};
