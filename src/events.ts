
import { Server } from "socket.io";

let io: Server | undefined;

export function initializeEvents(server: Server) {
  io = server;
}

export function emitOrderUpdate(
  orderId: string,
  status: string
) {
  if (!io) return;

  io.to(`order:${orderId}`).emit("order:update", {
    orderId,
    status,
    updatedAt: new Date()
  });
}

export function joinOrderRoom(
  socketId: string,
  orderId: string
) {
  if (!io) return;

  const socket = io.sockets.sockets.get(socketId);

  if (socket) {
    socket.join(`order:${orderId}`);
  }
}
