
import "./menu.css";

import {
  loadCharacter,
  getCharacterImage,
  hatPath
} from "./customize.js";

// ========================================
// CREATE HOME SCREEN
// ========================================

export function createHome({
  onHost,
  onJoin,
  onCustomize,
  onSettings,
  onHowToPlay,
  onCredits
} = {}) {

  const character = loadCharacter();

  const home = document.createElement("section");

  home.id = "home-screen";
  home.className = "home-screen";

  home.innerHTML = `

    <!-- SPACE BACKGROUND -->

    <div class="home-background">

      <div class="home-nebula"></div>

      <div
        class="home-stars"
        id="home-stars"
      ></div>

      <div class="home-planet">

        <div class="planet-atmosphere"></div>

        <div class="planet-surface"></div>

        <div class="planet-shadow"></div>

      </div>

    </div>


    <!-- TOP STATUS -->

    <div class="home-top-status">

      <span class="home-status-dot"></span>

      <span>STATION TERMINAL</span>

    </div>


    <!-- MAIN MENU CONTENT -->

    <main class="home-content">

      <div class="home-brand">

        <div class="home-station-label">

          <span class="station-label-line"></span>

          CLOUD STATION 01

        </div>

        <h1 class="home-title">

          <span class="title-system">
            SYSTEM
          </span>

          <span class="title-breach">
            BREACH
          </span>

        </h1>

        <p class="home-tagline">

          TRUST NO ONE. PROTECT THE CLOUD.

        </p>

      </div>


      <!-- NAVIGATION BUTTONS -->

      <nav
        class="home-navigation"
        aria-label="Main menu"
      >

        ${createMenuButton(
          "host",
          "HOST GAME",
          "host",
          true
        )}

        ${createMenuButton(
          "join",
          "JOIN GAME",
          "join"
        )}

        ${createMenuButton(
          "customize",
          "CUSTOMIZE CHARACTER",
          "customize"
        )}

        ${createMenuButton(
          "instructions",
          "HOW TO PLAY",
          "help"
        )}

        ${createMenuButton(
          "settings",
          "SETTINGS",
          "settings"
        )}

        ${createMenuButton(
          "credits",
          "CREDITS",
          "credits"
        )}

      </nav>

    </main>


    <!-- FLOATING ASTRONAUT -->

    <div class="home-character-area">

      <div class="character-orbit orbit-one"></div>

      <div class="character-orbit orbit-two"></div>

      <div class="character-glow"></div>

      <div class="home-astronaut-stack">
      <img
        id="home-character-image"
        class="home-astronaut"
        src="${getCharacterImage(character.color)}"
        alt="Cloud Station astronaut"
        draggable="false"
      />

      <img
        id="home-character-hat"
        alt=""
        draggable="false"
        hidden
      />
      </div>

      <div
        class="home-character-label"
        style="
          flex-direction: column;
          gap: 7px;
        "
      >

        <span
          id="home-character-name"
          style="
            font-size: 16px;
            font-weight: 700;
            letter-spacing: 1px;
            color: #e9f8ff;
            max-width: 230px;
            overflow-wrap: anywhere;
            text-align: center;
          "
        ></span>

        <div style="
          display: flex;
          align-items: center;
          gap: 9px;
        ">

          <span class="character-label-dot"></span>

          CLOUD ENGINEER

        </div>

      </div>

    </div>


    <!-- FOOTER -->

    <footer class="home-footer">

      <div class="home-version">

        SYSTEM BREACH

        <span class="footer-separator">
          •
        </span>

        v0.1.0

      </div>

      <div class="home-footer-right">

        CLOUD COMPUTING

        <span class="footer-separator">
          /
        </span>

        AAST

      </div>

    </footer>


    <!-- TEMPORARY NOTIFICATION -->

    <div
      class="home-notification"
      id="home-notification"
      role="status"
      aria-live="polite"
      hidden
    ></div>

  `;

  document.body.appendChild(home);

  // ========================================
  // ELEMENT REFERENCES
  // ========================================

  const characterImage = home.querySelector(
    "#home-character-image"
  );

  const characterName = home.querySelector(
    "#home-character-name"
  );

  // ========================================
  // UPDATE HOME CHARACTER
  // ========================================

  function updateCharacter(
    selectedCharacter = loadCharacter()
  ) {

    characterImage.src = getCharacterImage(
      selectedCharacter.color
    );

    characterImage.alt =
      `${selectedCharacter.color} astronaut`;

    const hatImage = home.querySelector(
        "#home-character-hat"
    );

    const selectedHat = hatPath(
        selectedCharacter.hat
    );

    hatImage.hidden = !selectedHat;

    if (selectedHat) {
        hatImage.src = selectedHat;
    } else {
        hatImage.removeAttribute("src");
    }

    characterName.textContent =
      selectedCharacter.name;

  }

  // Fallback if a character image is missing

  characterImage.addEventListener("error", () => {

    const fallback = getCharacterImage("cyan");

    if (
      characterImage.getAttribute("src") !== fallback
    ) {

      characterImage.src = fallback;

    }

  });

  updateCharacter(character);

  // ========================================
  // GENERATE STARS
  // ========================================

  createStars(
    home.querySelector("#home-stars")
  );

  // ========================================
  // TEMPORARY NOTIFICATIONS
  // ========================================

  let notificationTimer = null;

  function showNotification(message) {

    const notification = home.querySelector(
      "#home-notification"
    );

    notification.textContent = message;

    notification.hidden = false;

    clearTimeout(notificationTimer);

    notificationTimer = setTimeout(() => {

      notification.hidden = true;

    }, 2500);

  }

  // ========================================
  // MENU ACTIONS
  // ========================================

  const actions = {

    host: onHost,

    join: onJoin,

    customize: onCustomize,

    settings: onSettings,

    instructions: onHowToPlay,

    credits: onCredits

  };

  const messages = {

    host: "Host Game — coming soon",

    join: "Join Game — coming soon",

    customize: "Character customization — coming soon",

    settings: "Settings — coming soon",

    instructions: "How to Play — coming soon",

    credits: "Credits — coming soon"

  };

  // ========================================
  // CONNECT NAVIGATION BUTTONS
  // ========================================

  home.querySelectorAll(
    ".home-menu-button"
  ).forEach(button => {

    button.addEventListener("click", () => {

      const action = button.dataset.action;

      const callback = actions[action];

      if (typeof callback === "function") {

        callback();

      } else {

        showNotification(messages[action]);

      }

    });

  });

  // ========================================
  // SCREEN MANAGEMENT
  // ========================================

  function show() {

    // Reload saved character whenever
    // the player returns to the home screen.

    updateCharacter();

    home.hidden = false;

  }

  function hide() {

    home.hidden = true;

  }

  function destroy() {

    clearTimeout(notificationTimer);

    home.remove();

  }

  return {

    element: home,

    show,

    hide,

    destroy,

    updateCharacter,

    showNotification

  };
}

// ========================================
// REUSABLE MENU BUTTON
// ========================================

function createMenuButton(
  action,
  label,
  icon,
  primary = false
) {

  return `

    <button
      type="button"
      class="home-menu-button ${primary ? "primary" : ""}"
      data-action="${action}"
    >

      <span class="menu-button-icon">

        ${getIcon(icon)}

      </span>

      <span class="menu-button-label">

        ${label}

      </span>

      <span class="menu-button-arrow">

        ›

      </span>

    </button>

  `;

}

// ========================================
// ANIMATED STAR FIELD
// ========================================

function createStars(container) {

  const STAR_COUNT = 150;

  const fragment =
    document.createDocumentFragment();

  for (let i = 0; i < STAR_COUNT; i++) {

    const star = document.createElement("span");

    star.className = "home-star";

    const size =
      Math.random() * 2.5 + 0.5;

    const opacity =
      Math.random() * 0.65 + 0.15;

    star.style.left =
      `${Math.random() * 100}%`;

    star.style.top =
      `${Math.random() * 100}%`;

    star.style.width =
      `${size}px`;

    star.style.height =
      `${size}px`;

    star.style.setProperty(
      "--star-opacity",
      opacity
    );

    star.style.animationDelay =
      `${Math.random() * -8}s`;

    star.style.animationDuration =
      `${Math.random() * 4 + 3}s`;

    // Make some stars brighter

    if (i % 12 === 0) {

      star.classList.add("bright-star");

    }

    fragment.appendChild(star);

  }

  container.appendChild(fragment);

}

// ========================================
// MENU SVG ICONS
// ========================================

function getIcon(name) {

  const icons = {

    host: `
      <path d="M12 5v14"/>
      <path d="M5 12h14"/>
      <circle cx="12" cy="12" r="10"/>
    `,

    join: `
      <path d="M15 3h4a2 2 0 0 1 2 2v14
               a2 2 0 0 1-2 2h-4"/>
      <path d="M10 17l5-5-5-5"/>
      <path d="M15 12H3"/>
    `,

    customize: `
      <circle cx="12" cy="8" r="4"/>
      <path d="M4 21v-2a8 8 0 0 1 16 0v2"/>
      <path d="M18 4v6"/>
      <path d="M15 7h6"/>
    `,

    help: `
      <circle cx="12" cy="12" r="10"/>
      <path d="M9.1 9a3 3 0 0 1 5.8 1
               c0 2-3 3-3 3"/>
      <path d="M12 17h.01"/>
    `,

    settings: `
      <circle cx="12" cy="12" r="3"/>
      <path d="
        M12 2v3
        M12 19v3
        M2 12h3
        M19 12h3
        M4.9 4.9l2.1 2.1
        M17 17l2.1 2.1
        M19.1 4.9L17 7
        M7 17l-2.1 2.1
      "/>
      <circle cx="12" cy="12" r="7"/>
    `,

    credits: `
      <path d="M16 21v-2a4 4 0 0 0-4-4H6
               a4 4 0 0 0-4 4v2"/>
      <circle cx="9" cy="7" r="4"/>
      <path d="M22 21v-2a4 4 0 0 0-3-3.9"/>
      <path d="M16 3.1a4 4 0 0 1 0 7.8"/>
    `

  };

  return `
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="1.7"
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true"
    >
      ${icons[name] || ""}
    </svg>
  `;

}
