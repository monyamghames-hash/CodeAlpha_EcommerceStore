
const checkoutForm = document.getElementById('checkoutForm');
const shippingAddress = document.getElementById('shippingAddress');
const placeOrderButton = document.getElementById('placeOrderButton');
const checkoutMessage = document.getElementById('checkoutMessage');
const checkoutItems = document.getElementById('checkoutItems');
const checkoutTotal = document.getElementById('checkoutTotal');

let currentCart = [];

// ======================================
// CHECK CUSTOMER LOGIN
// ======================================

const token = localStorage.getItem('shopeaseToken');

if (!token) {
    alert('Please log in before checking out.');
    window.location.href = '/login.html';
}

// ======================================
// LOAD CART FROM MYSQL
// ======================================

async function loadCheckoutCart() {
    try {
        const response = await fetch('/api/cart', {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });

        const data = await response.json();

        if (!response.ok || !data.success) {
            throw new Error(data.message || 'Could not load cart.');
        }

        currentCart = data.items;

        displayCheckoutItems();

        if (currentCart.length === 0) {
            checkoutMessage.textContent = 'Your cart is empty.';
            checkoutMessage.style.color = '#d93636';
            placeOrderButton.disabled = true;
        }

    } catch (error) {
        checkoutMessage.textContent = error.message;
        checkoutMessage.style.color = '#d93636';
        console.error('Checkout cart error:', error);
    }
}

// ======================================
// DISPLAY ORDER SUMMARY
// ======================================

function displayCheckoutItems() {
    if (currentCart.length === 0) {
        checkoutItems.innerHTML =
            '<p>Your shopping cart is empty.</p>';

        checkoutTotal.textContent = '$0.00';
        return;
    }

    checkoutItems.innerHTML = currentCart.map(item => `
        <div class="checkout-summary-item">
            <div>
                <strong>${escapeHTML(item.name)}</strong>
                <p>Quantity: ${Number(item.quantity)}</p>
            </div>

            <strong>
                $${(Number(item.price) * Number(item.quantity)).toFixed(2)}
            </strong>
        </div>
    `).join('');

    checkoutTotal.textContent =
        `$${Number(
            currentCart.reduce(
                (sum, item) =>
                    sum + Number(item.price) * Number(item.quantity),
                0
            )
        ).toFixed(2)}`;
}

// ======================================
// SAFE HTML TEXT
// ======================================

function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, character => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;'
    })[character]);
}

// ======================================
// PLACE ORDER
// ======================================

checkoutForm.addEventListener('submit', async (event) => {
    event.preventDefault();

    if (currentCart.length === 0) {
        checkoutMessage.textContent = 'Your cart is empty.';
        checkoutMessage.style.color = '#d93636';
        return;
    }

    const address = shippingAddress.value.trim();

    if (address.length < 10 || address.length > 500) {
        checkoutMessage.textContent =
            'Please enter a valid shipping address.';
        checkoutMessage.style.color = '#d93636';
        return;
    }

    placeOrderButton.disabled = true;
    placeOrderButton.textContent = 'Processing Order...';

    checkoutMessage.textContent = '';

    try {
        const response = await fetch('/api/orders', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({
                shipping_address: address
            })
        });

        const data = await response.json();

        if (!response.ok || !data.success) {
            throw new Error(data.message || 'Order could not be placed.');
        }

        checkoutMessage.style.color = 'green';

        checkoutMessage.innerHTML =
            `Order placed successfully! Your order number is <strong>#${Number(data.order.id)}</strong>.`;

        checkoutForm.reset();

        currentCart = [];
        displayCheckoutItems();

        placeOrderButton.textContent = 'Order Placed';

        // Return to homepage after confirmation
        setTimeout(() => {
            window.location.href = '/';
        }, 3500);

    } catch (error) {
        checkoutMessage.textContent = error.message;
        checkoutMessage.style.color = '#d93636';

        placeOrderButton.disabled = false;
        placeOrderButton.textContent = 'Place Order';
    }
});

// ======================================
// START CHECKOUT
// ======================================

loadCheckoutCart();
