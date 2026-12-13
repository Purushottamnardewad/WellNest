import { io } from 'socket.io-client';
import { API_BASE } from '@/utils/api';

// Sockets are served from the root, not under /api like the REST routes.
const SOCKET_URL = API_BASE.replace(/\/api\/?$/, '');

/** Opens a live connection as the logged-in user. The server picks the rooms. */
export const createSocket = () =>
  io(SOCKET_URL, {
    // A function, so a reconnect always sends the current token
    auth: (send) => send({ token: localStorage.getItem('wellnest.token') }),
  });
