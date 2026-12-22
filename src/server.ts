
import http from "http";
import { Server } from "socket.io";
import app from "./app";
import { config } from "./config";
import { initializeEvents } from "./events";

const server = http.createServer(app);

const io = new Server(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"]
  }
});

initializeEvents(io);

io.on("connection", (socket) => {
  console.log("Client connected:", socket.id);

  socket.on("join-order", (orderId: string) => {
    if (typeof orderId === "string" && orderId.trim()) {
      socket.join(`order:${orderId}`);
    }
  });

  socket.on("disconnect", () => {
    console.log("Client disconnected:", socket.id);
  });
});

server.listen(config.port, () => {
  console.log(`Tomato API running on port ${config.port}`);
});
