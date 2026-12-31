
import { io, type Socket } from "socket.io-client";
import { getToken } from "./api";

const SOCKET_URL = "https://nearness-parakeet-gas.ngrok-free.dev";

let socket: Socket | null = null;

export function connectSocket(): Socket {
  const token = getToken();

  if (!token) {
    throw new Error("Authentication required. Please log in first.");
  }

  if (socket?.connected) {
    return socket;
  }

  if (socket) {
    socket.disconnect();
    socket = null;
  }

  socket = io(SOCKET_URL, {
    auth: {
      token,
    },
    transports: ["websocket"],
    reconnection: true,
    reconnectionAttempts: Infinity,
    reconnectionDelay: 1000,
  });

  return socket;
}

export function getSocket(): Socket | null {
  return socket;
}

export function disconnectSocket(): void {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
}
