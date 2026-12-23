import { io } from 'socket.io-client';

const BASE_URL = 'https://api.steamtest.uz';

let socket = null;

export const getSocket = () => {
  if (!socket) {
    const token = typeof window !== 'undefined' ? localStorage.getItem('accessToken') : null;
    socket = io(BASE_URL, {
      transports: ['websocket', 'polling'],
      auth: { token: token || '' },
      reconnectionAttempts: Infinity,
      reconnectionDelay: 1000,
    });
  }
  return socket;
};

export const disconnectSocket = () => {
  if (socket) { socket.disconnect(); socket = null; }
};
