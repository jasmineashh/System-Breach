import { STATION_V71 } from "./config/stationV71.js";

export function createHUD(scene) {
  const tasks = [
    {
      id: "ec2",
      name: "EC2: Recover server instance",
      completed: false
    },
    {
      id: "network",
      name: "Network: Repair cables",
      completed: false
    },
    {
      id: "database",
      name: "Database: Restore RDS access",
      completed: false
    },
    {
      id: "security",
      name: "Security: Assign permissions",
      completed: false
    },
    {
      id: "storage",
      name: "Storage: Organize S3 files",
      completed: false
    }
  ];

  // ========================================
  // MAP ROOM LABELS
  // ========================================

  const mapRooms = [
    {
      name: "EC2",
      x: 18,
      y: 14,
      bg: "rgba(66, 133, 212, 0.26)",
      border: "rgba(125, 185, 255, 0.8)",
      glow: "rgba(66, 133, 212, 0.45)"
    },
    {
      name: "Database",
      x: 52,
      y: 7.5,
      bg: "rgba(57, 185, 129, 0.24)",
      border: "rgba(109, 237, 178, 0.82)",
      glow: "rgba(57, 185, 129, 0.45)"
    },
    {
      name: "Network",
      x: 83.5,
      y: 14,
      bg: "rgba(146, 112, 212, 0.24)",
      border: "rgba(199, 176, 255, 0.82)",
      glow: "rgba(146, 112, 212, 0.45)"
    },
    {
      name: "Security",
      x: 18,
      y: 88,
      bg: "rgba(223, 114, 165, 0.22)",
      border: "rgba(255, 178, 212, 0.82)",
      glow: "rgba(223, 114, 165, 0.45)"
    },
    {
      name: "Storage",
      x: 52,
      y: 94,
      bg: "rgba(201, 185, 139, 0.22)",
      border: "rgba(242, 228, 187, 0.82)",
      glow: "rgba(201, 185, 139, 0.45)"
    },
    {
      name: "Power",
      x: 85,
      y: 88,
      bg: "rgba(243, 154, 80, 0.24)",
      border: "rgba(255, 202, 152, 0.82)",
      glow: "rgba(243, 154, 80, 0.45)"
    },
    {
      name: "Meeting Hub",
      x: 52,
      y: 40,
      bg: "rgba(53, 187, 212, 0.24)",
      border: "rgba(150, 241, 255, 0.82)",
      glow: "rgba(53, 187, 212, 0.45)"
    }
  ];

  // ========================================
  // HUD CONTAINER
  // ========================================

  const hud = document.createElement("div");
  hud.id = "game-hud";

  hud.innerHTML = `
    <style>
      #game-hud {
        position: fixed;
        inset: 0;
        z-index: 30;
        pointer-events: none;
        font-family: Arial, sans-serif;
        color: #e2edf7;
        text-align: left;
      }

      .hud-top-left {
        position: absolute;
        top: 20px;
        left: 20px;
        width: min(330px, 45vw);
      }

      .hud-panel {
        background: rgba(10, 22, 36, 0.88);
        border: 1px solid #52677e;
        border-radius: 10px;
        padding: 14px;
        box-sizing: border-box;
        box-shadow: 0 4px 18px #0003;
      }

      .hud-title {
        font-size: 12px;
        font-weight: bold;
        letter-spacing: 1px;
        color: #a5d9ed;
      }

      .hud-progress-track {
        height: 13px;
        margin-top: 10px;
        background: #30465a;
        border-radius: 5px;
        overflow: hidden;
        border: 1px solid #52677e;
      }

      #hud-progress-fill {
        width: 0%;
        height: 100%;
        background: #39b981;
        transition: width 0.4s;
      }

      .hud-task-panel {
        margin-top: 10px;
      }

      .hud-task {
        display: flex;
        align-items: center;
        gap: 9px;
        font-size: 14px;
        padding: 7px 0;
      }

      .hud-task.completed {
        color: #4ade80;
      }

      .hud-task-checkbox {
        width: 13px;
        height: 13px;
        border: 1px solid #91afc4;
        border-radius: 3px;
        text-align: center;
        flex-shrink: 0;
        font-size: 11px;
      }

      .hud-task.completed .hud-task-checkbox {
        background: #39b981;
        color: white;
        border-color: #39b981;
      }

      /* ====================================
         TOP RIGHT BUTTONS
         ==================================== */

      .hud-top-right {
        position: absolute;
        top: 65px;
        right: 20px;
        display: flex;
        gap: 10px;
      }

      .hud-icon-button {
        width: 52px;
        height: 52px;
        background: rgba(20, 35, 51, 0.95);
        color: #dcebf7;
        border: 2px solid #71899c;
        border-radius: 10px;
        font-size: 25px;
        cursor: pointer;
        pointer-events: auto;
        display: flex;
        justify-content: center;
        align-items: center;
      }

      .hud-icon-button:hover:not(:disabled) {
        border-color: #35bbd4;
        background: #25465a;
      }

      .hud-icon-button:disabled {
        opacity: 0.5;
        cursor: default;
      }

      /* ====================================
         CURRENT ROOM NAME
         ==================================== */

      .hud-room-label {
        position: absolute;
        bottom: 25px;
        left: 50%;
        transform: translateX(-50%);
        font-size: 27px;
        font-weight: bold;
        color: white;
        text-align: center;
        text-shadow: 0 2px 5px black;
      }

      .hud-room-subtitle {
        font-size: 10px;
        font-weight: normal;
        color: #b5d3e3;
        letter-spacing: 3px;
        margin-top: 7px;
      }

      /* ====================================
         USE BUTTON
         ==================================== */

      .hud-actions {
        position: absolute;
        bottom: 25px;
        right: 25px;
        display: flex;
        align-items: flex-end;
      }

      .hud-action-button {
        width: 92px;
        height: 92px;
        border-radius: 50%;
        border: 3px solid #35bbd4;
        background: rgba(16, 55, 72, 0.95);
        color: white;
        font-size: 15px;
        font-weight: bold;
        cursor: pointer;
        pointer-events: auto;
        display: flex;
        align-items: center;
        justify-content: center;
        flex-direction: column;
        gap: 5px;
      }

      .hud-action-button:disabled {
        opacity: 0.38;
        cursor: default;
        border-color: #71899c;
        background: #263746;
      }

      .hud-key {
        font-size: 11px;
        font-weight: normal;
        color: #a5d9ed;
      }

      /* ====================================
         STATION MAP
         ==================================== */

      .station-map-overlay {
        position: fixed;
        inset: 0;
        background: rgba(0, 0, 0, 0.8);
        display: flex;
        align-items: center;
        justify-content: center;
        z-index: 150;
        pointer-events: auto;
        font-family: Arial, sans-serif;
      }

      .station-map-panel {
        width: min(
          1200px,
          90vw,
          calc((100dvh - 140px) * 1945 / 809)
        );
        background: #142333;
        border: 2px solid #52677e;
        border-radius: 15px;
        padding: 18px;
        color: white;
        box-sizing: border-box;
        box-shadow: 0 15px 60px #0008;
      }

      .station-map-header {
        display: flex;
        justify-content: space-between;
        align-items: center;
        margin-bottom: 15px;
        gap: 12px;
      }

      .station-map-title {
        color: #35bbd4;
        font-size: clamp(12px, 1.4vw, 19px);
        font-weight: bold;
        letter-spacing: 0.5px;
      }

      .station-map-close {
        background: #34465a;
        color: white;
        border: none;
        padding: 8px 14px;
        border-radius: 8px;
        font-size: 18px;
        cursor: pointer;
      }

      .station-map-close:hover {
        background: #52677e;
      }

      .station-map-image-wrapper {
        position: relative;
        width: 100%;
        overflow: hidden;
        border-radius: 8px;
      }

      .station-map-image {
        width: 100%;
        display: block;
        border-radius: 8px;
        user-select: none;
      }

      /* ====================================
         ROOM NAME LABELS
         ==================================== */

      .map-room-label {
        position: absolute;
        transform: translate(-50%, -50%);
        background: var(--room-bg, rgba(20, 35, 51, 0.28));
        border: 1.5px solid var(--room-border, rgba(255, 255, 255, 0.6));
        box-shadow:
          0 6px 18px rgba(0, 0, 0, 0.25),
          0 0 12px var(--room-glow, rgba(255, 255, 255, 0.18));
        backdrop-filter: blur(2px);
        -webkit-backdrop-filter: blur(2px);
        border-radius: 10px;
        padding: 6px 14px;
        color: #ffffff;
        font-family: "Segoe UI", Arial, sans-serif;
        font-size: clamp(10px, 1.05vw, 15px);
        font-weight: 800;
        letter-spacing: 0.4px;
        text-shadow: 0 1px 3px rgba(0, 0, 0, 0.85);
        white-space: nowrap;
        text-align: center;
        pointer-events: none;
        user-select: none;
        z-index: 2;
      }

      /* ====================================
         PLAYER LOCATION
         ==================================== */

      #map-player-marker {
        position: absolute;
        width: 16px;
        height: 16px;
        background: #35bbd4;
        border: 3px solid white;
        border-radius: 50%;
        transform: translate(-50%, -50%);
        box-sizing: border-box;
        box-shadow:
          0 0 10px #35bbd4,
          0 0 20px #35bbd4;
        z-index: 5;
        pointer-events: none;
      }

      #map-player-marker::after {
        content: "";
        position: absolute;
        inset: -7px;
        border-radius: 50%;
        border: 2px solid #35bbd4;
        animation: mapMarkerPulse 1.8s infinite;
      }

      @keyframes mapMarkerPulse {
        from {
          transform: scale(0.7);
          opacity: 1;
        }
        to {
          transform: scale(1.5);
          opacity: 0;
        }
      }

      /* ====================================
         MAP FOOTER
         ==================================== */

      .station-map-footer {
        display: flex;
        align-items: center;
        justify-content: space-between;
        margin-top: 15px;
        color: #91afc4;
        font-size: 12px;
      }

      .map-legend {
        display: flex;
        align-items: center;
        gap: 8px;
      }

      .map-legend-dot {
        width: 11px;
        height: 11px;
        background: #35bbd4;
        border: 2px solid white;
        border-radius: 50%;
      }

      /* ====================================
         RESPONSIVE MAP
         ==================================== */

      @media (max-width: 700px) {
        .map-room-label {
          padding: 4px 8px;
          font-size: 8px;
          border-radius: 7px;
        }
      }

      @media (prefers-reduced-motion: reduce) {
        #map-player-marker::after {
          animation: none;
        }
      }
    </style>

    <div class="hud-top-left">
      <div class="hud-panel">
        <div class="hud-title">
          TOTAL TASKS COMPLETED
        </div>

        <div class="hud-progress-track">
          <div id="hud-progress-fill"></div>
        </div>
      </div>

      <div class="hud-panel hud-task-panel">
        <div
          class="hud-title"
          style="
            color: #35bbd4;
            margin-bottom: 10px;
          "
        >
          ${scene.multiplayer?.role==="rogue"?"ROGUE OBJECTIVES":"CLOUD MISSIONS"}
        </div>

        <button
          id="hud-mission-toggle"
          type="button"
          aria-expanded="true"
          aria-controls="hud-mission-content"
          style="
            pointer-events: auto;
            width: 100%;
            padding: 7px;
            margin-bottom: 8px;
            background: #203548;
            color: #9be4ed;
            border: 1px solid #52677e;
            border-radius: 6px;
            cursor: pointer;
          "
        >
          Hide missions
        </button>

        <div id="hud-mission-content">
          <div id="hud-task-list"></div>

          <div style="
            margin-top: 10px;
            padding-top: 10px;
            border-top: 1px solid #344e65;
            font-size: 12px;
            color: #91a9bf;
          ">
            <div id="hud-power-state">Power: ONLINE</div>
            <div style="margin-top:6px">Meeting Hub: Emergency meeting</div>
            <div id="hud-practice-role" style="margin-top:7px;color:#75dce0" hidden></div>
            <div id="hud-vent-hint" style="margin-top:5px;color:#a9dbc9" hidden></div>
          </div>
        </div>
      </div>
    </div>

    <div class="hud-top-right">
      <button
        class="hud-icon-button"
        id="hud-settings"
        title="Settings"
        aria-label="Settings"
      >
        ⚙
      </button>

      <button
        class="hud-icon-button"
        id="hud-map"
        title="Station map"
        aria-label="Open station map"
      >
        <svg
          width="26"
          height="26"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="1.8"
          stroke-linecap="round"
          stroke-linejoin="round"
        >
          <path d="M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3z"/>
          <path d="M9 3v15"/>
          <path d="M15 6v15"/>
        </svg>
      </button>
    </div>

    <div class="hud-room-label">
      <div id="hud-room-name">
        Corridor
      </div>

      <div class="hud-room-subtitle">
        CLOUD STATION 01
      </div>
    </div>

    <div class="hud-actions">
      <button
        class="hud-action-button"
        id="hud-use"
        disabled
      >
        <span style="font-size: 28px;">⚡</span>
        USE
        <span class="hud-key">[ E ]</span>
      </button>
    </div>
  `;

  document.body.appendChild(hud);

  let onlineProgress=null, onlineActions=null, onlineKey="";
  function setOnlineState(completed, progress, actions) {
    const key=JSON.stringify([completed,progress,actions]);
    if(key===onlineKey)return;
    onlineKey=key;onlineProgress=progress;onlineActions=actions;
    tasks.forEach(t=>{t.completed=completed.includes(t.id);});
    renderTasks();
  }
  function renderTasks() {
    const taskList = hud.querySelector("#hud-task-list");
    taskList.innerHTML = "";

    if(scene.multiplayer?.role==="rogue"){
      const actions=onlineActions||{};
      const entries=[
        ["Power failure","power"],["Network disruption","network"],["Database outage","database"],["Q · Eliminate Engineer","kill"]
      ];
      for(const [label,id] of entries){
        const b=document.createElement("button");
        b.type="button";b.className="hud-rogue-action";
        const kill=id==="kill",cd=kill?actions.killCooldown:actions.cooldown;
        b.disabled=!actions.active||!actions.alive||cd>0||(kill?!actions.target:actions.sabotageActive);
        b.textContent=label+(cd>0?" · "+cd+"s":kill?(actions.target?" · "+actions.target:" · approach target"):actions.sabotageActive?" · locked":"");
        b.onclick=()=>{b.blur();if(kill)scene.onlineGameplay?.eliminate();else scene.onlineGameplay?.sabotage(id);};
        taskList.append(b);
      }
    } else tasks.forEach(task => {
      const row = document.createElement("div");
      row.className = task.completed
        ? "hud-task completed"
        : "hud-task";

      const checkbox = document.createElement("span");
      checkbox.className = "hud-task-checkbox";
      checkbox.textContent = task.completed ? "✓" : "";

      const name = document.createElement("span");
      name.textContent = task.name;

      row.append(checkbox, name);
      taskList.appendChild(row);
    });

    const completed = tasks.filter(task => task.completed).length;
    const percentage = onlineProgress
      ? 100*onlineProgress.done/Math.max(1,onlineProgress.total)
      : (completed / tasks.length) * 100;

    hud.querySelector("#hud-progress-fill").style.width = `${percentage}%`;
  }

  function completeTask(taskId) {
    const task = tasks.find(task => task.id === taskId);

    if (task && !task.completed) {
      task.completed = true;
      renderTasks();
    }
  }

  function detectRoom() {
    const x = scene.playerX;
    const y = scene.playerY + STATION_V71.player.feetHitbox.offsetY;

    const rooms = [
      "EC2 Server Room",
      "Database Room",
      "Network Center",
      "Security Room",
      "Storage Room",
      "Power Station",
      "Meeting Hub"
    ];

    function inside(px, py, polygon) {
      let result = false;

      for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
        const [a, b] = polygon[i];
        const [c, d] = polygon[j];

        if (
          (b > py) !== (d > py) &&
          px < ((c - a) * (py - b)) / (d - b) + a
        ) {
          result = !result;
        }
      }

      return result;
    }

    for (let i = 0; i < rooms.length; i++) {
      if (inside(x, y, STATION_V71.walkable[i])) {
        return rooms[i];
      }
    }

    return "Corridor";
  }

  let useAction = null;

  function setInteraction(action) {
    useAction = action;
    hud.querySelector("#hud-use").disabled = !action;
  }

  hud.querySelector("#hud-use").onclick = () => {
    if (useAction) {
      useAction();
    }
  };

  let settingsAction = null;

  function setSettingsHandler(action) {
    settingsAction = action;
  }

  hud.querySelector("#hud-settings").onclick = () => {
    if (settingsAction) {
      settingsAction();
      return;
    }

    window.dispatchEvent(
      new CustomEvent("systembreach:open-settings")
    );
  };

  let mapOverlay = null;

  function closeMap() {
    if (!mapOverlay) return;

    mapOverlay.remove();
    mapOverlay = null;
    scene.input.keyboard.resetKeys();
  }

  function toggleMap() {
    if (scene.ventPractice?.isBusy() || scene.onlineGameplay?.isBusy()) return;
    if (mapOverlay) {
      closeMap();
      return;
    }

    scene.input.keyboard.resetKeys();

    mapOverlay = document.createElement("div");
    mapOverlay.className = "station-map-overlay";

    mapOverlay.innerHTML = `
      <div class="station-map-panel">
        <div class="station-map-header">
          <strong class="station-map-title">
            CLOUD STATION 01 - MAP
          </strong>

          <button
            id="close-station-map"
            class="station-map-close"
            aria-label="Close station map"
          >
            ✕
          </button>
        </div>

        <div class="station-map-image-wrapper">
          <img
            src="${STATION_V71.mapAssetPath}"
            class="station-map-image"
            alt="Cloud Station 01 floor plan"
            draggable="false"
          />

          ${mapRooms.map(room => `
            <div
              class="map-room-label"
              style="
                left: ${room.x}%;
                top: ${room.y}%;
                --room-bg: ${room.bg};
                --room-border: ${room.border};
                --room-glow: ${room.glow};
              "
            >
              ${room.name}
            </div>
          `).join("")}

          <div id="map-player-marker"></div>
        </div>

        <div class="station-map-footer">
          <div class="map-legend">
            <span class="map-legend-dot"></span>
            YOUR LOCATION
          </div>

          <span>[ M ] CLOSE MAP</span>
        </div>
      </div>
    `;

    document.body.appendChild(mapOverlay);

    mapOverlay.querySelector("#close-station-map").onclick = closeMap;

    mapOverlay.addEventListener("click", event => {
      if (event.target === mapOverlay) {
        closeMap();
      }
    });

    updateMapMarker();
  }

  function updateMapMarker() {
    if (!mapOverlay) return;

    const marker = mapOverlay.querySelector("#map-player-marker");

    marker.style.left = `${(scene.playerX / STATION_V71.world.width) * 100}%`;
    marker.style.top = `${(scene.playerY / STATION_V71.world.height) * 100}%`;
  }

  hud.querySelector("#hud-map").onclick = toggleMap;

  function update() {
    hud.querySelector("#hud-room-name").textContent = detectRoom();
    updateMapMarker();
    const power = hud.querySelector("#hud-power-state");
    const offline=scene.multiplayer?Boolean(onlineActions?.sabotage.power):(scene.vision?.isSabotaged() ?? false);
    const powerText=offline ? "Power: OFFLINE — repair at station" : "Power: ONLINE";
    if(power.textContent!==powerText) power.textContent=powerText;
    power.style.color=offline ? "#ff9e91" : "#8fdac5";
    const role=hud.querySelector("#hud-practice-role"),hint=hud.querySelector("#hud-vent-hint");
    role.hidden=hint.hidden=!scene.multiplayer&&!import.meta.env.DEV;
    if(scene.multiplayer){
      const roleText="PRIVATE ROLE: "+(scene.multiplayer.role==="rogue"?"ROGUE AGENT":"CLOUD ENGINEER");
      if(role.textContent!==roleText)role.textContent=roleText;
      const activeFaults=Object.entries(onlineActions?.sabotage||{}).filter(([,v])=>v).map(([k])=>k.toUpperCase());
      const hintText=onlineActions?.alive===false?"ELIMINATED — waiting for results":activeFaults.length?"FAULT: "+activeFaults.join(", "):"Room "+scene.multiplayer.room.code+" · Match active";
      if(hint.textContent!==hintText)hint.textContent=hintText;
    } else if(import.meta.env.DEV){
      const roleText="Practice: "+(scene.practiceRole==="rogue"?"Rogue Agent":"Engineer")+" | G role · L outage";
      if(role.textContent!==roleText)role.textContent=roleText;
      const hintText=scene.practiceVentHint || "";
      if(hint.textContent!==hintText)hint.textContent=hintText;
    }
  }

  const missionToggle = hud.querySelector("#hud-mission-toggle");
  const missionContent = hud.querySelector("#hud-mission-content");

  let missionsVisible = true;

  try {
    missionsVisible =
      localStorage.getItem("system-breach-missions-visible") !== "false";
  } catch {}

  function updateMissionVisibility() {
    missionContent.hidden = !missionsVisible;

    missionToggle.textContent = missionsVisible
      ? "Hide missions"
      : "Show missions";

    missionToggle.setAttribute(
      "aria-expanded",
      String(missionsVisible)
    );

    try {
      localStorage.setItem(
        "system-breach-missions-visible",
        String(missionsVisible)
      );
    } catch {}
  }

  missionToggle.onclick = () => {
    missionsVisible = !missionsVisible;
    updateMissionVisibility();
    missionToggle.blur();
  };

  if(scene.multiplayer?.role==="rogue") missionsVisible=true;
  updateMissionVisibility();
  renderTasks();
  update();

  scene.events.on("update", update);

  scene.events.once("shutdown", () => {
    scene.events.off("update", update);
    hud.remove();
    mapOverlay?.remove();
    mapOverlay = null;
  });

  return {
    completeTask, setOnlineState,
    setInteraction,
    setSettingsHandler,
    toggleMap,
    closeMap,
    detectRoom,
    isMapOpen: () => Boolean(mapOverlay)
  };
}