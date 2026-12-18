import express from "express";
import { createServer } from "node:http";
import { Server } from "socket.io";
import dotenv from "dotenv";
import { attachSocketRooms } from "./multiplayer/socketRooms.js";
import { openDatabase } from "./auth/database.js";
import { createAuthRouter } from "./auth/routes.js";

dotenv.config({ quiet: true });

// Phase 4.1A: do not deploy until socket identity and production TLS are integrated.
if (process.env.NODE_ENV === "production" || !["127.0.0.1", "localhost", "::1"].includes(process.env.HOST || "127.0.0.1")) {
    throw new Error("Phase 4.1A is local-only; production deployment is not yet enabled.");
}
const db = process.env.DATABASE_URL ? await openDatabase(process.env.DATABASE_URL) : null;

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

app.use(express.json({ limit: "16kb" }));

if (db) app.use("/api/auth", createAuthRouter(db, { origin: CLIENT_ORIGIN }));
else app.use("/api/auth", (req, res) => res.status(503).json({ error: "Database not configured" }));
app.get("/api/db/health", async (req, res) => {
    res.setHeader("Cache-Control", "no-store");
    if (!db) return res.status(503).json({ status: "unconfigured" });
    try { await db.query("SELECT 1"); res.json({ status: "healthy" }); }
    catch { res.status(503).json({ status: "unavailable" }); }
});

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
    console.log(`PostgreSQL: ${db ? "Ready" : "Not configured (local gameplay only)"}`);
});
