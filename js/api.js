// HTTP API wrapper
import { getToken } from './utils.js';

const BASE_URL = 'https://real-time-chat-kzei.onrender.com';

const request = async (url, options = {}) => {
  const headers = { 'Content-Type': 'application/json', ...options.headers };
  const token = getToken();
  if (token) headers['Authorization'] = `Bearer ${token}`;

  const res = await fetch(`${BASE_URL}${url}`, { ...options, headers });
  const data = await res.json();

  if (!res.ok) throw new Error(data.message || 'Request failed');
  return data;
};

export const signup = (email, password) =>
  request('/auth/signup', { method: 'POST', body: JSON.stringify({ email, password }) });

export const login = (email, password) =>
  request('/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) });

export const getProfile = () => request('/auth/profile');

export const getRooms = () => request('/rooms');

export const createRoom = (name) =>
  request('/rooms', { method: 'POST', body: JSON.stringify({ name }) });
