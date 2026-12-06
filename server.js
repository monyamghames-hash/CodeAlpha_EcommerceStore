
require('dotenv').config();

const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');

const pool = require('./config/db');

const productRoutes = require('./routes/productRoutes');
const authRoutes = require('./routes/authRoutes');
const cartRoutes = require('./routes/cartRoutes');
const orderRoutes = require('./routes/orderRoutes');
const adminRoutes = require('./routes/adminRoutes');

const app = express();

// ======================================
// SECURITY MIDDLEWARE
// ======================================

app.use(helmet({
    contentSecurityPolicy: false
}));

app.use(cors());

app.use(express.json({ limit: '10kb' }));

app.use(express.urlencoded({
    extended: true,
    limit: '10kb'
}));

// ======================================
// RATE LIMITING
// ======================================

const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 20,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    message: {
        success: false,
        message: 'Too many requests. Please try again later.'
    }
});

app.use('/api/auth', authLimiter);

// ======================================
// STATIC FRONTEND
// ======================================

app.use(express.static('public'));

// ======================================
// API ROUTES
// ======================================

app.use('/api/products', productRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/cart', cartRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/admin', adminRoutes);

// ======================================
// MAIN ROUTE
// ======================================

app.get('/', (req, res) => {
    res.status(200).json({
        success: true,
        message: 'Welcome to ShopEase E-commerce API!'
    });
});

// ======================================
// SERVER HEALTH CHECK
// ======================================

app.get('/api/health', (req, res) => {
    res.status(200).json({
        success: true,
        message: 'ShopEase server is running!',
        status: 'Online'
    });
});

// ======================================
// DATABASE CONNECTION CHECK
// ======================================

app.get('/api/db-check', async (req, res) => {
    try {
        await pool.query('SELECT 1');

        res.status(200).json({
            success: true,
            message: 'MySQL database connection successful!'
        });

    } catch (error) {
        console.error('Database error:', error.message);

        res.status(500).json({
            success: false,
            message: 'Database connection failed.'
        });
    }
});

// ======================================
// UNKNOWN ROUTE
// ======================================

app.use((req, res) => {
    res.status(404).json({
        success: false,
        message: 'API route not found.'
    });
});

// ======================================
// START SERVER
// ======================================

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
    console.log(`ShopEase server running at http://localhost:${PORT}`);
});
