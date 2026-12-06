
// ======================================
// SHOPEASE - PRODUCT DETAILS
// ======================================

const productDetails = document.getElementById('productDetails');

const productEmojis = {
    'Wireless Headphones': '🎧',
    'Smart Watch': '⌚',
    'Classic Backpack': '🎒',
    'Running Shoes': '👟',
    'Water Bottle': '🧴',
    'Desk Lamp': '💡'
};

let currentProduct = null;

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
// LOAD PRODUCT DETAILS
// ======================================

async function loadProductDetails() {
    const params = new URLSearchParams(window.location.search);
    const productId = Number(params.get('id'));

    if (!Number.isInteger(productId) || productId <= 0) {
        productDetails.innerHTML =
            '<p class="details-message">Invalid product ID.</p>';
        return;
    }

    try {
        const response = await fetch(`/api/products/${productId}`);
        const data = await response.json();

        if (!response.ok || !data.success || !data.product) {
            throw new Error(data.message || 'Product not found.');
        }

        currentProduct = data.product;

        displayProductDetails(currentProduct);

    } catch (error) {
        console.error('Product details error:', error);

        productDetails.innerHTML = `
            <p class="details-message">
                ${escapeHTML(error.message)}
            </p>
            <a href="/">Return to Store</a>
        `;
    }
}

// ======================================
// DISPLAY PRODUCT
// ======================================

function displayProductDetails(product) {
    const emoji = productEmojis[product.name] || '🛍️';

    const stock = Number(product.stock);

    productDetails.innerHTML = `
        <div class="product-details-card">

            <div class="details-image">
                ${emoji}
            </div>

            <div class="details-info">

                <span class="details-category">
                    ${escapeHTML(product.category || 'General')}
                </span>

                <h1>${escapeHTML(product.name)}</h1>

                <p class="details-description">
                    ${escapeHTML(product.description)}
                </p>

                <p class="details-price">
                    $${Number(product.price).toFixed(2)}
                </p>

                <p class="details-stock">
                    ${stock > 0
                        ? `Available stock: ${stock}`
                        : 'Out of stock'}
                </p>

                <div class="details-quantity">
                    <label for="productQuantity">Quantity:</label>

                    <input
                        type="number"
                        id="productQuantity"
                        value="1"
                        min="1"
                        max="${stock}"
                        ${stock < 1 ? 'disabled' : ''}
                    >
                </div>

                <button
                    id="detailsAddCartButton"
                    class="details-add-cart"
                    ${stock < 1 ? 'disabled' : ''}
                >
                    ${stock < 1 ? 'Out of Stock' : 'Add to Cart'}
                </button>

                <p id="detailsMessage"></p>

            </div>
        </div>
    `;

    document.getElementById('detailsAddCartButton')
        .addEventListener('click', addProductToCart);
}

// ======================================
// ADD PRODUCT TO CART
// ======================================

async function addProductToCart() {
    const quantityInput = document.getElementById('productQuantity');
    const message = document.getElementById('detailsMessage');

    const quantity = Number(quantityInput.value);

    if (!Number.isInteger(quantity) ||
        quantity < 1 ||
        quantity > Number(currentProduct.stock)) {

        message.textContent = 'Please enter a valid available quantity.';
        return;
    }

    const token = localStorage.getItem('shopeaseToken');

    if (!token) {
        alert('Please log in before adding products to your saved cart.');
        window.location.href = '/login.html';
        return;
    }

    try {
        const response = await fetch('/api/cart', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({
                product_id: currentProduct.id,
                quantity: quantity
            })
        });

        const data = await response.json();

        if (!response.ok || !data.success) {
            throw new Error(data.message || 'Could not add product to cart.');
        }

        message.textContent = 'Product added to your cart successfully!';

        message.style.color = 'green';

    } catch (error) {
        message.textContent = error.message;
        message.style.color = 'red';
    }
}

// ======================================
// START APPLICATION
// ======================================

loadProductDetails();
