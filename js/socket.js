// Socket.IO client manager
import { io } from 'socket.io-client';
import { getToken } from './utils.js';

let socket = null;
const listeners = {};

export const connect = () => {
  if (socket?.connected) return;
  const token = getToken();
  if (!token) return;

  const BACKEND_URL = 'https://real-time-chat-kzei.onrender.com';
  socket = io(BACKEND_URL, { auth: { token: `Bearer ${token}` }, reconnection: true, reconnectionDelay: 1000, reconnectionAttempts: 10 });

  socket.on('connect', () => { console.log('Socket connected:', socket.id); emit('connected'); });
  socket.on('disconnect', (reason) => { console.log('Socket disconnected:', reason); emit('disconnected', reason); });
  socket.on('connect_error', (err) => { console.error('Socket error:', err.message); emit('connection_error', err.message); });

  ['room_history', 'receive_message', 'user_joined', 'user_left', 'error', 'left_room'].forEach(event => {
    socket.on(event, (data) => emit(event, data));
  });
};

export const disconnect = () => { if (socket) { socket.disconnect(); socket = null; } };
export const joinRoom = (roomName) => { if (socket?.connected) socket.emit('join_room', roomName); };
export const leaveRoom = () => { if (socket?.connected) socket.emit('leave_room'); };
export const sendMessage = (content) => { if (socket?.connected) socket.emit('send_message', content); };
export const isConnected = () => socket?.connected || false;

export const on = (event, callback) => {
  if (!listeners[event]) listeners[event] = [];
  listeners[event].push(callback);
};

export const off = (event, callback) => {
  if (!listeners[event]) return;
  listeners[event] = listeners[event].filter(cb => cb !== callback);
};

const emit = (event, data) => {
  if (listeners[event]) listeners[event].forEach(cb => cb(data));
};
