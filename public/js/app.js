
// ======================================
// SHOEASE - MAIN FRONTEND APPLICATION
// ======================================

const productGrid = document.getElementById('productGrid');
const productCount = document.getElementById('productCount');
const searchInput = document.getElementById('searchInput');
const searchButton = document.getElementById('searchButton');
const cartCount = document.getElementById('cartCount');
const cartItems = document.getElementById('cartItems');
const cartItemCount = document.getElementById('cartItemCount');
const cartTotal = document.getElementById('cartTotal');
const checkoutButton = document.getElementById('checkoutButton');

let allProducts = [];
let cart = [];

const productEmojis = {
    'Wireless Headphones': '🎧',
    'Smart Watch': '⌚',
    'Classic Backpack': '🎒',
    'Running Shoes': '👟',
    'Water Bottle': '🧴',
    'Desk Lamp': '💡'
};

// ======================================
// AUTHENTICATION HELPERS
// ======================================

function getToken() {
    return localStorage.getItem('shopeaseToken');
}

function isLoggedIn() {
    return Boolean(getToken());
}

async function cartRequest(url, method = 'GET', body = null) {
    const token = getToken();

    const options = {
        method,
        headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
        }
    };

    if (body !== null) {
        options.body = JSON.stringify(body);
    }

    const response = await fetch(url, options);
    const data = await response.json();

    if (!response.ok || !data.success) {
        throw new Error(data.message || 'Cart request failed.');
    }

    return data;
}

// ======================================
// LOAD PRODUCTS
// ======================================

async function loadProducts() {
    try {
        const response = await fetch('/api/products');
        const data = await response.json();

        if (!response.ok || !data.success) {
            throw new Error('Unable to load products.');
        }

        allProducts = data.products;
        displayProducts(allProducts);

    } catch (error) {
        productGrid.innerHTML =
            '<p class="loading-message">Could not load products.</p>';

        productCount.textContent = 'Products unavailable';
        console.error(error);
    }
}

// ======================================
// DISPLAY PRODUCTS
// ======================================

function displayProducts(products) {
    productCount.textContent = `${products.length} products available`;

    if (products.length === 0) {
        productGrid.innerHTML =
            '<p class="loading-message">No products found.</p>';
        return;
    }

    productGrid.innerHTML = products.map(product => `
        <article class="product-card">

            <div class="product-image">
                ${productEmojis[product.name] || '🛍️'}
            </div>

            <div class="product-info">

                <span class="product-category">
                    ${escapeHTML(product.category || 'General')}
                </span>

                <h3>
                    <a href="/product-details.html?id=${Number(product.id)}">
                        ${escapeHTML(product.name)}
                    </a>
                </h3>

                <p>${escapeHTML(product.description || '')}</p>

                <div class="product-bottom">

                    <span class="product-price">
                        $${Number(product.price).toFixed(2)}
                    </span>

                    <button
                        class="add-cart-btn"
                        data-product-id="${Number(product.id)}"
                        ${product.stock < 1 ? 'disabled' : ''}
                    >
                        ${product.stock < 1 ? 'Out of stock' : 'Add to Cart'}
                    </button>

                </div>
            </div>
        </article>
    `).join('');
}

// ======================================
// HTML SAFETY
// ======================================

function escapeHTML(value) {
    return String(value ?? '').replace(/[&<>"']/g, character => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;'
    })[character]);
}

// ======================================
// LOAD CART FROM MYSQL
// ======================================

async function loadDatabaseCart() {
    try {
        const data = await cartRequest('/api/cart');

        cart = data.items.map(item => ({
            id: Number(item.product_id),
            name: item.name,
            price: Number(item.price),
            quantity: Number(item.quantity)
        }));

        updateCart();

    } catch (error) {
        console.error('Cart loading error:', error.message);

        if (error.message.toLowerCase().includes('token')) {
            alert('Your login session may have expired. Please log in again.');
        }
    }
}

// ======================================
// ADD PRODUCT TO CART
// ======================================

async function addToCart(productId) {
    const product = allProducts.find(
        item => Number(item.id) === Number(productId)
    );

    if (!product) return;

    if (isLoggedIn()) {
        try {
            await cartRequest('/api/cart', 'POST', {
                product_id: productId,
                quantity: 1
            });

            await loadDatabaseCart();
            alert('Product added to your saved cart!');

        } catch (error) {
            alert(error.message);
        }

        return;
    }

    // Guest cart
    const existingItem = cart.find(item => item.id === productId);

    if (existingItem) {
        if (existingItem.quantity >= Number(product.stock)) {
            alert('You cannot add more than the available stock.');
            return;
        }

        existingItem.quantity++;

    } else {
        cart.push({
            id: Number(product.id),
            name: product.name,
            price: Number(product.price),
            quantity: 1
        });
    }

    updateCart();
}

// ======================================
// DISPLAY CART
// ======================================

function updateCart() {
    const totalItems = cart.reduce(
        (total, item) => total + item.quantity, 0
    );

    const totalPrice = cart.reduce(
        (total, item) => total + item.price * item.quantity, 0
    );

    cartCount.textContent = totalItems;
    cartItemCount.textContent = `${totalItems} items`;
    cartTotal.textContent = `$${totalPrice.toFixed(2)}`;

    checkoutButton.disabled = cart.length === 0;

    if (cart.length === 0) {
        cartItems.innerHTML =
            '<p class="empty-cart">Your cart is empty.</p>';
        return;
    }

    cartItems.innerHTML = cart.map(item => `
        <div class="cart-item">

            <div class="cart-item-info">
                <h3>${escapeHTML(item.name)}</h3>
                <p>$${item.price.toFixed(2)} each</p>
            </div>

            <div class="cart-item-actions">

                <button class="quantity-btn"
                    data-action="decrease"
                    data-id="${item.id}">−</button>

                <strong>${item.quantity}</strong>

                <button class="quantity-btn"
                    data-action="increase"
                    data-id="${item.id}">+</button>

                <strong>
                    $${(item.price * item.quantity).toFixed(2)}
                </strong>

                <button class="remove-btn"
                    data-action="remove"
                    data-id="${item.id}">Remove</button>

            </div>
        </div>
    `).join('');
}

// ======================================
// CHANGE CART QUANTITY OR REMOVE ITEM
// ======================================

async function changeCartItem(productId, action) {
    const item = cart.find(
        item => Number(item.id) === Number(productId)
    );

    if (!item) return;

    if (isLoggedIn()) {
        try {
            if (action === 'remove' ||
                (action === 'decrease' && item.quantity === 1)) {

                await cartRequest(
                    `/api/cart/${productId}`,
                    'DELETE'
                );

            } else {
                const newQuantity = action === 'increase'
                    ? item.quantity + 1
                    : item.quantity - 1;

                await cartRequest(
                    `/api/cart/${productId}`,
                    'PUT',
                    { quantity: newQuantity }
                );
            }

            await loadDatabaseCart();

        } catch (error) {
            alert(error.message);
        }

        return;
    }

    // Guest cart changes
    if (action === 'increase') {
        const product = allProducts.find(
            p => Number(p.id) === Number(productId)
        );

        if (item.quantity >= Number(product.stock)) {
            alert('Maximum available stock reached.');
            return;
        }

        item.quantity++;
    }

    if (action === 'decrease') {
        item.quantity--;

        if (item.quantity <= 0) {
            cart = cart.filter(item => item.id !== productId);
        }
    }

    if (action === 'remove') {
        cart = cart.filter(item => item.id !== productId);
    }

    updateCart();
}

// ======================================
// PRODUCT BUTTON EVENTS
// ======================================

productGrid.addEventListener('click', event => {
    const button = event.target.closest('.add-cart-btn');

    if (!button) return;

    addToCart(Number(button.dataset.productId));
});

// ======================================
// CART BUTTON EVENTS
// ======================================

cartItems.addEventListener('click', event => {
    const button = event.target.closest('button[data-action]');

    if (!button) return;

    const productId = Number(button.dataset.id);
    const action = button.dataset.action;

    changeCartItem(productId, action);
});

// ======================================
// PRODUCT SEARCH
// ======================================

function searchProducts() {
    const searchTerm = searchInput.value.trim().toLowerCase();

    const filteredProducts = allProducts.filter(product =>
        product.name.toLowerCase().includes(searchTerm) ||
        (product.category || '').toLowerCase().includes(searchTerm) ||
        (product.description || '').toLowerCase().includes(searchTerm)
    );

    displayProducts(filteredProducts);
}

searchButton.addEventListener('click', searchProducts);
searchInput.addEventListener('input', searchProducts);

// ======================================
// CHECKOUT
// ======================================

checkoutButton.addEventListener('click', () => {
    if (!isLoggedIn()) {
        alert('Please log in before checking out.');
        window.location.href = '/login.html';
        return;
    }

    if (cart.length === 0) {
        alert('Your cart is empty.');
        return;
    }

    window.location.href = '/checkout.html';
});

// ======================================
// CUSTOMER ACCOUNT DISPLAY
// ======================================

function updateAccountDisplay() {
    const userData = localStorage.getItem('shopeaseUser');

    const accountInfo = document.getElementById('accountInfo');
    const loginLink = document.getElementById('loginLink');
    const registerLink = document.getElementById('registerLink');
    const logoutButton = document.getElementById('logoutButton');
    const myOrdersLink = document.getElementById('myOrdersLink');

    if (!accountInfo || !loginLink || !registerLink || !logoutButton) {
        return;
    }

    if (userData && isLoggedIn()) {
        try {
            const user = JSON.parse(userData);

            accountInfo.textContent = `Hello, ${user.full_name}`;
            loginLink.style.display = 'none';
            registerLink.style.display = 'none';
            logoutButton.style.display = 'inline-block';

            if (myOrdersLink) {
                myOrdersLink.style.display = 'inline-block';
            }

        } catch (error) {
            localStorage.removeItem('shopeaseUser');
            localStorage.removeItem('shopeaseToken');

            accountInfo.textContent = '';
            loginLink.style.display = 'inline-block';
            registerLink.style.display = 'inline-block';
            logoutButton.style.display = 'none';

            if (myOrdersLink) {
                myOrdersLink.style.display = 'none';
            }
        }

    } else {
        accountInfo.textContent = '';
        loginLink.style.display = 'inline-block';
        registerLink.style.display = 'inline-block';
        logoutButton.style.display = 'none';

        if (myOrdersLink) {
            myOrdersLink.style.display = 'none';
        }
    }

    logoutButton.onclick = () => {
        localStorage.removeItem('shopeaseToken');
        localStorage.removeItem('shopeaseUser');

        window.location.reload();
    };
}

// ======================================
// APPLICATION STARTUP
// ======================================

updateAccountDisplay();

function updateAccountDisplay() {
    const userData = localStorage.getItem('shopeaseUser');

    const accountInfo = document.getElementById('accountInfo');
    const loginLink = document.getElementById('loginLink');
    const registerLink = document.getElementById('registerLink');
    const logoutButton = document.getElementById('logoutButton');
    const myOrdersLink = document.getElementById('myOrdersLink');
    const adminLink = document.getElementById('adminLink');

    if (!accountInfo || !loginLink || !registerLink || !logoutButton) {
        return;
    }

    if (userData && isLoggedIn()) {
        try {
            const user = JSON.parse(userData);

            accountInfo.textContent = `Hello, ${user.full_name}`;

            loginLink.style.display = 'none';
            registerLink.style.display = 'none';
            logoutButton.style.display = 'inline-block';

            if (myOrdersLink) {
                myOrdersLink.style.display = 'inline-block';
            }

            if (adminLink) {
                adminLink.style.display =
                    user.role === 'admin' ? 'inline-block' : 'none';
            }

        } catch (error) {
            localStorage.removeItem('shopeaseUser');
            localStorage.removeItem('shopeaseToken');

            accountInfo.textContent = '';
            loginLink.style.display = 'inline-block';
            registerLink.style.display = 'inline-block';
            logoutButton.style.display = 'none';

            if (myOrdersLink) myOrdersLink.style.display = 'none';
            if (adminLink) adminLink.style.display = 'none';
        }

    } else {
        accountInfo.textContent = '';
        loginLink.style.display = 'inline-block';
        registerLink.style.display = 'inline-block';
        logoutButton.style.display = 'none';

        if (myOrdersLink) myOrdersLink.style.display = 'none';
        if (adminLink) adminLink.style.display = 'none';
    }

    logoutButton.onclick = () => {
        localStorage.removeItem('shopeaseToken');
        localStorage.removeItem('shopeaseUser');
        window.location.reload();
    };
}

updateCart();
loadProducts();

if (isLoggedIn()) {
    loadDatabaseCart();
}
