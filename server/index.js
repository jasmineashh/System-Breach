import express from "express";
import { createServer } from "node:http";
import { access } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { Server } from "socket.io";
import dotenv from "dotenv";
import { attachSocketRooms } from "./multiplayer/socketRooms.js";
import { openDatabase } from "./auth/database.js";
import { createAuthRouter } from "./auth/routes.js";
import { installSocketAuth } from "./auth/socketAuth.js";
import { createMatchRouter } from "./matches/routes.js";
import { createMatchRecorder } from "./matches/records.js";
import { createS3Archive, startArchiveWorker } from "./cloud/archive.js";
import { readRuntimeConfig } from "./production.js";

dotenv.config({ quiet: true });
const config = readRuntimeConfig();
const { production, host, port, origin: CLIENT_ORIGIN, publicHost } = config;
const dist = fileURLToPath(new URL("../client/dist/", import.meta.url));
if (production) {
    try { await access(new URL("../client/dist/index.html", import.meta.url)); }
    catch { throw new Error("Production frontend missing; build client first."); }
}
const db = config.databaseUrl ? await openDatabase(config.databaseUrl, config.dbTls) : null;

const app = express();
app.disable("x-powered-by");
if (production) app.set("trust proxy", "loopback");
const httpServer = createServer(app);
const io = new Server(httpServer, {
    ...(production ? {transports: ["websocket"]} : {}),
    cors: {
        origin: CLIENT_ORIGIN,
        methods: ["GET", "POST"], credentials: true
    },
    allowRequest: (req, callback) => callback(null, req.headers.origin === CLIENT_ORIGIN &&
        (!production || (req.headers["x-forwarded-proto"] === "https" && req.headers.host === publicHost)))
});
const socketAuth = installSocketAuth(io, db, {origin: CLIENT_ORIGIN});

if (production) app.use((req, res, next) => {
    if (!req.secure || req.headers.host !== publicHost) {
        return res.status(403).json({error: "HTTPS proxy required"});
    }
    if (["POST", "PATCH", "PUT", "DELETE"].includes(req.method) && req.headers.origin !== CLIENT_ORIGIN) {
        return res.status(403).json({error: "Origin not allowed"});
    }
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Referrer-Policy", "same-origin");
    next();
});

app.use((req, res, next) => {
    if (req.headers.origin === CLIENT_ORIGIN) {
        res.setHeader("Access-Control-Allow-Origin", CLIENT_ORIGIN);
        res.setHeader("Vary", "Origin");
    }
    next();
});
app.use(express.json({ limit: "16kb" }));
if (db) app.use("/api/auth", createAuthRouter(db, {
    origin: CLIENT_ORIGIN, secure: production, onRevoke: socketAuth.revoke
}));
else app.use("/api/auth", (req, res) => res.status(503).json({ error: "Database not configured" }));
app.use("/api/matches", createMatchRouter(db, {origin: CLIENT_ORIGIN}));
app.get("/api/db/health", async (req, res) => {
    res.setHeader("Cache-Control", "no-store");
    if (!db) return res.status(503).json({ status: "unconfigured" });
    try { await db.query("SELECT 1"); res.json({ status: "healthy" }); }
    catch { res.status(503).json({ status: "unavailable" }); }
});
app.get("/api/health", (req, res) => {
    res.setHeader("Cache-Control", "no-store");
    res.json({status: "healthy", uptime: process.uptime(), connectedPlayers: io.engine.clientsCount});
});
if (production) {
    app.use("/api", (req, res) => res.status(404).json({error: "Unknown API endpoint"}));
    app.use(express.static(dist, {index: "index.html", dotfiles: "deny"}));
} else {
    app.get("/", (req, res) => {
        res.json({project: "System Breach", version: "2.0", status: "online"});
    });
}
app.use((err, req, res, next) => {
    console.error("HTTP request failed.");
    if (res.headersSent) return next(err);
    res.status(err.status === 400 || err.status === 413 ? err.status : 500).json({error: "Request failed"});
});
io.on("connection", (socket) => {
    console.log(`Player connected: ${socket.id}`);
    socket.on("disconnect", () => console.log(`Player disconnected: ${socket.id}`));
});

const recorder = createMatchRecorder(db);
const archiveWorker = config.bucket && db ? startArchiveWorker(db, createS3Archive({bucket: config.bucket})) : null;
attachSocketRooms(io, {onFinished: room => recorder.record(room)});
httpServer.listen(port, host, () => {
    console.log("======================================");
    console.log(" SYSTEM BREACH — BACKEND ONLINE");
    console.log("======================================");
    console.log(`Mode: ${production ? "production" : "development"}`);
    console.log(`Internal listener: http://${host}:${port}`);
    console.log("Socket.IO: Ready");
    console.log(`PostgreSQL: ${db ? "Ready" : "Not configured (local gameplay only)"}`);
    console.log(`Archive worker: ${archiveWorker ? "Enabled" : "Disabled"}`);
});
if (production) {
    let stopping = false;
    const shutdown = async () => {
        if (stopping) return;
        stopping = true;
        const deadline = setTimeout(() => process.exit(1), 15000);
        deadline.unref();
        archiveWorker?.close();
        await new Promise(resolve => io.close(resolve));
        await recorder.flush();
        if (recorder.pendingCount()) console.error("Shutdown with unsaved pending matches.");
        recorder.close();
        await db.end();
        clearTimeout(deadline);
        process.exit(0);
    };
    for (const signal of ["SIGTERM", "SIGINT"]) process.on(signal, () => {
        shutdown().catch(() => {console.error("Shutdown failed."); process.exit(1);});
    });
}
