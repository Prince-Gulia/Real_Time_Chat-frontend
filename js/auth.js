// Auth pages (Login & Signup)
import * as api from './api.js';
import { setTokens, showToast } from './utils.js';
import { navigate } from './app.js';

export const renderLogin = (container) => {
  container.innerHTML = `
    <div class="auth-page">
      <div class="auth-bg"></div>
      <div class="auth-card">
        <div class="auth-brand">
          <div class="brand-logo">💬</div>
          <div class="brand-name">ChatPulse</div>
          <div class="brand-tagline">Connect instantly, chat in real-time</div>
        </div>
        <form id="login-form">
          <div class="form-group">
            <label class="form-label" for="login-email">Email</label>
            <input class="form-input" id="login-email" type="email" placeholder="you@example.com" required autocomplete="email">
          </div>
          <div class="form-group">
            <label class="form-label" for="login-password">Password</label>
            <input class="form-input" id="login-password" type="password" placeholder="Enter your password" required autocomplete="current-password">
          </div>
          <div class="form-error" id="login-error"></div>
          <button class="btn btn-primary" type="submit" id="login-btn">Sign In</button>
        </form>
        <div class="auth-footer">
          Don't have an account? <a href="#" id="goto-signup">Create one</a>
        </div>
      </div>
    </div>
  `;

  document.getElementById('goto-signup').addEventListener('click', (e) => { e.preventDefault(); navigate('signup'); });

  document.getElementById('login-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = document.getElementById('login-btn');
    const errorEl = document.getElementById('login-error');
    const email = document.getElementById('login-email').value.trim();
    const password = document.getElementById('login-password').value;

    errorEl.textContent = '';
    btn.disabled = true;
    btn.innerHTML = '<div class="spinner"></div>';

    try {
      const data = await api.login(email, password);
      setTokens(data.accessToken, data.refreshToken);
      showToast('Login successful!', 'success');
      navigate('chat');
    } catch (err) {
      errorEl.textContent = err.message;
      btn.disabled = false;
      btn.textContent = 'Sign In';
    }
  });
};

export const renderSignup = (container) => {
  container.innerHTML = `
    <div class="auth-page">
      <div class="auth-bg"></div>
      <div class="auth-card">
        <div class="auth-brand">
          <div class="brand-logo">💬</div>
          <div class="brand-name">ChatPulse</div>
          <div class="brand-tagline">Create your account</div>
        </div>
        <form id="signup-form">
          <div class="form-group">
            <label class="form-label" for="signup-email">Email</label>
            <input class="form-input" id="signup-email" type="email" placeholder="you@example.com" required autocomplete="email">
          </div>
          <div class="form-group">
            <label class="form-label" for="signup-password">Password</label>
            <input class="form-input" id="signup-password" type="password" placeholder="Create a password (min 6 chars)" required minlength="6" autocomplete="new-password">
          </div>
          <div class="form-group">
            <label class="form-label" for="signup-confirm">Confirm Password</label>
            <input class="form-input" id="signup-confirm" type="password" placeholder="Confirm your password" required autocomplete="new-password">
          </div>
          <div class="form-error" id="signup-error"></div>
          <button class="btn btn-primary" type="submit" id="signup-btn">Create Account</button>
        </form>
        <div class="auth-footer">
          Already have an account? <a href="#" id="goto-login">Sign in</a>
        </div>
      </div>
    </div>
  `;

  document.getElementById('goto-login').addEventListener('click', (e) => { e.preventDefault(); navigate('login'); });

  document.getElementById('signup-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = document.getElementById('signup-btn');
    const errorEl = document.getElementById('signup-error');
    const email = document.getElementById('signup-email').value.trim();
    const password = document.getElementById('signup-password').value;
    const confirm = document.getElementById('signup-confirm').value;

    errorEl.textContent = '';

    if (password !== confirm) {
      errorEl.textContent = 'Passwords do not match';
      return;
    }

    btn.disabled = true;
    btn.innerHTML = '<div class="spinner"></div>';

    try {
      await api.signup(email, password);
      showToast('Account created! Please sign in.', 'success');
      navigate('login');
    } catch (err) {
      errorEl.textContent = err.message;
      btn.disabled = false;
      btn.textContent = 'Create Account';
    }
  });
};
