
// ==========================================
// SHOPEASE ADMIN DASHBOARD
// ==========================================

// Dashboard elements
const adminName = document.getElementById('adminName');
const logoutButton = document.getElementById('logoutButton');

const totalProducts = document.getElementById('totalProducts');
const totalOrders = document.getElementById('totalOrders');
const pendingOrders = document.getElementById('pendingOrders');

// Authentication
const token = localStorage.getItem('shopeaseToken');
const userData = localStorage.getItem('shopeaseUser');

let isAdmin = false;

if (!token || !userData) {
    window.location.href = '/login.html';
} else {
    try {
        const user = JSON.parse(userData);

        if (user.role !== 'admin') {
            alert('Access denied. Administrators only.');
            window.location.href = '/';
        } else {
            isAdmin = true;
            adminName.textContent = `Hello, ${user.full_name}`;
        }

    } catch (error) {
        localStorage.removeItem('shopeaseToken');
        localStorage.removeItem('shopeaseUser');
        window.location.href = '/login.html';
    }
}

// Logout
logoutButton.addEventListener('click', () => {
    localStorage.removeItem('shopeaseToken');
    localStorage.removeItem('shopeaseUser');
    window.location.href = '/login.html';
});


// ==========================================
// DASHBOARD STATISTICS
// ==========================================

async function loadDashboard() {
    try {
        const productsResponse = await fetch('/api/products');
        const productsData = await productsResponse.json();

        if (productsData.success) {
            totalProducts.textContent = productsData.count;
        }

        // Correct admin orders endpoint
        const ordersResponse = await fetch('/api/admin/orders', {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });

        const ordersData = await ordersResponse.json();

        if (!ordersResponse.ok || !ordersData.success) {
            throw new Error(ordersData.message || 'Could not load orders.');
        }

        totalOrders.textContent = ordersData.count;

        const pending = ordersData.orders.filter(
            order => order.status === 'pending'
        ).length;

        pendingOrders.textContent = pending;

    } catch (error) {
        console.error('Dashboard loading error:', error);
    }
}


// ==========================================
// PRODUCT MANAGEMENT ELEMENTS
// ==========================================

const showAddProductButton = document.getElementById('showAddProductButton');
const productFormContainer = document.getElementById('productFormContainer');
const productForm = document.getElementById('productForm');
const cancelProductButton = document.getElementById('cancelProductButton');
const adminProductsList = document.getElementById('adminProductsList');

const productIdInput = document.getElementById('productId');
const productNameInput = document.getElementById('productName');
const productDescriptionInput = document.getElementById('productDescription');
const productPriceInput = document.getElementById('productPrice');
const productImageInput = document.getElementById('productImage');
const productStockInput = document.getElementById('productStock');
const productCategoryInput = document.getElementById('productCategory');


// ==========================================
// SECURITY: ESCAPE HTML
// ==========================================

function escapeHTML(value) {
    return String(value ?? '').replace(/[&<>"']/g, character => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#039;'
    })[character]);
}


// ==========================================
// LOAD PRODUCTS
// ==========================================

async function loadAdminProducts() {
    try {
        const response = await fetch('/api/products');
        const data = await response.json();

        if (!response.ok || !data.success) {
            throw new Error(data.message || 'Could not load products.');
        }

        displayAdminProducts(data.products);

    } catch (error) {
        console.error('Product loading error:', error);
        adminProductsList.textContent = 'Could not load products.';
    }
}


// ==========================================
// DISPLAY PRODUCTS
// ==========================================

function displayAdminProducts(products) {
    if (products.length === 0) {
        adminProductsList.textContent = 'No products available.';
        return;
    }

    adminProductsList.innerHTML = products.map(product => `
        <div class="admin-product-card">

            <div class="admin-product-info">
                <h3>${escapeHTML(product.name)}</h3>

                <p>Price: $${Number(product.price).toFixed(2)}</p>

                <p>Stock: ${Number(product.stock)}</p>

                <p>Category: ${escapeHTML(product.category)}</p>
            </div>

            <div class="admin-product-actions">

                <button
                    class="edit-product-button"
                    data-id="${Number(product.id)}">
                    Edit
                </button>

                <button
                    class="delete-product-button"
                    data-id="${Number(product.id)}">
                    Delete
                </button>

            </div>
        </div>
    `).join('');
}


// ==========================================
// OPEN ADD PRODUCT FORM
// ==========================================

showAddProductButton.addEventListener('click', () => {
    productForm.reset();

    productIdInput.value = '';

    document.getElementById('productFormTitle').textContent = 'Add Product';

    productFormContainer.style.display = 'block';
});


// ==========================================
// CLOSE PRODUCT FORM
// ==========================================

cancelProductButton.addEventListener('click', () => {
    productFormContainer.style.display = 'none';

    productForm.reset();

    productIdInput.value = '';
});


// ==========================================
// EDIT AND DELETE BUTTONS
// ==========================================

adminProductsList.addEventListener('click', async event => {

    const editButton = event.target.closest('.edit-product-button');

    const deleteButton = event.target.closest('.delete-product-button');


    // EDIT PRODUCT
    if (editButton) {
        const productId = editButton.dataset.id;

        try {
            const response = await fetch(`/api/products/${productId}`);

            const data = await response.json();

            if (!response.ok || !data.success) {
                throw new Error(data.message || 'Could not load product.');
            }

            const product = data.product;

            productIdInput.value = product.id;
            productNameInput.value = product.name;
            productDescriptionInput.value = product.description;
            productPriceInput.value = product.price;
            productImageInput.value = product.image;
            productStockInput.value = product.stock;
            productCategoryInput.value = product.category;

            document.getElementById('productFormTitle').textContent = 'Edit Product';

            productFormContainer.style.display = 'block';

        } catch (error) {
            alert(error.message);
        }
    }


 // DELETE PRODUCT
if (deleteButton) {
    const productId = deleteButton.dataset.id;

    const confirmed = confirm(
        'Are you sure you want to delete this product?'
    );

    if (!confirmed) return;

    try {
        const response = await fetch(`/api/products/${productId}`, {
            method: 'DELETE',
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });

        const data = await response.json();

        if (!response.ok || !data.success) {
            throw new Error(data.message || 'Could not delete product.');
        }

        alert('Product deleted successfully!');

        await loadAdminProducts();
        await loadDashboard();

    } catch (error) {
        alert(error.message);
        console.error('Delete product error:', error);
    }
}

});


// ==========================================
// ADD OR UPDATE PRODUCT
// ==========================================

productForm.addEventListener('submit', async event => {

    event.preventDefault();

    if (!isAdmin) {
        alert('Administrator access required.');
        return;
    }

    const productId = productIdInput.value;

    const productData = {
        name: productNameInput.value.trim(),
        description: productDescriptionInput.value.trim(),
        price: Number(productPriceInput.value),
        image: productImageInput.value.trim(),
        stock: Number(productStockInput.value),
        category: productCategoryInput.value.trim()
    };

    // Determine whether adding or editing
    const url = productId
        ? `/api/products/${productId}`
        : '/api/products';

    const method = productId ? 'PUT' : 'POST';

    try {
        const response = await fetch(url, {
            method: method,

            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },

            body: JSON.stringify(productData)
        });

        const data = await response.json();

        if (!response.ok || !data.success) {
            throw new Error(data.message || 'Could not save product.');
        }

        alert(data.message);

        productForm.reset();

        productIdInput.value = '';

        productFormContainer.style.display = 'none';

        await loadAdminProducts();

        await loadDashboard();

    } catch (error) {
        alert(error.message);

        console.error('Save product error:', error);
    }

});


// ==========================================
// INITIALIZE ADMIN DASHBOARD
// ==========================================

if (isAdmin) {
    loadDashboard();
    loadAdminProducts();
}
// ==========================================
// ADMIN ORDERS MANAGEMENT
// ==========================================

const adminOrdersList = document.getElementById('adminOrdersList');

// Load all customer orders
async function loadAdminOrders() {
    try {
        const response = await fetch('/api/admin/orders', {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });

        const data = await response.json();

        if (!response.ok || !data.success) {
            throw new Error(data.message || 'Could not load orders.');
        }

        displayAdminOrders(data.orders);

    } catch (error) {
        console.error('Orders loading error:', error);
        adminOrdersList.textContent = 'Could not load customer orders.';
    }
}

// Display customer orders
function displayAdminOrders(orders) {
    if (!orders.length) {
        adminOrdersList.textContent = 'No customer orders yet.';
        return;
    }

    adminOrdersList.innerHTML = orders.map(order => `
        <div class="admin-order-card">

            <div class="admin-order-header">
                <h3>Order #${Number(order.id)}</h3>
                <strong>$${Number(order.total_amount).toFixed(2)}</strong>
            </div>

            <div class="admin-order-details">
                <p><strong>Customer:</strong> ${escapeHTML(order.customer_name)}</p>
                <p><strong>Email:</strong> ${escapeHTML(order.customer_email)}</p>
                <p><strong>Address:</strong> ${escapeHTML(order.shipping_address)}</p>
                <p><strong>Date:</strong> ${new Date(order.created_at).toLocaleString()}</p>
                <p><strong>Current Status:</strong> ${escapeHTML(order.status)}</p>
            </div>

            <div class="admin-order-items">
                <strong>Ordered Products:</strong>
                <ul>
                    ${order.items.map(item => `
                        <li>
                            ${escapeHTML(item.name)}
                            — Quantity: ${Number(item.quantity)}
                            — $${Number(item.price).toFixed(2)}
                        </li>
                    `).join('')}
                </ul>
            </div>

            <div>
                <label for="orderStatus${Number(order.id)}">
                    Update Status:
                </label>

                <select
                    class="admin-order-status"
                    id="orderStatus${Number(order.id)}">

                    <option value="pending" ${order.status === 'pending' ? 'selected' : ''}>Pending</option>
                    <option value="processing" ${order.status === 'processing' ? 'selected' : ''}>Processing</option>
                    <option value="shipped" ${order.status === 'shipped' ? 'selected' : ''}>Shipped</option>
                    <option value="delivered" ${order.status === 'delivered' ? 'selected' : ''}>Delivered</option>
                    <option value="cancelled" ${order.status === 'cancelled' ? 'selected' : ''}>Cancelled</option>

                </select>

                <button
                    class="update-order-status-button"
                    data-id="${Number(order.id)}">
                    Save Status
                </button>
            </div>

        </div>
    `).join('');
}

// Update order status when button is clicked
adminOrdersList.addEventListener('click', async event => {
    const button = event.target.closest('.update-order-status-button');

    if (!button) return;

    const orderId = button.dataset.id;

    const statusSelect = document.getElementById(`orderStatus${orderId}`);

    const newStatus = statusSelect.value;

    try {
        const response = await fetch(`/api/admin/orders/${orderId}/status`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({
                status: newStatus
            })
        });

        const data = await response.json();

        if (!response.ok || !data.success) {
            throw new Error(data.message || 'Could not update order status.');
        }

        alert('Order status updated successfully!');

        await loadAdminOrders();
        await loadDashboard();

    } catch (error) {
        alert(error.message);
        console.error('Order status error:', error);
    }
});

// Load orders when the admin dashboard opens
if (isAdmin) {
    loadAdminOrders();
}