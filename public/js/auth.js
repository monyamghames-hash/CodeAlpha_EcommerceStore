
// ======================================
// SHOP EASE - CUSTOMER AUTHENTICATION
// ======================================

// CUSTOMER REGISTRATION
const registerForm = document.getElementById('registerForm');

if (registerForm) {
    registerForm.addEventListener('submit', async (event) => {
        event.preventDefault();

        const button = document.getElementById('registerButton');
        const message = document.getElementById('registerMessage');

        const full_name = document.getElementById('full_name').value.trim();
        const email = document.getElementById('email').value.trim();
        const password = document.getElementById('password').value;

        button.disabled = true;
        button.textContent = 'Creating account...';
        message.textContent = '';

        try {
            const response = await fetch('/api/auth/register', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    full_name,
                    email,
                    password
                })
            });

            const data = await response.json();

            message.textContent = data.message;
            message.style.color = response.ok ? 'green' : '#d93636';

            if (response.ok) {
                registerForm.reset();

                setTimeout(() => {
                    window.location.href = 'login.html';
                }, 1200);
            }

        } catch (error) {
            message.textContent = 'Unable to connect to the server. Please try again.';
            message.style.color = '#d93636';

        } finally {
            button.disabled = false;
            button.textContent = 'Create Account';
        }
    });
}


// CUSTOMER LOGIN
const loginForm = document.getElementById('loginForm');

if (loginForm) {
    loginForm.addEventListener('submit', async (event) => {
        event.preventDefault();

        const button = document.getElementById('loginButton');
        const message = document.getElementById('loginMessage');

        const email = document.getElementById('email').value.trim();
        const password = document.getElementById('password').value;

        button.disabled = true;
        button.textContent = 'Logging in...';
        message.textContent = '';

        try {
            const response = await fetch('/api/auth/login', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    email,
                    password
                })
            });

            const data = await response.json();

            message.textContent = data.message;
            message.style.color = response.ok ? 'green' : '#d93636';

            if (response.ok) {
                localStorage.setItem('shopeaseToken', data.token);
                localStorage.setItem('shopeaseUser', JSON.stringify(data.user));

                setTimeout(() => {
                    window.location.href = '/';
                }, 800);
            }

        } catch (error) {
            message.textContent = 'Unable to connect to the server. Please try again.';
            message.style.color = '#d93636';

        } finally {
            button.disabled = false;
            button.textContent = 'Login';
        }
    });
}
