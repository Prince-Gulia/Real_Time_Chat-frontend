// Main app entry — SPA router
import { isLoggedIn } from './utils.js';
import { renderLogin, renderSignup } from './auth.js';
import { renderChat } from './chat.js';

const app = document.getElementById('app');

export const navigate = (view) => {
  window.location.hash = view;
};

const router = () => {
  const hash = window.location.hash.replace('#', '') || '';

  if (!isLoggedIn()) {
    if (hash === 'signup') {
      renderSignup(app);
    } else {
      renderLogin(app);
    }
  } else {
    renderChat(app);
  }
};

window.addEventListener('hashchange', router);
router();
