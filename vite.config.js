import { defineConfig } from 'vite';

export default defineConfig({
  server: {
    port: 3000,
    proxy: {
      '/auth': {
        target: 'https://real-time-chat-kzei.onrender.com',
        changeOrigin: true,
        secure: true
      },
      '/rooms': {
        target: 'https://real-time-chat-kzei.onrender.com',
        changeOrigin: true,
        secure: true
      },
      '/socket.io': {
        target: 'https://real-time-chat-kzei.onrender.com',
        ws: true,
        changeOrigin: true,
        secure: true
      }
    }
  }
});
