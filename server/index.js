import express from "express";
import { createServer } from "node:http";
import { Server } from "socket.io";
import dotenv from "dotenv";
import { attachSocketRooms } from "./multiplayer/socketRooms.js";

dotenv.config();

const app = express();
const httpServer = createServer(app);

const PORT = Number(process.env.PORT || 3000);

const CLIENT_ORIGIN =
  process.env.CLIENT_ORIGIN || "http://localhost:5173";

const io = new Server(httpServer, {
    cors: {
        origin: CLIENT_ORIGIN,
        methods: ["GET", "POST"]
    }
});

app.use((req, res, next) => {
    if (req.headers.origin === CLIENT_ORIGIN) {
        res.setHeader(
            "Access-Control-Allow-Origin",
            CLIENT_ORIGIN
        );

        res.setHeader("Vary", "Origin");
    }

    next();
});

app.use(express.json());

app.get("/", (req, res) => {
    res.json({
        project: "System Breach",
        version: "2.0",
        status: "online"
    });
});

app.get("/api/health", (req, res) => {
    res.setHeader("Cache-Control", "no-store");

    res.json({
        status: "healthy",
        uptime: process.uptime(),
        connectedPlayers: io.engine.clientsCount
    });
});

io.on("connection", (socket) => {
    console.log(`Player connected: ${socket.id}`);

    socket.on("disconnect", () => {
        console.log(`Player disconnected: ${socket.id}`);
    });
});

attachSocketRooms(io);

httpServer.listen(PORT, process.env.HOST || "127.0.0.1", () => {
    console.log("======================================");
    console.log(" SYSTEM BREACH — BACKEND ONLINE");
    console.log("======================================");
    console.log(`Server: http://localhost:${PORT}`);
    console.log(`Health: http://localhost:${PORT}/api/health`);
    console.log("Socket.IO: Ready");
});
