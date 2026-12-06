
const pool = require('../config/db');

// GET THE LOGGED-IN CUSTOMER'S CART
exports.getCart = async (req, res) => {
    try {
        const [items] = await pool.query(
            `SELECT
                cart_items.product_id,
                cart_items.quantity,
                products.name,
                products.description,
                products.price,
                products.image,
                products.stock,
                (cart_items.quantity * products.price) AS subtotal
             FROM cart_items
             INNER JOIN products
                ON cart_items.product_id = products.id
             WHERE cart_items.user_id = ?
             ORDER BY cart_items.created_at DESC`,
            [req.user.id]
        );

        const total = items.reduce(
            (sum, item) => sum + Number(item.subtotal),
            0
        );

        res.json({
            success: true,
            count: items.length,
            items,
            total: Number(total.toFixed(2))
        });

    } catch (error) {
        console.error('Get cart error:', error.message);
        res.status(500).json({
            success: false,
            message: 'Could not load your cart.'
        });
    }
};


// ADD A PRODUCT TO THE CART
exports.addToCart = async (req, res) => {
    try {
        const productId = Number(req.body.product_id);
        const quantity = Number(req.body.quantity || 1);

        if (
            !Number.isInteger(productId) || productId < 1 ||
            !Number.isInteger(quantity) || quantity < 1
        ) {
            return res.status(400).json({
                success: false,
                message: 'Invalid product or quantity.'
            });
        }

        const [products] = await pool.query(
            'SELECT id, stock FROM products WHERE id = ?',
            [productId]
        );

        if (products.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Product not found.'
            });
        }

        const [existingItems] = await pool.query(
            'SELECT quantity FROM cart_items WHERE user_id = ? AND product_id = ?',
            [req.user.id, productId]
        );

        const currentQuantity = existingItems.length
            ? Number(existingItems[0].quantity)
            : 0;

        if (currentQuantity + quantity > Number(products[0].stock)) {
            return res.status(400).json({
                success: false,
                message: 'Not enough stock available.'
            });
        }

        await pool.query(
            `INSERT INTO cart_items (user_id, product_id, quantity)
             VALUES (?, ?, ?)
             ON DUPLICATE KEY UPDATE quantity = quantity + VALUES(quantity)`,
            [req.user.id, productId, quantity]
        );

        res.status(200).json({
            success: true,
            message: 'Product added to your cart.'
        });

    } catch (error) {
        console.error('Add to cart error:', error.message);
        res.status(500).json({
            success: false,
            message: 'Could not add the product to your cart.'
        });
    }
};


// UPDATE A CART ITEM QUANTITY
exports.updateCartItem = async (req, res) => {
    try {
        const productId = Number(req.params.productId);
        const quantity = Number(req.body.quantity);

        if (
            !Number.isInteger(productId) || productId < 1 ||
            !Number.isInteger(quantity) || quantity < 1
        ) {
            return res.status(400).json({
                success: false,
                message: 'Invalid product or quantity.'
            });
        }

        const [products] = await pool.query(
            'SELECT stock FROM products WHERE id = ?',
            [productId]
        );

        if (
            products.length === 0 ||
            quantity > Number(products[0].stock)
        ) {
            return res.status(400).json({
                success: false,
                message: 'Requested quantity is not available.'
            });
        }

        const [result] = await pool.query(
            'UPDATE cart_items SET quantity = ? WHERE user_id = ? AND product_id = ?',
            [quantity, req.user.id, productId]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                success: false,
                message: 'Cart item not found.'
            });
        }

        res.json({
            success: true,
            message: 'Cart quantity updated.'
        });

    } catch (error) {
        console.error('Update cart error:', error.message);
        res.status(500).json({
            success: false,
            message: 'Could not update your cart.'
        });
    }
};


// REMOVE A PRODUCT FROM THE CART
exports.removeCartItem = async (req, res) => {
    try {
        const productId = Number(req.params.productId);

        if (!Number.isInteger(productId) || productId < 1) {
            return res.status(400).json({
                success: false,
                message: 'Invalid product ID.'
            });
        }

        const [result] = await pool.query(
            'DELETE FROM cart_items WHERE user_id = ? AND product_id = ?',
            [req.user.id, productId]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                success: false,
                message: 'Cart item not found.'
            });
        }

        res.json({
            success: true,
            message: 'Product removed from your cart.'
        });

    } catch (error) {
        console.error('Remove cart item error:', error.message);
        res.status(500).json({
            success: false,
            message: 'Could not remove the product.'
        });
    }
};


// EMPTY THE CUSTOMER'S CART
exports.clearCart = async (req, res) => {
    try {
        await pool.query(
            'DELETE FROM cart_items WHERE user_id = ?',
            [req.user.id]
        );

        res.json({
            success: true,
            message: 'Your cart has been emptied.'
        });

    } catch (error) {
        console.error('Clear cart error:', error.message);
        res.status(500).json({
            success: false,
            message: 'Could not empty your cart.'
        });
    }
};
