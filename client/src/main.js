
import "./style.css";
import "./ui/customize.css";

import { io } from "socket.io-client";

import { startGame } from "./game.js";
import { createLobby } from "./multiplayer/lobby.js";

import { STATION_V71 } from "./config/stationV71.js";

import { createHome } from "./ui/home.js";
import { createSettings } from "./ui/settings.js";
import { createAccount } from "./ui/account.js";
import { createRecords } from "./ui/records.js";

import {
  createCustomization, setAuthenticatedCharacter
} from "./ui/customize.js";

// ========================================
// APPLICATION LAYOUT
// ========================================

document.querySelector("#app").innerHTML = `

  <style>

    html, body {
      margin: 0;
      padding: 0;
      width: 100%;
      height: 100%;
      overflow: hidden;
      background: #0b1320;
    }

    #app {
      position: fixed;
      inset: 0;
      width: 100%;
      height: 100%;
      max-width: none;
      margin: 0;
      padding: 0;
    }

    #game-container {
      position: absolute;
      inset: 0;
      display: flex;
      align-items: center;
      justify-content: center;
      background: #0b1320;
    }

    #game-container[hidden] {
      display: none !important;
    }

    #game-container canvas {
      display: block;
      width: min(100vw, 177.7778dvh) !important;
      height: auto !important;
      max-height: 100dvh;
    }

    .game-diagnostics {
      position: fixed;
      top: 15px;
      right: 15px;
      z-index: 100;
      width: 270px;
      background: rgba(11, 19, 32, 0.95);
      border: 1px solid #34465a;
      border-radius: 12px;
      padding: 12px;
      color: white;
      font-family: Arial, sans-serif;
      text-align: left;
      box-sizing: border-box;
    }

    .game-diagnostics[hidden] {
      display: none !important;
    }

    .game-diagnostics summary {
      cursor: pointer;
      font-size: 12px;
      color: #35bbd4;
      letter-spacing: 1px;
    }

    .game-diagnostics .status-row {
      display: flex;
      justify-content: space-between;
      gap: 10px;
      padding: 10px 0;
      font-size: 12px;
      overflow-wrap: anywhere;
    }

    .game-diagnostics .online {
      color: #4ade80;
    }

    .game-diagnostics .offline {
      color: #f87171;
    }

  </style>

  <!-- PHASER GAME -->

  <div id="game-container" hidden></div>

  <!-- SYSTEM DIAGNOSTICS -->

  <details class="game-diagnostics" hidden>

    <summary>
      SYSTEM DIAGNOSTICS
    </summary>

    <div class="status-row">
      <span>Frontend</span>

      <strong class="online">
        ONLINE
      </strong>
    </div>

    <div class="status-row">
      <span>Backend API</span>

      <strong id="backend-status">
        CHECKING
      </strong>
    </div>

    <div class="status-row">
      <span>Multiplayer</span>

      <strong id="socket-status">
        CONNECTING
      </strong>
    </div>

    <div class="status-row">
      <span>Socket ID</span>

      <strong id="socket-id">
        --
      </strong>
    </div>

    <div class="status-row">
      <span>Connected Clients</span>

      <strong id="player-count">
        --
      </strong>
    </div>

  </details>

`;

// ========================================
// APPLICATION STATE
// ========================================

const gameContainer = document.getElementById(
  "game-container"
);

const diagnostics = document.querySelector(
  ".game-diagnostics"
);

let game = null;
let activeMatch = null;
let leavingGame = false;
let hudObserver = null;

// ========================================
// BACKEND CONNECTION
// ========================================

const SERVER_URL = import.meta.env.DEV
  ? (import.meta.env.VITE_SERVER_URL || "http://localhost:3000")
  : window.location.origin;

// Preserve authenticated socket sessions.
const socket = io(SERVER_URL, {
  autoConnect: false,
  withCredentials: true,
  ...(import.meta.env.PROD
    ? { transports: ["websocket"] }
    : {})
});
// ========================================
// DIAGNOSTICS STATUS
// ========================================

function setStatus(id, message, online) {

  const element = document.getElementById(id);

  if (!element) return;

  element.textContent = message;

  element.className = online
    ? "online"
    : "offline";
}

// ========================================
// BACKEND HEALTH CHECK
// ========================================

async function checkBackend() {

  try {

    const response = await fetch(
      `${SERVER_URL}/api/health`,
      {
        cache: "no-store"
      }
    );

    if (!response.ok) {

      throw new Error(
        "Backend unavailable"
      );
    }

    const data = await response.json();

    setStatus(
      "backend-status",
      "ONLINE",
      true
    );

    const countElement =
      document.getElementById("player-count");

    if (countElement) {

      countElement.textContent =
        data.connectedPlayers ?? "--";
    }

  } catch (error) {

    setStatus(
      "backend-status",
      "OFFLINE",
      false
    );

    const countElement =
      document.getElementById("player-count");

    if (countElement) {
      countElement.textContent = "--";
    }
  }
}

// ========================================
// SOCKET.IO EVENTS
// ========================================

socket.on("connect", () => {

  setStatus(
    "socket-status",
    "CONNECTED",
    true
  );

  document.getElementById(
    "socket-id"
  ).textContent = socket.id;

  checkBackend();
});

socket.on("disconnect", () => {

  setStatus(
    "socket-status",
    "DISCONNECTED",
    false
  );

  document.getElementById(
    "socket-id"
  ).textContent = "--";

  checkBackend();
});

socket.on("connect_error", () => {

  setStatus(
    "socket-status",
    "OFFLINE",
    false
  );
});

checkBackend();

const healthInterval = setInterval(
  checkBackend,
  3000
);

// ========================================
// GET ACTIVE PHASER SCENE
// ========================================

function getActiveScene() {

  if (!game || !game.scene) {

    return null;
  }

  const scenes = game.scene.getScenes(true);

  return scenes.find(
    scene => scene.player && scene.hud
  ) || null;
}

// ========================================
// CHECK ACTIVE MISSION
// ========================================

function isMissionOpen() {

  const scene = getActiveScene();

  return Boolean(
    scene?.ec2Interaction?.isOpen() || scene?.ventPractice?.isBusy() || scene?.onlineGameplay?.isBusy()
  );
}

// ========================================
// DISABLE GAMEPLAY INPUT
// ========================================

function disableGameplayInput() {

  const scene = getActiveScene();

  if (!scene) return;

  scene.hud?.closeMap();

  const keyboard = scene.input?.keyboard;

  if (keyboard) {

    keyboard.resetKeys();

    keyboard.enabled = false;
  }

  if (scene.cursors) {

    Object.values(scene.cursors).forEach(
      key => key?.reset?.()
    );
  }

  if (scene.keys) {

    Object.values(scene.keys).forEach(
      key => key?.reset?.()
    );
  }

  if (scene.player) {

    scene.player.anims.stop();

    scene.player.setTexture("astronaut");

    scene.player.setDisplaySize(
      STATION_V71.player.width,
      STATION_V71.player.height
    );

    scene.wasMoving = false;
  }
}

// ========================================
// ENABLE GAMEPLAY INPUT
// ========================================

function enableGameplayInput() {

  const scene = getActiveScene();

  if (!scene || isMissionOpen()) return;

  const keyboard = scene.input?.keyboard;

  if (keyboard) {

    keyboard.resetKeys();

    keyboard.enabled = true;
  }
}

// ========================================
// OPEN SETTINGS
// ========================================

function openSettings() {

  if (
    settings.isOpen() ||
    customization.isOpen() ||
    leavingGame ||
    isMissionOpen()
  ) {
    return;
  }

  if (game) {

    disableGameplayInput();
  }

  settings.open();
}

// ========================================
// OPEN CHARACTER CUSTOMIZATION
// ========================================

function openCustomization() {

  if (
    game ||
    leavingGame ||
    settings.isOpen() ||
    customization.isOpen()
  ) {
    return;
  }

  customization.open();
}

// ========================================
// CONNECT GAMEPLAY SETTINGS BUTTON
// ========================================

function connectGameplaySettings() {

  const button = document.getElementById(
    "hud-settings"
  );

  if (!button) {

    return false;
  }

  button.disabled = false;

  button.title = "Game Settings";

  button.setAttribute(
    "aria-label",
    "Open game settings"
  );

  button.onclick = openSettings;

  return true;
}

// ========================================
// WATCH FOR GAMEPLAY HUD
// ========================================

function watchForGameplayHUD() {

  hudObserver?.disconnect();

  if (connectGameplaySettings()) {

    return;
  }

  hudObserver = new MutationObserver(() => {

    if (connectGameplaySettings()) {

      hudObserver.disconnect();

      hudObserver = null;
    }
  });

  hudObserver.observe(
    document.body,
    {
      childList: true,
      subtree: true
    }
  );
}

// ========================================
// LAUNCH GAME
// ========================================

function launchGame(match = null) {

  if (game || leavingGame) {

    return;
  }

  if (customization.isOpen()) {

    customization.close();
  }

  settings.close({
    notify: false,
    restoreFocus: false
  });

  home.hide();

  gameContainer.hidden = false;

  diagnostics.hidden = false;

  activeMatch=match;
  if(match)match.onLeave=returnToMainMenu;
  game = startGame(match);

  watchForGameplayHUD();

  console.log(
    "System Breach — Gameplay started"
  );
}

// ========================================
// CLEAN UP GAMEPLAY ELEMENTS
// ========================================

function cleanupGameplayElements() {

  document.getElementById(
    "game-hud"
  )?.remove();

  document.getElementById(
    "vision-overlay"
  )?.remove();

  document.getElementById(
    "ec2-game-mission-host"
  )?.remove();

  document.querySelectorAll(
    ".station-map-overlay, .mp-role-reveal, .mp-meeting-screen, .mp-game-toast, .mp-field-actions"
  ).forEach(element => {

    element.remove();
  });

  const app = document.getElementById("app");

  if (app) {
    app.inert = false;
  }

  gameContainer.replaceChildren();
}

// ========================================
// RETURN TO MAIN MENU
// ========================================

function returnToMainMenu() {

  if (leavingGame) return;
  leavingGame = true;
  if (activeMatch) {
    activeMatch = null;
    if(socket.connected)socket.emit("room:leave",{});
  }
  settings.close({notify:false,restoreFocus:false});
  hudObserver?.disconnect();
  hudObserver=null;
  const oldGame=game;
  const finish=()=>{
    cleanupGameplayElements();
    game=null;
    leavingGame=false;
    gameContainer.hidden=true;
    diagnostics.hidden=true;
    diagnostics.open=false;
    home.show();
    home.element.querySelector('[data-action="host"]')?.focus();
  };
  if(!oldGame){finish();return;}

  // Tear down the result, meeting, mission and socket listeners while scene
  // resources are still alive. Phaser destroys its scenes on the next frame.
  const scene=getActiveScene();
  for(const cleanup of [
    ()=>disableGameplayInput(),
    ()=>scene?.hud?.closeMap(),
    ()=>scene?.onlineGameplay?.destroy(),
    ()=>scene?.remotePlayers?.destroy(),
    ()=>scene?.ec2Interaction?.destroy(),
    ()=>scene?.ventPractice?.destroy?.()
  ])try{cleanup();}catch{console.warn("Gameplay component cleanup failed.");}
  oldGame.events.once("destroy",()=>queueMicrotask(finish));
  oldGame.destroy(true);
}

// ========================================
// CREATE SETTINGS MENU
// ========================================

const settings = createSettings({

  isInGame: () => Boolean(game),

  onClose: () => {

    if (game && !leavingGame) {

      enableGameplayInput();
    }
  },

  onBackToMenu: () => {

    returnToMainMenu();
  },

  onChange: preferences => {

    console.log(
      "Settings updated:",
      preferences
    );
  }
});

// ========================================
// CREATE CHARACTER CUSTOMIZATION
// ========================================

const customization = createCustomization({
  accountMode: true,
  onSave: async character => {
    const saved = await account.saveAppearance(character);
    home.showNotification("Character saved successfully!");
    return saved;
  },

  onClose: () => {

    console.log(
      "Character customization closed"
    );
  }
});

// ========================================
// CREATE HOME SCREEN
// ========================================

const home = createHome({

  onHost: () => openAccountLobby("host"),
  onJoin: () => openAccountLobby("join"),

  onCustomize: () => {

    openCustomization();
  },

  onSettings: () => {

    openSettings();
  }
});

const lobby=createLobby({socket,onStart:launchGame, accountMode:true});
const records = createRecords({baseUrl: SERVER_URL, onUnauthorized:()=>account.refresh()});
const account = createAccount({
  home: home.element,
  baseUrl: SERVER_URL,
  onRecords:()=>{if(account.isSignedIn())records.open();},
  onChange: user => {
    setAuthenticatedCharacter(user);
    home.updateCharacter();
    if (user) {
      if (!socket.connected && !socket.active) socket.connect();
    } else {
      lobby.close();
      records.close();
      socket.disconnect();
      setStatus("socket-status", "SIGNED OUT", false);
    }
  }
});
home.element.addEventListener("sb-account-error", event => home.showNotification(event.detail));

async function openAccountLobby(mode) {
  if (lobby.isOpen() || game || settings.isOpen() || customization.isOpen()) return;
  if (await account.refresh()) {
    if (!settings.isOpen() && !customization.isOpen() && !game) lobby.open(mode);
  } else {
    account.open();
  }
}
function onMatchEnded(data){
  if(!activeMatch)return;
  returnToMainMenu();
  home.showNotification(data?.message||"Multiplayer match ended.");
}
socket.on("room:ended",onMatchEnded);
const onMatchDisconnect=()=>onMatchEnded({message:"Disconnected from the multiplayer server."});
function onAuthExpired(){
  onMatchEnded({message:"Session expired. Sign in again."});
  lobby.close();
  void account.refresh();
}
socket.on("auth:expired",onAuthExpired);
function onAuthConnectError(error){
  if(error?.message==="Sign in required")onAuthExpired();
}
socket.on("connect_error",onAuthConnectError);
socket.on("disconnect",onMatchDisconnect);

// ========================================
// ESCAPE KEY HANDLING
// ========================================

function handleEscape(event) {

  if (
    event.key !== "Escape" ||
    event.repeat ||
    event.defaultPrevented ||
    settings.isOpen() ||
    customization.isOpen() ||
    !game ||
    leavingGame ||
    isMissionOpen()
  ) {

    return;
  }

  const scene = getActiveScene();

  // Close the station map first.

  if (scene?.hud?.isMapOpen()) {

    event.preventDefault();

    scene.hud.closeMap();

    return;
  }

  // Otherwise, open gameplay settings.

  event.preventDefault();

  event.stopPropagation();

  openSettings();
}

document.addEventListener(
  "keydown",
  handleEscape
);

// ========================================
// START AT THE HOME SCREEN
// ========================================

home.show();
account.refresh();

// ========================================
// VITE HOT RELOAD CLEANUP
// ========================================

if (import.meta.hot) {

  import.meta.hot.dispose(() => {

    records.destroy();
    account.destroy();
    socket.off("auth:expired",onAuthExpired);
    socket.off("connect_error",onAuthConnectError);
    setAuthenticatedCharacter(null);
    clearInterval(healthInterval);

    lobby.destroy();
    socket.off("room:ended",onMatchEnded);
    socket.off("disconnect",onMatchDisconnect);
    socket.disconnect();

    hudObserver?.disconnect();

    document.removeEventListener(
      "keydown",
      handleEscape
    );

    settings.destroy();

    customization.destroy();

    home.destroy();

    if (game) {

      getActiveScene()
        ?.ec2Interaction
        ?.destroy();

      game.destroy(true);

      game = null;
    }

    cleanupGameplayElements();
  });
}
