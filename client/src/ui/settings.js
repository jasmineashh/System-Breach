
const STORAGE_KEY = "system-breach-settings";

// ========================================
// DEFAULT SETTINGS
// ========================================

const DEFAULT_SETTINGS = {
  musicVolume: 70,
  soundVolume: 85,
  menuAnimations: true
};

// ========================================
// LOAD SAVED SETTINGS
// ========================================

export function loadSettings() {
  try {

    const saved = JSON.parse(
      localStorage.getItem(STORAGE_KEY)
    );

    return {
      ...DEFAULT_SETTINGS,
      ...saved
    };

  } catch {

    return { ...DEFAULT_SETTINGS };

  }
}

// ========================================
// SAVE SETTINGS
// ========================================

export function saveSettings(settings) {

  try {

    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify(settings)
    );

  } catch (error) {

    console.warn(
      "Unable to save settings",
      error
    );

  }
}

// ========================================
// APPLY SETTINGS
// ========================================

export function applySettings(settings) {

  document.body.classList.toggle(
    "disable-menu-animations",
    !settings.menuAnimations
  );

}

// ========================================
// CREATE SETTINGS MENU
// ========================================

export function createSettings({
  onClose,
  onChange,
  onBackToMenu,
  isInGame = () => false
} = {}) {

  let settings = loadSettings();

  let activeTab = "audio";

  let confirmationOpen = false;

  let previousFocus = null;

  applySettings(settings);

  // ======================================
  // SETTINGS OVERLAY
  // ======================================

  const overlay = document.createElement("div");

  overlay.id = "settings-overlay";

  overlay.className = "settings-overlay";

  overlay.hidden = true;

  overlay.innerHTML = `

    <section
      class="settings-panel"
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-title"
    >

      <!-- HEADER -->

      <header class="settings-header">

        <div class="settings-header-icon">
          ⚙
        </div>

        <div class="settings-heading">

          <div class="settings-subtitle">
            CLOUD STATION 01
          </div>

          <h2 id="settings-title">
            SYSTEM SETTINGS
          </h2>

        </div>

        <button
          type="button"
          class="settings-close"
          aria-label="Close settings"
        >
          ✕
        </button>

      </header>


      <!-- NAVIGATION TABS -->

      <nav class="settings-tabs">

        <button
          type="button"
          class="settings-tab active"
          data-tab="audio"
        >
          AUDIO
        </button>

        <button
          type="button"
          class="settings-tab"
          data-tab="graphics"
        >
          GRAPHICS
        </button>

        <button
          type="button"
          class="settings-tab"
          data-tab="controls"
        >
          CONTROLS
        </button>

      </nav>


      <!-- DYNAMIC TAB CONTENT -->

      <div class="settings-content"></div>


      <!-- FOOTER -->

      <footer class="settings-footer">

        <div class="settings-saved-message">

          <span class="settings-saved-dot"></span>

          PREFERENCES SAVED AUTOMATICALLY

        </div>

        <div class="settings-footer-buttons">

          <button
            type="button"
            class="settings-reset"
          >
            RESTORE DEFAULTS
          </button>

          <button
            type="button"
            class="settings-done"
          >
            DONE
          </button>

        </div>


        <!-- BACK TO MAIN MENU -->

        <button
          type="button"
          class="settings-back-to-menu"
          style="
            display: flex;
            align-items: center;
            justify-content: center;
            gap: 12px;

            width: 100%;
            margin-top: 12px;
            padding: 14px;

            background: rgba(85, 30, 40, 0.45);

            border: 1px solid #a04b53;
            border-radius: 7px;

            color: #ffaaaa;

            font-family: inherit;
            font-size: 12px;
            font-weight: bold;
            letter-spacing: 1.2px;

            cursor: pointer;
          "
        >

          <svg
            width="19"
            height="19"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="1.8"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
          >
            <path d="M10 17l5-5-5-5"/>
            <path d="M15 12H3"/>
            <path d="M15 3h4a2 2 0 0 1 2 2v14
                     a2 2 0 0 1-2 2h-4"/>
          </svg>

          BACK TO MAIN MENU

        </button>

      </footer>

    </section>


    <!-- LEAVE GAME CONFIRMATION -->

    <div
      class="settings-confirmation"
      hidden
      style="
        position: absolute;
        inset: 0;

        align-items: center;
        justify-content: center;

        padding: 20px;

        background: rgba(3, 9, 18, 0.85);

        backdrop-filter: blur(8px);

        z-index: 10;
      "
    >

      <section
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="leave-game-title"
        aria-describedby="leave-game-description"
        style="
          width: min(430px, 90vw);

          padding: 30px;

          background:
            linear-gradient(
              145deg,
              #18293d,
              #0c1727
            );

          border: 1px solid #a04b53;
          border-radius: 16px;

          box-shadow:
            0 20px 80px #0008;

          text-align: center;
          box-sizing: border-box;
        "
      >

        <div style="
          display: flex;
          align-items: center;
          justify-content: center;

          width: 65px;
          height: 65px;

          margin: 0 auto 20px;

          background: rgba(130, 45, 55, 0.25);

          border: 1px solid #a04b53;
          border-radius: 14px;

          color: #f87171;
        ">

          <svg
            width="32"
            height="32"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="1.8"
            stroke-linecap="round"
            stroke-linejoin="round"
          >
            <path d="M10 17l5-5-5-5"/>
            <path d="M15 12H3"/>
            <path d="M15 3h4a2 2 0 0 1 2 2v14
                     a2 2 0 0 1-2 2h-4"/>
          </svg>

        </div>

        <div style="
          color: #f87171;

          font-size: 10px;
          font-weight: bold;

          letter-spacing: 3px;

          margin-bottom: 10px;
        ">
          EXIT CURRENT SESSION
        </div>

        <h2
          id="leave-game-title"
          style="
            margin: 0 0 15px;

            color: #e9f8ff;

            font-size: 28px;
            font-weight: 800;

            letter-spacing: 1px;
          "
        >
          LEAVE GAME?
        </h2>

        <p
          id="leave-game-description"
          style="
            color: #a5b9c9;

            font-size: 14px;
            line-height: 1.7;

            margin-bottom: 25px;
          "
        >
          Are you sure you want to return
          to the main menu?

          Your current game progress will be lost.
        </p>

        <div style="
          display: flex;
          gap: 12px;
        ">

          <button
            type="button"
            id="cancel-leave-game"
            style="
              flex: 1;

              padding: 14px 10px;

              background: #253d53;

              border: 1px solid #60788c;
              border-radius: 7px;

              color: #e9f8ff;

              font-family: inherit;
              font-size: 12px;
              font-weight: bold;

              letter-spacing: 1px;

              cursor: pointer;
            "
          >
            CANCEL
          </button>

          <button
            type="button"
            id="confirm-leave-game"
            style="
              flex: 1;

              padding: 14px 10px;

              background: #69303a;

              border: 1px solid #ef6262;
              border-radius: 7px;

              color: #ffffff;

              font-family: inherit;
              font-size: 12px;
              font-weight: bold;

              letter-spacing: 1px;

              cursor: pointer;
            "
          >
            LEAVE GAME
          </button>

        </div>

      </section>

    </div>

  `;

  document.body.appendChild(overlay);

  // ======================================
  // ELEMENT REFERENCES
  // ======================================

  const content = overlay.querySelector(
    ".settings-content"
  );

  const settingsPanel = overlay.querySelector(
    ".settings-panel"
  );

  const confirmation = overlay.querySelector(
    ".settings-confirmation"
  );

  const backButton = overlay.querySelector(
    ".settings-back-to-menu"
  );

  // ======================================
  // UPDATE PREFERENCES
  // ======================================

  function updateSetting(key, value) {

    settings[key] = value;

    saveSettings(settings);

    applySettings(settings);

    if (typeof onChange === "function") {

      onChange({ ...settings });

    }
  }

  // ======================================
  // AUDIO TAB
  // ======================================

  function renderAudio() {

    content.innerHTML = `

      <div class="settings-section-label">
        AUDIO PREFERENCES
      </div>


      <!-- MUSIC VOLUME -->

      <div class="settings-option">

        <div class="settings-option-header">

          <div>

            <div class="settings-option-title">
              Background Music
            </div>

            <div class="settings-option-description">
              Space station ambience
            </div>

          </div>

          <span
            class="settings-value"
            id="music-value"
          >
            ${settings.musicVolume}%
          </span>

        </div>

        <input
          type="range"
          class="settings-slider"
          id="music-volume"
          aria-label="Background music volume"
          min="0"
          max="100"
          value="${settings.musicVolume}"
        />

      </div>


      <!-- SOUND EFFECTS -->

      <div class="settings-option">

        <div class="settings-option-header">

          <div>

            <div class="settings-option-title">
              Sound Effects
            </div>

            <div class="settings-option-description">
              Interactions, alerts and footsteps
            </div>

          </div>

          <span
            class="settings-value"
            id="sound-value"
          >
            ${settings.soundVolume}%
          </span>

        </div>

        <input
          type="range"
          class="settings-slider"
          id="sound-volume"
          aria-label="Sound effects volume"
          min="0"
          max="100"
          value="${settings.soundVolume}"
        />

      </div>


      <div class="settings-information">

        Audio preferences are saved and will be
        applied when game audio is integrated.

      </div>

    `;

    const musicSlider = content.querySelector(
      "#music-volume"
    );

    const soundSlider = content.querySelector(
      "#sound-volume"
    );

    musicSlider.addEventListener("input", () => {

      const value = Number(musicSlider.value);

      content.querySelector(
        "#music-value"
      ).textContent = `${value}%`;

      updateSetting("musicVolume", value);

    });

    soundSlider.addEventListener("input", () => {

      const value = Number(soundSlider.value);

      content.querySelector(
        "#sound-value"
      ).textContent = `${value}%`;

      updateSetting("soundVolume", value);

    });
  }

  // ======================================
  // GRAPHICS TAB
  // ======================================

  function renderGraphics() {

    content.innerHTML = `

      <div class="settings-section-label">
        DISPLAY PREFERENCES
      </div>


      <!-- FULLSCREEN -->

      <div class="settings-option">

        <div class="settings-option-header">

          <div>

            <div class="settings-option-title">
              Fullscreen Mode
            </div>

            <div class="settings-option-description">
              Immersive gaming experience
            </div>

          </div>

          <label class="settings-switch">

            <input
              type="checkbox"
              id="fullscreen-toggle"
              aria-label="Fullscreen mode"
              ${document.fullscreenElement ? "checked" : ""}
            />

            <span class="settings-switch-track">
            </span>

          </label>

        </div>

      </div>


      <!-- MENU ANIMATIONS -->

      <div class="settings-option">

        <div class="settings-option-header">

          <div>

            <div class="settings-option-title">
              Menu Animations
            </div>

            <div class="settings-option-description">
              Floating astronaut and animated stars
            </div>

          </div>

          <label class="settings-switch">

            <input
              type="checkbox"
              id="animations-toggle"
              aria-label="Menu animations"
              ${settings.menuAnimations ? "checked" : ""}
            />

            <span class="settings-switch-track">
            </span>

          </label>

        </div>

      </div>


      <div
        class="settings-information"
        id="graphics-message"
        role="status"
      >
        Customize your station experience.
      </div>

    `;

    const fullscreenToggle = content.querySelector(
      "#fullscreen-toggle"
    );

    fullscreenToggle.addEventListener(
      "change",
      async () => {

        try {

          if (
            fullscreenToggle.checked &&
            !document.fullscreenElement
          ) {

            await document.documentElement
              .requestFullscreen();

          } else if (
            !fullscreenToggle.checked &&
            document.fullscreenElement
          ) {

            await document.exitFullscreen();

          }

        } catch (error) {

          const message = content.querySelector(
            "#graphics-message"
          );

          if (message) {

            message.textContent =
              "Fullscreen is unavailable in this browser.";

          }

          console.warn(error);

        }

        fullscreenToggle.checked =
          Boolean(document.fullscreenElement);

      }
    );

    content.querySelector(
      "#animations-toggle"
    ).addEventListener("change", event => {

      updateSetting(
        "menuAnimations",
        event.target.checked
      );

    });
  }

  // ======================================
  // CONTROLS TAB
  // ======================================

  function renderControls() {

    const controls = [

      {
        name: "Move Character",
        keys: ["W", "A", "S", "D"]
      },

      {
        name: "Alternative Movement",
        keys: ["↑", "←", "↓", "→"]
      },

      {
        name: "Interact (planned)",
        keys: ["E"]
      },

      {
        name: "Station Map",
        keys: ["M"]
      },

      {
        name: "Game Menu",
        keys: ["ESC"]
      }

    ];

    content.innerHTML = `

      <div class="settings-section-label">
        KEYBOARD CONTROLS
      </div>

      <div class="settings-controls-list">

        ${controls.map(control => `

          <div class="settings-control-row">

            <span>
              ${control.name}
            </span>

            <div class="settings-control-keys">

              ${control.keys.map(key => `

                <kbd>${key}</kbd>

              `).join("")}

            </div>

          </div>

        `).join("")}

      </div>

      <div class="settings-information">

        Use your keyboard to explore the station
        and interact with cloud infrastructure.

      </div>

    `;
  }

  // ======================================
  // SWITCH BETWEEN TABS
  // ======================================

  function renderTab() {

    overlay.querySelectorAll(
      ".settings-tab"
    ).forEach(button => {

      const active =
        button.dataset.tab === activeTab;

      button.classList.toggle(
        "active",
        active
      );

      button.setAttribute(
        "aria-pressed",
        String(active)
      );

    });

    if (activeTab === "audio") {

      renderAudio();

    } else if (activeTab === "graphics") {

      renderGraphics();

    } else if (activeTab === "controls") {

      renderControls();

    }
  }

  overlay.querySelectorAll(
    ".settings-tab"
  ).forEach(button => {

    button.addEventListener("click", () => {

      activeTab = button.dataset.tab;

      renderTab();

    });

  });

  // ======================================
  // RESTORE DEFAULT SETTINGS
  // ======================================

  async function resetSettings() {

    settings = { ...DEFAULT_SETTINGS };

    saveSettings(settings);

    applySettings(settings);

    if (document.fullscreenElement) {

      try {

        await document.exitFullscreen();

      } catch (error) {

        console.warn(error);

      }
    }

    if (typeof onChange === "function") {

      onChange({ ...settings });

    }

    renderTab();
  }

  overlay.querySelector(
    ".settings-reset"
  ).addEventListener(
    "click",
    resetSettings
  );

  // ======================================
  // LEAVE GAME CONFIRMATION
  // ======================================

  function showConfirmation() {

    confirmationOpen = true;

    confirmation.hidden = false;

    confirmation.style.display = "flex";

    settingsPanel.inert = true;

    overlay.querySelector(
      "#cancel-leave-game"
    ).focus();

  }

  function hideConfirmation(
    restoreFocus = true
  ) {

    confirmationOpen = false;

    confirmation.hidden = true;

    confirmation.style.display = "none";

    settingsPanel.inert = false;

    if (restoreFocus) {

      backButton.focus();

    }
  }

  // ======================================
  // RETURN TO MAIN MENU
  // ======================================

  function returnToMainMenu() {

    hideConfirmation(false);

    // Close settings without resuming gameplay
    close({
      notify: false,
      restoreFocus: false
    });

    if (typeof onBackToMenu === "function") {

      onBackToMenu();

    }
  }

  backButton.addEventListener("click", () => {

    if (isInGame()) {

      // Warn before leaving gameplay
      showConfirmation();

    } else {

      // Already outside gameplay
      if (typeof onBackToMenu === "function") {

        returnToMainMenu();

      } else {

        close();

      }
    }
  });

  overlay.querySelector(
    "#cancel-leave-game"
  ).addEventListener("click", () => {

    hideConfirmation();

  });

  overlay.querySelector(
    "#confirm-leave-game"
  ).addEventListener("click", () => {

    returnToMainMenu();

  });

  // Back button hover effects

  backButton.addEventListener(
    "mouseenter",
    () => {

      backButton.style.background =
        "rgba(130, 45, 55, 0.55)";

      backButton.style.borderColor =
        "#ef6262";

    }
  );

  backButton.addEventListener(
    "mouseleave",
    () => {

      backButton.style.background =
        "rgba(85, 30, 40, 0.45)";

      backButton.style.borderColor =
        "#a04b53";

    }
  );

  // ======================================
  // OPEN SETTINGS
  // ======================================

  function open() {

    if (!overlay.hidden) return;

    previousFocus = document.activeElement;

    settings = loadSettings();

    activeTab = "audio";

    hideConfirmation(false);

    renderTab();

    overlay.hidden = false;

    overlay.querySelector(
      ".settings-close"
    ).focus();

  }

  // ======================================
  // CLOSE SETTINGS
  // ======================================

  function close({
    notify = true,
    restoreFocus = true
  } = {}) {

    if (overlay.hidden) return;

    hideConfirmation(false);

    overlay.hidden = true;

    if (restoreFocus) {

      previousFocus?.focus();

    }

    if (
      notify &&
      typeof onClose === "function"
    ) {

      onClose();

    }
  }

  function isOpen() {

    return !overlay.hidden;

  }

  function toggle() {

    if (isOpen()) {

      close();

    } else {

      open();

    }
  }

  // ======================================
  // CLOSE BUTTONS
  // ======================================

  overlay.querySelector(
    ".settings-close"
  ).addEventListener("click", () => {

    close();

  });

  overlay.querySelector(
    ".settings-done"
  ).addEventListener("click", () => {

    close();

  });

  // Click outside settings to close

  overlay.addEventListener("click", event => {

    if (
      event.target === overlay &&
      !confirmationOpen
    ) {

      close();

    }
  });

  // ======================================
  // KEYBOARD EVENTS
  // ======================================

  function handleKeyboard(event) {

    if (!isOpen()) return;

    // ESC closes the confirmation first

    if (event.key === "Escape") {

      event.preventDefault();

      event.stopPropagation();

      if (confirmationOpen) {

        hideConfirmation();

      } else {

        close();

      }

      return;
    }

    // Keep keyboard focus inside
    // the currently active dialog

    if (event.key === "Tab") {

      const activeDialog = confirmationOpen
        ? confirmation
        : settingsPanel;

      const focusable = [

        ...activeDialog.querySelectorAll(
          "button:not([disabled]), input:not([disabled])"
        )

      ];

      const first = focusable[0];

      const last =
        focusable[focusable.length - 1];

      if (
        !activeDialog.contains(
          document.activeElement
        )
      ) {

        event.preventDefault();

        first?.focus();

      } else if (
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

    // Prevent gameplay keyboard shortcuts
    // while the settings dialog is open.

    event.stopPropagation();

  }

  // ======================================
  // FULLSCREEN STATE
  // ======================================

  function handleFullscreenChange() {

    const fullscreenToggle =
      content.querySelector(
        "#fullscreen-toggle"
      );

    if (fullscreenToggle) {

      fullscreenToggle.checked =
        Boolean(document.fullscreenElement);

    }
  }

  document.addEventListener(
    "keydown",
    handleKeyboard,
    true
  );

  document.addEventListener(
    "fullscreenchange",
    handleFullscreenChange
  );

  // ======================================
  // CLEANUP
  // ======================================

  function destroy() {

    document.removeEventListener(
      "keydown",
      handleKeyboard,
      true
    );

    document.removeEventListener(
      "fullscreenchange",
      handleFullscreenChange
    );

    overlay.remove();

  }

  // ======================================
  // INITIAL RENDER
  // ======================================

  renderTab();

  // ======================================
  // PUBLIC SETTINGS API
  // ======================================

  return {

    element: overlay,

    open,

    close,

    toggle,

    isOpen,

    destroy,

    getSettings: () => ({ ...settings })

  };
}
