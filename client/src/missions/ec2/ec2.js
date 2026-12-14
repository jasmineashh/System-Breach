
import "./ec2.css";

import {
  SERVER_COUNT,
  SERVER_STATUS,
  createMissionState,
  startBoot,
  updateBoot,
  cancelBoot,
  getRestoredCount,
  getMissionProgress,
  isMissionComplete,
  cancelMission,
  createMissionResponse
} from "./ec2Logic.js";

// ========================================
// EC2 MISSION — USER INTERFACE
// System Breach | Cloud Station 01
// ========================================

export function createMission({
  container,
  challenge,
  onSubmit,
  onCancel
}) {

  const state = createMissionState(challenge);

  let activeServerId = null;
  let bootStartTime = 0;
  let animationFrame = null;
  let successTimer = null;

  let destroyed = false;
  let submitting = false;
  let completed = false;

  const previousFocus = document.activeElement;

  const listeners = [];
  const serverCards = new Map();

  // ========================================
  // CREATE MISSION OVERLAY
  // ========================================

  const overlay = document.createElement("div");

  overlay.className = "ec2-overlay";

  overlay.innerHTML = `

    <section
      class="ec2-panel"
      role="dialog"
      aria-modal="true"
      aria-label="EC2 Server Restoration"
    >

      <!-- HEADER -->

      <header class="ec2-header">

        <div class="ec2-header-icon">

          <svg
            viewBox="0 0 24 24"
            width="32"
            height="32"
            fill="none"
            stroke="currentColor"
            stroke-width="1.7"
          >
            <rect x="3" y="3"
                  width="18" height="7" rx="2"/>

            <rect x="3" y="14"
                  width="18" height="7" rx="2"/>

            <path d="M7 6.5h.01 M7 17.5h.01"/>

            <path d="M12 6.5h5 M12 17.5h5"/>
          </svg>

        </div>

        <div class="ec2-heading">

          <div class="ec2-subtitle">
            CLOUD STATION 01 / EC2
          </div>

          <h2>RESTORE SERVERS</h2>

        </div>

        <button
          type="button"
          class="ec2-close"
          aria-label="Cancel mission"
        >
          ✕
        </button>

      </header>


      <!-- INSTRUCTIONS -->

      <div class="ec2-instructions">

        <span class="ec2-warning-icon">!</span>

        <div>

          <strong>COMPUTE CAPACITY DEGRADED</strong>

          <p>
            Six EC2 instances are offline.
            Hold each restart button until
            the instance is fully operational.
          </p>

        </div>

      </div>


      <!-- OVERALL PROGRESS -->

      <div class="ec2-overall-progress">

        <div class="ec2-progress-heading">

          <span>INSTANCE RECOVERY</span>

          <strong class="ec2-recovery-count">
            0 / 6 ONLINE
          </strong>

        </div>

        <div
          class="ec2-progress-track"
          role="progressbar"
          aria-label="Instance recovery"
          aria-valuemin="0"
          aria-valuemax="100"
          aria-valuenow="0"
        >

          <div class="ec2-progress-fill"></div>

        </div>

      </div>


      <!-- SERVER GRID -->

      <div class="ec2-server-grid"></div>


      <!-- FOOTER -->

      <footer class="ec2-footer">

        <div
          class="ec2-status-message"
          role="status"
          aria-live="polite"
        >
          Awaiting server restoration...
        </div>

        <button
          type="button"
          class="ec2-cancel"
        >
          CANCEL MISSION
        </button>

      </footer>


      <!-- SUCCESS SCREEN -->

      <div
        class="ec2-success-screen"
        role="status"
        hidden
      >

        <div class="ec2-success-icon">✓</div>

        <h2>MISSION COMPLETE</h2>

        <p>All six EC2 instances operational.</p>

        <div class="ec2-success-label">
          COMPUTE CAPACITY RESTORED
        </div>

      </div>

    </section>

  `;

  container.appendChild(overlay);

  // ========================================
  // ELEMENT REFERENCES
  // ========================================

  const grid = overlay.querySelector(
    ".ec2-server-grid"
  );

  const recoveryCount = overlay.querySelector(
    ".ec2-recovery-count"
  );

  const progressTrack = overlay.querySelector(
    ".ec2-progress-track"
  );

  const progressFill = overlay.querySelector(
    ".ec2-progress-fill"
  );

  const statusMessage = overlay.querySelector(
    ".ec2-status-message"
  );

  const successScreen = overlay.querySelector(
    ".ec2-success-screen"
  );

  const closeButton = overlay.querySelector(
    ".ec2-close"
  );

  const cancelButton = overlay.querySelector(
    ".ec2-cancel"
  );

  // ========================================
  // TRACK EVENT LISTENERS
  // ========================================

  function listen(target, event, handler, options) {

    target.addEventListener(
      event,
      handler,
      options
    );

    listeners.push(() => {

      target.removeEventListener(
        event,
        handler,
        options
      );

    });

  }

  // ========================================
  // CREATE SERVER GRAPHIC
  // ========================================

  function createServerGraphic() {

    return `

      <svg
        class="ec2-server-graphic"
        viewBox="0 0 120 125"
        aria-hidden="true"
      >

        <rect
          x="15" y="5"
          width="90" height="115"
          rx="8"
          fill="#23374b"
          stroke="#60788c"
          stroke-width="2"
        />

        ${[0, 1, 2].map(index => `

          <rect
            x="23"
            y="${15 + index * 32}"
            width="74"
            height="26"
            rx="4"
            fill="#0a1524"
            stroke="#42627d"
          />

          <circle
            class="ec2-server-light"
            cx="34"
            cy="${28 + index * 32}"
            r="4"
          />

          ${[0, 1, 2, 3, 4].map(vent => `

            <rect
              class="ec2-server-vent"
              x="${49 + vent * 8}"
              y="${22 + index * 32}"
              width="4"
              height="12"
              rx="1"
            />

          `).join("")}

        `).join("")}

      </svg>

    `;

  }

  // ========================================
  // CREATE INDIVIDUAL SERVER CARDS
  // ========================================

  function renderServers() {

    state.servers.forEach((server, index) => {

      const card = document.createElement("article");

      card.className = "ec2-server-card";

      card.dataset.status = SERVER_STATUS.OFFLINE;

      card.innerHTML = `

        <div class="ec2-server-card-header">

          <span class="ec2-server-name"></span>

          <span class="ec2-server-number">
            #${String(index + 1).padStart(2, "0")}
          </span>

        </div>

        <div class="ec2-server-visual">

          ${createServerGraphic()}

        </div>

        <div class="ec2-server-status">

          <span class="ec2-status-dot"></span>

          <span class="ec2-server-status-text">
            OFFLINE
          </span>

        </div>

        <div class="ec2-boot-progress">

          <div class="ec2-boot-progress-fill"></div>

        </div>

        <div class="ec2-boot-percentage">
          0%
        </div>

        <button
          type="button"
          class="ec2-restart-button"
        >

          <svg
            width="17"
            height="17"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
            aria-hidden="true"
          >
            <path d="M12 2v10"/>
            <path d="M6 5a9 9 0 1 0 12 0"/>
          </svg>

          <span>HOLD TO RESTART</span>

        </button>

      `;

      card.querySelector(
        ".ec2-server-name"
      ).textContent = server.name;

      const button = card.querySelector(
        ".ec2-restart-button"
      );

      button.setAttribute(
        "aria-label",
        `Hold to restart ${server.name}`
      );

      serverCards.set(server.id, {

        card,

        button,

        buttonText: button.querySelector("span"),

        statusText: card.querySelector(
          ".ec2-server-status-text"
        ),

        progress: card.querySelector(
          ".ec2-boot-progress-fill"
        ),

        percentage: card.querySelector(
          ".ec2-boot-percentage"
        )

      });

      // Mouse and touchscreen interaction

      listen(button, "pointerdown", event => {

        if (event.button !== 0) return;

        event.preventDefault();

        button.focus();

        if (beginBoot(server.id)) {

          button.setPointerCapture(event.pointerId);

        }

      });

      listen(button, "pointerup", () => {

        stopBoot(server.id);

      });

      listen(button, "pointercancel", () => {

        stopBoot(server.id);

      });

      listen(button, "lostpointercapture", () => {

        stopBoot(server.id);

      });

      // Keyboard interaction

      listen(button, "keydown", event => {

        if (
          event.key !== " " &&
          event.key !== "Enter"
        ) {
          return;
        }

        event.preventDefault();
        event.stopPropagation();

        if (!event.repeat) {

          beginBoot(server.id);

        }

      });

      listen(button, "keyup", event => {

        if (
          event.key !== " " &&
          event.key !== "Enter"
        ) {
          return;
        }

        event.preventDefault();

        stopBoot(server.id);

      });

      listen(button, "blur", () => {

        stopBoot(server.id);

      });

      listen(button, "contextmenu", event => {

        event.preventDefault();

      });

      grid.appendChild(card);

    });

  }

  // ========================================
  // UPDATE SERVER CARDS
  // ========================================

  function updateInterface() {

    if (destroyed) return;

    state.servers.forEach(server => {

      const elements = serverCards.get(server.id);

      if (!elements) return;

      elements.card.dataset.status = server.status;

      elements.progress.style.width =
        `${server.progress}%`;

      elements.percentage.textContent =
        `${Math.floor(server.progress)}%`;

      switch (server.status) {

        case SERVER_STATUS.OFFLINE:

          elements.statusText.textContent =
            "OFFLINE";

          elements.buttonText.textContent =
            "HOLD TO RESTART";

          break;

        case SERVER_STATUS.BOOTING:

          elements.statusText.textContent =
            "BOOTING";

          elements.buttonText.textContent =
            "KEEP HOLDING...";

          break;

        case SERVER_STATUS.RUNNING:

          elements.statusText.textContent =
            "RUNNING";

          elements.buttonText.textContent =
            "RESTORED";

          break;

      }

      elements.button.disabled =

        submitting ||

        completed ||

        server.status === SERVER_STATUS.RUNNING ||

        (
          activeServerId !== null &&
          activeServerId !== server.id
        );

    });

    const restored = getRestoredCount(state);

    const progress = getMissionProgress(state);

    recoveryCount.textContent =
      `${restored} / ${SERVER_COUNT} ONLINE`;

    progressFill.style.width =
      `${progress}%`;

    progressTrack.setAttribute(
      "aria-valuenow",
      String(progress)
    );

  }

  // ========================================
  // START HOLDING RESTART BUTTON
  // ========================================

  function beginBoot(serverId) {

    if (
      destroyed ||
      submitting ||
      completed ||
      activeServerId !== null
    ) {
      return false;
    }

    if (!startBoot(state, serverId)) {

      return false;

    }

    activeServerId = serverId;

    bootStartTime = performance.now();

    statusMessage.textContent =
      "Initializing EC2 instance... Keep holding.";

    updateInterface();

    animationFrame = requestAnimationFrame(
      bootLoop
    );

    return true;

  }

  // ========================================
  // BOOT ANIMATION LOOP
  // ========================================

  function bootLoop(now) {

    animationFrame = null;

    if (
      destroyed ||
      activeServerId === null
    ) {
      return;
    }

    const serverId = activeServerId;

    const elapsed = now - bootStartTime;

    updateBoot(
      state,
      serverId,
      elapsed
    );

    const server = state.servers.find(
      item => item.id === serverId
    );

    if (server.status === SERVER_STATUS.RUNNING) {

      activeServerId = null;

      statusMessage.textContent =
        `${server.name} restored successfully.`;

      updateInterface();

      if (isMissionComplete(state)) {

        submitMission();

      } else {

        // Move keyboard focus to the next
        // unfinished instance.

        const nextServer = state.servers.find(
          item => item.status === SERVER_STATUS.OFFLINE
        );

        serverCards.get(
          nextServer?.id
        )?.button.focus();

      }

      return;

    }

    updateInterface();

    animationFrame = requestAnimationFrame(
      bootLoop
    );

  }

  // ========================================
  // RELEASE RESTART BUTTON
  // ========================================

  function stopBoot(serverId) {

    if (
      destroyed ||
      activeServerId !== serverId
    ) {
      return;
    }

    if (animationFrame !== null) {

      cancelAnimationFrame(animationFrame);

      animationFrame = null;

    }

    cancelBoot(state, serverId);

    activeServerId = null;

    statusMessage.textContent =
      "Restart interrupted. Hold until 100%.";

    updateInterface();

  }

  // ========================================
  // SUBMIT COMPLETED MISSION
  // ========================================

  async function submitMission() {

    if (
      destroyed ||
      submitting ||
      completed
    ) {
      return;
    }

    const submission = createMissionResponse(
      state
    );

    if (!submission) return;

    submitting = true;

    statusMessage.textContent =
      "Validating instance recovery...";

    updateInterface();

    try {

      // The host must validate this response.
      // The mission cannot award itself completion.

      const result = await onSubmit(submission);

      if (destroyed) return;

      if (result?.success === true) {

        completed = true;

        submitting = false;

        showSuccess();

      } else {

        resetForRetry(
          result?.message ||
          "Recovery validation failed. Try again."
        );

      }

    } catch (error) {

      if (destroyed) return;

      resetForRetry(
        "Unable to validate recovery. Try again."
      );

    }

  }

  // ========================================
  // RETRY FAILED MISSION
  // ========================================

  function resetForRetry(message) {

    submitting = false;

    activeServerId = null;

    state.restoredOrder.length = 0;

    state.servers.forEach(server => {

      server.status = SERVER_STATUS.OFFLINE;

      server.progress = 0;

    });

    statusMessage.textContent = message;

    updateInterface();

    serverCards.get(
      state.servers[0].id
    )?.button.focus();

  }

  // ========================================
  // SHOW SUCCESS SCREEN
  // ========================================

  function showSuccess() {

    successScreen.hidden = false;

    closeButton.disabled = true;

    cancelButton.disabled = true;

    updateInterface();

    successTimer = setTimeout(() => {

      destroy();

    }, 1200);

  }

  // ========================================
  // CANCEL MISSION
  // ========================================

  function handleCancel() {

    if (
      destroyed ||
      completed ||
      submitting
    ) {
      return;
    }

    if (activeServerId !== null) {

      stopBoot(activeServerId);

    }

    cancelMission(state);

    destroy();

    onCancel?.({

      missionId: state.missionId,

      challengeId: state.challengeId

    });

  }

  listen(closeButton, "click", handleCancel);

  listen(cancelButton, "click", handleCancel);

  // ========================================
  // KEYBOARD ACCESSIBILITY
  // ========================================

  listen(overlay, "keydown", event => {

    if (event.key === "Escape") {

      event.preventDefault();
      event.stopPropagation();

      handleCancel();

      return;

    }

    // Keep keyboard focus inside the mission.

    if (event.key === "Tab") {

      const focusable = Array.from(
        overlay.querySelectorAll(
          "button:not([disabled])"
        )
      );

      const first = focusable[0];

      const last = focusable[
        focusable.length - 1
      ];

      if (
        event.shiftKey &&
        document.activeElement === first
      ) {

        event.preventDefault();

        last?.focus();

      } else if (
        !event.shiftKey &&
        document.activeElement === last
      ) {

        event.preventDefault();

        first?.focus();

      }

    }

  });

  // Cancel a held restart if the browser
  // loses focus or becomes hidden.

  listen(window, "blur", () => {

    if (activeServerId !== null) {

      stopBoot(activeServerId);

    }

  });

  listen(document, "visibilitychange", () => {

    if (
      document.hidden &&
      activeServerId !== null
    ) {

      stopBoot(activeServerId);

    }

  });

  // ========================================
  // CLEANUP
  // ========================================

  function destroy() {

    if (destroyed) return;

    destroyed = true;

    if (animationFrame !== null) {

      cancelAnimationFrame(animationFrame);

    }

    if (successTimer !== null) {

      clearTimeout(successTimer);

    }

    listeners.forEach(remove => remove());

    listeners.length = 0;

    serverCards.clear();

    overlay.remove();

    if (previousFocus?.isConnected) {

      previousFocus.focus();

    }

  }

  // ========================================
  // INITIALIZE MISSION
  // ========================================

  renderServers();

  updateInterface();

  closeButton.focus();

  // Public mission API

  return {

    destroy

  };

}
