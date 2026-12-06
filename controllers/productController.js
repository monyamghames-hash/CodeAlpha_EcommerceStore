
const pool = require('../config/db');

// Get all products
exports.getAllProducts = async (req, res) => {
    try {
        const [products] = await pool.query(
            'SELECT * FROM products ORDER BY created_at DESC'
        );

        res.status(200).json({
            success: true,
            count: products.length,
            products
        });
    } catch (error) {
        console.error('Get products error:', error.message);

        res.status(500).json({
            success: false,
            message: 'Unable to retrieve products.'
        });
    }
};

// Get one product by ID
exports.getProductById = async (req, res) => {
    try {
        const productId = Number(req.params.id);

        if (!Number.isInteger(productId) || productId < 1) {
            return res.status(400).json({
                success: false,
                message: 'Invalid product ID.'
            });
        }

        const [products] = await pool.query(
            'SELECT * FROM products WHERE id = ?',
            [productId]
        );

        if (products.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Product not found.'
            });
        }

        res.status(200).json({
            success: true,
            product: products[0]
        });
    } catch (error) {
        console.error('Get product error:', error.message);

        res.status(500).json({
            success: false,
            message: 'Unable to retrieve product.'
        });
    }
};

// Validate product information
function validateProduct(data) {
    const { name, description, price, image, stock, category } = data;

    if (
        typeof name !== 'string' || !name.trim() ||
        typeof description !== 'string' || !description.trim() ||
        typeof image !== 'string' || !image.trim() ||
        typeof category !== 'string' || !category.trim()
    ) {
        return 'All product fields are required.';
    }

    if (name.trim().length > 150 || category.trim().length > 100) {
        return 'Product name or category is too long.';
    }

    if (description.trim().length > 2000 || image.trim().length > 255) {
        return 'Description or image filename is too long.';
    }

    if (!Number.isFinite(Number(price)) || Number(price) <= 0) {
        return 'Price must be greater than zero.';
    }

    if (
        !Number.isInteger(Number(stock)) ||
        Number(stock) < 0
    ) {
        return 'Stock must be a non-negative whole number.';
    }

    return null;
}

// Add a new product
exports.createProduct = async (req, res) => {
    try {
        const validationError = validateProduct(req.body);

        if (validationError) {
            return res.status(400).json({
                success: false,
                message: validationError
            });
        }

        const { name, description, price, image, stock, category } = req.body;

        const [result] = await pool.query(
            `INSERT INTO products
            (name, description, price, image, stock, category)
            VALUES (?, ?, ?, ?, ?, ?)`,
            [
                name.trim(),
                description.trim(),
                Number(price),
                image.trim(),
                Number(stock),
                category.trim()
            ]
        );

        res.status(201).json({
            success: true,
            message: 'Product added successfully.',
            productId: result.insertId
        });

    } catch (error) {
        console.error('Create product error:', error);

        res.status(500).json({
            success: false,
            message: 'Unable to add product.'
        });
    }
};

// Update an existing product
exports.updateProduct = async (req, res) => {
    try {
        const productId = Number(req.params.id);

        if (!Number.isInteger(productId) || productId < 1) {
            return res.status(400).json({
                success: false,
                message: 'Invalid product ID.'
            });
        }

        const validationError = validateProduct(req.body);

        if (validationError) {
            return res.status(400).json({
                success: false,
                message: validationError
            });
        }

        const { name, description, price, image, stock, category } = req.body;

        const [result] = await pool.query(
            `UPDATE products
             SET name = ?, description = ?, price = ?,
                 image = ?, stock = ?, category = ?
             WHERE id = ?`,
            [
                name.trim(),
                description.trim(),
                Number(price),
                image.trim(),
                Number(stock),
                category.trim(),
                productId
            ]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                success: false,
                message: 'Product not found.'
            });
        }

        res.status(200).json({
            success: true,
            message: 'Product updated successfully.'
        });

    } catch (error) {
        console.error('Update product error:', error);

        res.status(500).json({
            success: false,
            message: 'Unable to update product.'
        });
    }
};

// Delete a product
exports.deleteProduct = async (req, res) => {
    try {
        const productId = Number(req.params.id);

        if (!Number.isInteger(productId) || productId < 1) {
            return res.status(400).json({
                success: false,
                message: 'Invalid product ID.'
            });
        }

        const [result] = await pool.query(
            'DELETE FROM products WHERE id = ?',
            [productId]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                success: false,
                message: 'Product not found.'
            });
        }

        res.status(200).json({
            success: true,
            message: 'Product deleted successfully.'
        });

    } catch (error) {
        console.error('Delete product error:', error);

        res.status(500).json({
            success: false,
            message: 'Unable to delete product. It may already be part of an order.'
        });
    }
};
