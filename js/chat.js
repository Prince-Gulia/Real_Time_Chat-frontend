// Chat dashboard view
import * as api from './api.js';
import * as socket from './socket.js';
import { getUserFromToken, formatTime, escapeHtml, showToast, clearTokens } from './utils.js';
import { navigate } from './app.js';

let currentRoom = null;

export const renderChat = (container) => {
  const user = getUserFromToken();
  const initial = user?.email?.charAt(0).toUpperCase() || '?';

  container.innerHTML = `
    <div class="chat-layout">
      <aside class="sidebar" id="sidebar">
        <div class="sidebar-header">
          <div class="sidebar-brand">
            <div class="sidebar-brand-icon">💬</div>
            <span class="sidebar-brand-text">ChatPulse</span>
          </div>
        </div>
        <div class="rooms-section">
          <div class="rooms-header">
            <span class="rooms-title">Rooms</span>
            <button class="btn-icon" id="btn-new-room" title="Create Room">+</button>
          </div>
          <div class="rooms-list" id="rooms-list">
            <div style="padding:20px;text-align:center;color:var(--text-muted);font-size:13px;">Loading rooms...</div>
          </div>
        </div>
        <div class="sidebar-user">
          <div class="user-avatar">${initial}</div>
          <div class="user-info">
            <div class="user-email">${escapeHtml(user?.email || 'User')}</div>
            <div class="user-status"><span class="status-dot"></span> Online</div>
          </div>
          <button class="btn-logout" id="btn-logout" title="Logout">⏻</button>
        </div>
      </aside>
      <main class="chat-main">
        <div id="connection-bar"></div>
        <div class="chat-header" id="chat-header" style="display:none;">
          <button class="mobile-menu-btn" id="mobile-menu">☰</button>
          <span class="chat-header-hash">#</span>
          <span class="chat-header-name" id="chat-room-name"></span>
        </div>
        <div class="chat-messages" id="chat-messages">
          <div class="empty-state" id="empty-state">
            <div class="empty-icon">💬</div>
            <div class="empty-title">Welcome to ChatPulse</div>
            <div class="empty-subtitle">Select a room from the sidebar to start chatting with others in real-time</div>
          </div>
        </div>
        <div class="chat-input-area" id="chat-input-area" style="display:none;">
          <div class="chat-input-wrapper">
            <input class="chat-input" id="msg-input" type="text" placeholder="Type a message..." maxlength="2000" autocomplete="off">
            <button class="btn-send" id="btn-send" title="Send">➤</button>
          </div>
        </div>
      </main>
    </div>
  `;

  // Connect socket
  socket.connect();
  loadRooms();
  setupEventListeners(user);
};

async function loadRooms() {
  const list = document.getElementById('rooms-list');
  try {
    const data = await api.getRooms();
    if (data.rooms.length === 0) {
      list.innerHTML = '<div style="padding:20px;text-align:center;color:var(--text-muted);font-size:13px;">No rooms yet. Create one!</div>';
      return;
    }
    list.innerHTML = data.rooms.map(r => `
      <div class="room-item${currentRoom === r.name ? ' active' : ''}" data-room="${escapeHtml(r.name)}">
        <span class="room-item-hash">#</span>
        <span class="room-item-name">${escapeHtml(r.name)}</span>
      </div>
    `).join('');

    list.querySelectorAll('.room-item').forEach(el => {
      el.addEventListener('click', () => joinRoom(el.dataset.room));
    });
  } catch (err) {
    list.innerHTML = '<div style="padding:20px;text-align:center;color:var(--error);font-size:13px;">Failed to load rooms</div>';
  }
}

function joinRoom(roomName) {
  if (currentRoom === roomName) return;
  if (currentRoom) socket.leaveRoom();

  currentRoom = roomName;

  // Update UI
  document.getElementById('chat-header').style.display = 'flex';
  document.getElementById('chat-input-area').style.display = 'block';
  document.getElementById('chat-room-name').textContent = roomName;
  document.getElementById('chat-messages').innerHTML = '<div style="padding:40px;text-align:center;color:var(--text-muted);font-size:13px;">Joining room...</div>';
  document.getElementById('empty-state')?.remove();
  document.getElementById('msg-input').focus();

  // Highlight active room
  document.querySelectorAll('.room-item').forEach(el => {
    el.classList.toggle('active', el.dataset.room === roomName);
  });

  // Close mobile sidebar
  document.getElementById('sidebar').classList.remove('open');

  socket.joinRoom(roomName);
}

function appendMessage(msg, userEmail) {
  const messages = document.getElementById('chat-messages');
  const isOwn = msg.sender_email === userEmail;
  const div = document.createElement('div');
  div.className = `message ${isOwn ? 'message-own' : 'message-other'}`;
  div.innerHTML = `
    <div class="message-sender">${escapeHtml(msg.sender_email)}</div>
    <div class="message-bubble">${escapeHtml(msg.content)}</div>
    <div class="message-time">${formatTime(msg.created_at)}</div>
  `;
  messages.appendChild(div);
  messages.scrollTop = messages.scrollHeight;
}

function appendSystemMessage(text) {
  const messages = document.getElementById('chat-messages');
  const div = document.createElement('div');
  div.className = 'message-system';
  div.textContent = text;
  messages.appendChild(div);
  messages.scrollTop = messages.scrollHeight;
}

function setupEventListeners(user) {
  // Logout
  document.getElementById('btn-logout').addEventListener('click', () => {
    socket.disconnect();
    clearTokens();
    currentRoom = null;
    navigate('login');
  });

  // New room modal
  document.getElementById('btn-new-room').addEventListener('click', showCreateRoomModal);

  // Send message
  document.getElementById('btn-send').addEventListener('click', sendMsg);
  document.getElementById('msg-input').addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMsg(); }
  });

  // Mobile menu
  document.getElementById('mobile-menu').addEventListener('click', () => {
    document.getElementById('sidebar').classList.toggle('open');
  });

  // Socket events
  socket.on('room_history', (data) => {
    const messages = document.getElementById('chat-messages');
    messages.innerHTML = '';
    if (data.messages.length === 0) {
      appendSystemMessage('No messages yet. Say hello! 👋');
    } else {
      data.messages.forEach(m => appendMessage(m, user.email));
    }
  });

  socket.on('receive_message', (msg) => appendMessage(msg, user.email));
  socket.on('user_joined', (data) => appendSystemMessage(data.message));
  socket.on('user_left', (data) => appendSystemMessage(data.message));

  socket.on('error', (data) => showToast(data.message, 'error'));

  socket.on('disconnected', () => {
    const bar = document.getElementById('connection-bar');
    if (bar) { bar.className = 'connection-bar disconnected'; bar.textContent = '⚠ Disconnected — Reconnecting...'; }
  });

  socket.on('connected', () => {
    const bar = document.getElementById('connection-bar');
    if (bar) { bar.className = ''; bar.textContent = ''; }
    // Rejoin room after reconnect
    if (currentRoom) socket.joinRoom(currentRoom);
  });
}

function sendMsg() {
  const input = document.getElementById('msg-input');
  const content = input.value.trim();
  if (!content || !currentRoom) return;
  socket.sendMessage(content);
  input.value = '';
  input.focus();
}

function showCreateRoomModal() {
  const overlay = document.createElement('div');
  overlay.className = 'modal-overlay';
  overlay.id = 'modal-overlay';
  overlay.innerHTML = `
    <div class="modal">
      <div class="modal-title">Create New Room</div>
      <form id="create-room-form">
        <div class="form-group">
          <label class="form-label" for="room-name-input">Room Name</label>
          <input class="form-input" id="room-name-input" type="text" placeholder="e.g. general, random, project-x" required maxlength="50" autocomplete="off">
        </div>
        <div class="form-error" id="room-error"></div>
        <div class="modal-actions">
          <button class="btn btn-ghost" type="button" id="modal-cancel">Cancel</button>
          <button class="btn btn-primary" type="submit" id="modal-create" style="width:auto;">Create</button>
        </div>
      </form>
    </div>
  `;
  document.body.appendChild(overlay);

  document.getElementById('room-name-input').focus();
  document.getElementById('modal-cancel').addEventListener('click', () => overlay.remove());
  overlay.addEventListener('click', (e) => { if (e.target === overlay) overlay.remove(); });

  document.getElementById('create-room-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const name = document.getElementById('room-name-input').value.trim();
    const errorEl = document.getElementById('room-error');
    const btn = document.getElementById('modal-create');

    if (!name) return;
    errorEl.textContent = '';
    btn.disabled = true;
    btn.innerHTML = '<div class="spinner"></div>';

    try {
      await api.createRoom(name);
      overlay.remove();
      showToast('Room created!', 'success');
      await loadRooms();
      joinRoom(name);
    } catch (err) {
      errorEl.textContent = err.message;
      btn.disabled = false;
      btn.textContent = 'Create';
    }
  });
}
