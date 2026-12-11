import "./style.css";
import { io } from "socket.io-client";

document.querySelector("#app").innerHTML = `
  <main class="dashboard">
    <div class="eyebrow">CLOUD STATION 01</div>

    <h1>SYSTEM <span>BREACH</span></h1>

    <p class="subtitle">
      Multiplayer Cloud Computing Game
    </p>

    <div class="status-panel">
      <h2>SYSTEM DIAGNOSTICS</h2>

      <div class="status-row">
        <span>Frontend</span>
        <strong class="online">ONLINE</strong>
      </div>

      <div class="status-row">
        <span>Backend API</span>
        <strong id="backend-status">CHECKING</strong>
      </div>

      <div class="status-row">
        <span>Multiplayer Server</span>
        <strong id="socket-status">CONNECTING</strong>
      </div>

      <div class="status-row">
        <span>Socket ID</span>
        <strong id="socket-id">--</strong>
      </div>

      <div class="status-row">
        <span>Connected Clients</span>
        <strong id="player-count">--</strong>
      </div>
    </div>

    <footer>
      AAST CLOUD COMPUTING PROJECT
      <br>
      VERSION 2.0 — DEVELOPMENT BUILD
    </footer>
  </main>
`;

const SERVER_URL =
  import.meta.env.VITE_SERVER_URL || "http://localhost:3000";

const socket = io(SERVER_URL);

function setStatus(id, message, online) {
  const element = document.getElementById(id);

  element.textContent = message;
  element.className = online ? "online" : "offline";
}

async function checkBackend() {
  try {
    const response = await fetch(
      `${SERVER_URL}/api/health`,
      { cache: "no-store" }
    );

    if (!response.ok) {
      throw new Error("Backend unavailable");
    }

    const data = await response.json();

    setStatus("backend-status", "ONLINE", true);

    document.getElementById("player-count").textContent =
      data.connectedPlayers;

  } catch (error) {
    setStatus("backend-status", "OFFLINE", false);

    document.getElementById("player-count").textContent =
      "--";
  }
}

socket.on("connect", () => {
  setStatus("socket-status", "CONNECTED", true);

  document.getElementById("socket-id").textContent =
    socket.id;

  checkBackend();
});

socket.on("disconnect", () => {
  setStatus("socket-status", "DISCONNECTED", false);

  document.getElementById("socket-id").textContent = "--";

  checkBackend();
});

socket.on("connect_error", () => {
  setStatus("socket-status", "OFFLINE", false);
});

checkBackend();
setInterval(checkBackend, 3000);
