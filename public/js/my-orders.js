
const ordersMessage = document.getElementById('ordersMessage');
const ordersList = document.getElementById('ordersList');

const token = localStorage.getItem('shopeaseToken');

// Protect the page
if (!token) {
    window.location.href = '/login.html';
}

// Prevent HTML injection when displaying database values
function escapeHTML(value) {
    return String(value ?? '').replace(/[&<>"']/g, character => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#039;'
    })[character]);
}

// Format order date
function formatDate(date) {
    return new Date(date).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric'
    });
}

// Load customer orders
async function loadMyOrders() {
    try {
        const response = await fetch('/api/orders/my-orders', {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });

        const data = await response.json();

        if (response.status === 401) {
            localStorage.removeItem('shopeaseToken');
            localStorage.removeItem('shopeaseUser');
            window.location.href = '/login.html';
            return;
        }

        if (!response.ok || !data.success) {
            throw new Error(data.message || 'Could not load orders.');
        }

        if (data.orders.length === 0) {
            ordersMessage.textContent = 'You have not placed any orders yet.';
            return;
        }

        ordersMessage.style.display = 'none';
        displayOrders(data.orders);

    } catch (error) {
        console.error('Order history error:', error);
        ordersMessage.textContent = error.message;
    }
}

// Display all orders
function displayOrders(orders) {
    ordersList.innerHTML = orders.map(order => {
        const status = escapeHTML(order.status);

        const itemsHTML = order.items.map(item => `
            <div class="order-item">
                <div>
                    <div class="order-item-name">
                        ${escapeHTML(item.name)}
                    </div>

                    <div class="order-item-details">
                        Quantity: ${Number(item.quantity)}
                    </div>
                </div>

                <div class="order-item-price">
                    $${(
                        Number(item.price) * Number(item.quantity)
                    ).toFixed(2)}
                </div>
            </div>
        `).join('');

        return `
            <div class="order-card">

                <div class="order-top">
                    <div>
                        <div class="order-number">
                            Order #${Number(order.id)}
                        </div>

                        <div class="order-date">
                            ${escapeHTML(formatDate(order.created_at))}
                        </div>
                    </div>

                    <span class="order-status ${status}">
                        ${status}
                    </span>
                </div>

                <div class="order-items">
                    ${itemsHTML}
                </div>

                <div class="order-bottom">
                    <div class="shipping-address">
                        <strong>Shipping Address:</strong><br>
                        ${escapeHTML(order.shipping_address)}
                    </div>

                    <div class="order-total">
                        Total: $${Number(order.total_amount).toFixed(2)}
                    </div>
                </div>

            </div>
        `;
    }).join('');
}

// Start loading orders
if (token) {
    loadMyOrders();
}
