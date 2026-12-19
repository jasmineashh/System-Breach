
import "./menu.css";

// ========================================
// CHARACTER CONFIGURATION
// ========================================

const STORAGE_KEY = "system-breach-character";

const ASSET_PATH =
  "/assets/characters/base/colors/";

export const CHARACTER_COLORS = [
  { id: "cyan", name: "Cyan", hex: "#35bbd4" },
  { id: "red", name: "Red", hex: "#e74c50" },
  { id: "blue", name: "Blue", hex: "#3974e8" },
  { id: "green", name: "Green", hex: "#46bb65" },
  { id: "yellow", name: "Yellow", hex: "#f0cf43" },
  { id: "pink", name: "Pink", hex: "#ec79b8" },
  { id: "purple", name: "Purple", hex: "#9263dc" },
  { id: "orange", name: "Orange", hex: "#f2963d" }
];


export const HATS = [
    "none", "captain", "cowboy", "crown",
    "party", "antenna", "flower", "beanie", "horns"
];

export function hatPath(id) {
    return HATS.includes(id) && id !== "none"
        ? "/assets/characters/accessories/hats/" + id + ".png"
        : null;
}

const DEFAULT_CHARACTER = {
  name: "Player",
  color: "cyan",
  hat: "none"
};

// ========================================
// VALIDATE CHARACTER
// ========================================

function validateCharacter(character) {

  const name =
    typeof character?.name === "string"
      ? character.name.trim().slice(0, 16)
      : DEFAULT_CHARACTER.name;

  const validColor = CHARACTER_COLORS.some(
    color => color.id === character?.color
  );

  return {
    name: name || DEFAULT_CHARACTER.name,

    color: validColor
      ? character.color
      : DEFAULT_CHARACTER.color,
    hat: HATS.includes(character?.hat) ? character.hat : "none"
  };
}

// ========================================
// LOAD SAVED CHARACTER
// ========================================

let authenticatedCharacter = null;

export function setAuthenticatedCharacter(user) {
  authenticatedCharacter = user ? {
    ...validateCharacter({name: user.username, color: user.color, hat: user.hat}),
    name: user.username
  } : null;
}

export function loadCharacter() {
  if (authenticatedCharacter) return { ...authenticatedCharacter };

  try {

    const saved = JSON.parse(
      localStorage.getItem(STORAGE_KEY)
    );

    return validateCharacter(saved);

  } catch {

    return { ...DEFAULT_CHARACTER };

  }
}

// ========================================
// SAVE CHARACTER
// ========================================

export function saveCharacter(character) {

  const validCharacter =
    validateCharacter(character);

  localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify(validCharacter)
  );

  return validCharacter;
}

// ========================================
// CHARACTER IMAGE PATH
// ========================================

export function getCharacterImage(color) {

  const validColor = CHARACTER_COLORS.some(
    item => item.id === color
  );

  const selectedColor = validColor
    ? color
    : DEFAULT_CHARACTER.color;

  return `${ASSET_PATH}astronaut_${selectedColor}.png`;
}

// ========================================
// CREATE CUSTOMIZATION SCREEN
// ========================================

export function createCustomization({
  onSave,
  onClose,
  accountMode = false
} = {}) {

  let character = loadCharacter();

  let selectedColor = character.color;
  let selectedHat = character.hat;

  let previousFocus = null;
  let saving = false;

  const overlay = document.createElement("div");

  overlay.id = "customize-overlay";

  overlay.className = "customize-overlay";

  overlay.hidden = true;

  overlay.innerHTML = `

    <section
      class="customize-panel"
      role="dialog"
      aria-modal="true"
      aria-labelledby="customize-title"
    >

      <!-- HEADER -->

      <header class="customize-header">

        <div class="customize-header-icon">

          <svg
            width="30"
            height="30"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="1.7"
            stroke-linecap="round"
            stroke-linejoin="round"
          >
            <circle cx="12" cy="8" r="4"/>
            <path d="M4 21v-2a8 8 0 0 1 16 0v2"/>
          </svg>

        </div>

        <div class="customize-heading">

          <div class="customize-subtitle">
            CLOUD STATION 01
          </div>

          <h2 id="customize-title">
            CUSTOMIZE CHARACTER
          </h2>

        </div>

        <button
          type="button"
          class="customize-close"
          aria-label="Close customization"
        >
          ✕
        </button>

      </header>


      <!-- CHARACTER CUSTOMIZATION BODY -->

      <div class="customize-body">


        <!-- LEFT SIDE: CHARACTER PREVIEW -->

        <div class="customize-preview">

          <div class="preview-grid"></div>

          <div class="preview-corner top-left"></div>
          <div class="preview-corner top-right"></div>
          <div class="preview-corner bottom-left"></div>
          <div class="preview-corner bottom-right"></div>

          <div class="preview-status">

            <span class="preview-status-dot"></span>

            CHARACTER PREVIEW

          </div>

          <div
            id="customize-preview-name"
            class="customize-preview-name"
          >
            Player
          </div>

          <div class="preview-orbit orbit-a"></div>
          <div class="preview-orbit orbit-b"></div>

          <div class="preview-character-glow"></div>

          <div class="hat-preview-stack"><img
            id="customize-character-image"
            class="customize-character-image"
            src="${getCharacterImage(selectedColor)}"
            alt="Selected astronaut"
            draggable="false"
          />

          <img id="hat-preview" alt="" hidden /></div>
          <div class="preview-platform"></div>

          <div class="preview-role">

            <span class="preview-role-dot"></span>

            CLOUD ENGINEER

          </div>

        </div>


        <!-- RIGHT SIDE: CHARACTER OPTIONS -->

        <div class="customize-options">


          <!-- PLAYER NAME -->

          <div class="customize-section">

            <label
              class="customize-section-label"
              for="customize-player-name"
            >
              PLAYER NAME
            </label>

            <input
              type="text"
              id="customize-player-name"
              class="customize-name-input"
              placeholder="Enter your username"
              maxlength="16"
              autocomplete="off"
              spellcheck="false"
            />

            <div class="customize-name-footer">

              <span>Choose your station identity</span>

              <span id="customize-name-count">
                0 / 16
              </span>

            </div>

          </div>


          <!-- COLOR SELECTION -->

          <div class="customize-section">

            <div class="customize-color-heading">

              <span class="customize-section-label">
                SUIT COLOR
              </span>

              <span id="customize-selected-color">
                CYAN
              </span>

            </div>

            <div
              class="customize-color-grid"
              id="customize-color-grid"
            ></div>

          </div>


          
<div class="customize-section">
    <span class="customize-section-label">
        HEAD ACCESSORIES
    </span>
    <div id="hat-grid" class="hat-grid"></div>
</div>
<!-- INFORMATION -->

          <div class="customize-information">

            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="1.7"
            >
              <circle cx="12" cy="12" r="10"/>
              <path d="M12 11v6"/>
              <path d="M12 7h.01"/>
            </svg>

            <span>
              Your selected character will be used
              when you enter the station.
            </span>

          </div>

        </div>

      </div>


      <!-- FOOTER -->

      <footer class="customize-footer">

        <div
          id="customize-message"
          class="customize-message"
          role="status"
          aria-live="polite"
        >
          CONFIGURE YOUR CHARACTER
        </div>

        <div class="customize-footer-buttons">

          <button
            type="button"
            class="customize-cancel"
          >
            CANCEL
          </button>

          <button
            type="button"
            class="customize-save"
          >

            <svg
              width="19"
              height="19"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
              stroke-linecap="round"
              stroke-linejoin="round"
            >
              <path d="M20 6L9 17l-5-5"/>
            </svg>

            SAVE CHARACTER

          </button>

        </div>

      </footer>

    </section>

  `;

  document.body.appendChild(overlay);

  // ========================================
  // ELEMENT REFERENCES
  // ========================================

  const nameInput = overlay.querySelector(
    "#customize-player-name"
  );

  const nameCount = overlay.querySelector(
    "#customize-name-count"
  );

  const previewName = overlay.querySelector(
    "#customize-preview-name"
  );

  const previewImage = overlay.querySelector(
    "#customize-character-image"
  );

  const selectedColorLabel = overlay.querySelector(
    "#customize-selected-color"
  );

  const colorGrid = overlay.querySelector(
    "#customize-color-grid"
  );

  const message = overlay.querySelector(
    "#customize-message"
  );

  const saveButton = overlay.querySelector(
    ".customize-save"
  );

  const preview = overlay.querySelector(
    ".customize-preview"
  );

  // ========================================
  // ERROR HANDLING
  // ========================================

  previewImage.addEventListener("error", () => {

    if (overlay.hidden) return;

    message.textContent =
      "Character image could not be loaded.";

    message.style.color = "#f87171";

    saveButton.disabled = true;

  });

  previewImage.addEventListener("load", () => {

    if (overlay.hidden) return;

    saveButton.disabled =
      !nameInput.value.trim();

    message.textContent =
      "CONFIGURE YOUR CHARACTER";

    message.style.color = "#91a9bf";

  });

  // ========================================
  // CREATE COLOR OPTIONS
  // ========================================

  
function renderHats() {
    const grid = overlay.querySelector("#hat-grid");
    const image = overlay.querySelector("#hat-preview");

    grid.replaceChildren();

    const path = hatPath(selectedHat);
    image.hidden = !path;

    if (path) image.src = path;
    else image.removeAttribute("src");

    for (const id of HATS) {
        const button = document.createElement("button");

        button.type = "button";
        button.className = "hat-choice";

        button.setAttribute(
            "aria-label",
            id === "none" ? "No hat" : id
        );

        button.setAttribute(
            "aria-pressed",
            String(id === selectedHat)
        );

        if (id === "none") {
            button.textContent = "⊘";
        } else {
            const thumbnail = document.createElement("img");
            thumbnail.src = hatPath(id);
            thumbnail.alt = "";
            thumbnail.draggable = false;
            button.append(thumbnail);
        }

        button.onclick = () => {
            selectedHat = id;
            renderHats();
            grid.querySelector('[aria-pressed="true"]')?.focus();
        };

        grid.append(button);
    }
}

function renderColors() {

    colorGrid.innerHTML = "";

    CHARACTER_COLORS.forEach(color => {

      const button = document.createElement("button");

      button.type = "button";

      button.className =
        "customize-color-button";

      button.dataset.color = color.id;

      button.style.setProperty(
        "--suit-color",
        color.hex
      );

      button.setAttribute(
        "aria-label",
        `Select ${color.name} astronaut`
      );

      button.innerHTML = `

        <div class="color-character-wrapper">

          <img
            src="${getCharacterImage(color.id)}"
            alt="${color.name} astronaut"
            draggable="false"
          />

        </div>

        <span class="color-button-name">
          ${color.name}
        </span>

        <span class="color-selected-check">
          ✓
        </span>

      `;

      button.addEventListener("click", () => {

        selectColor(color.id);

      });

      const thumbnail = button.querySelector("img");

      thumbnail.addEventListener("error", () => {

        button.disabled = true;

        button.title = "Character image unavailable";

      });

      colorGrid.appendChild(button);

    });

    updateColorSelection();
  }

  // ========================================
  // UPDATE COLOR SELECTION
  // ========================================

  function updateColorSelection() {

    colorGrid.querySelectorAll(
      ".customize-color-button"
    ).forEach(button => {

      const active =
        button.dataset.color === selectedColor;

      button.classList.toggle(
        "selected",
        active
      );

      button.setAttribute(
        "aria-pressed",
        String(active)
      );

    });
  }

  // ========================================
  // SELECT CHARACTER COLOR
  // ========================================

  function selectColor(colorId) {

    const color = CHARACTER_COLORS.find(
      item => item.id === colorId
    );

    if (!color) return;

    selectedColor = color.id;

    // Change the large character preview

    previewImage.src =
      getCharacterImage(color.id);

    previewImage.alt =
      `${color.name} astronaut`;

    // Update the color label

    selectedColorLabel.textContent =
      color.name.toUpperCase();

    selectedColorLabel.style.color =
      color.hex;

    // Update the preview glow

    preview.style.setProperty(
      "--selected-color",
      color.hex
    );

    updateColorSelection();

    resetMessage();

    updateNamePreview();

  }

  // ========================================
  // LIVE USERNAME PREVIEW
  // ========================================

  function updateNamePreview() {

    const name = nameInput.value;

    previewName.textContent =
      name.trim() || "Player";

    nameCount.textContent =
      accountMode ? "Account username" : `${name.length} / 16`;

    saveButton.disabled =
      !name.trim() ||
      !previewImage.complete ||
      previewImage.naturalWidth === 0;

  }

  function resetMessage() {

    message.textContent =
      "CONFIGURE YOUR CHARACTER";

    message.style.color =
      "#91a9bf";

  }

  nameInput.addEventListener("input", () => {

    updateNamePreview();

    resetMessage();

  });

  // ========================================
  // SAVE CHARACTER
  // ========================================

  async function handleSave() {
    if (saving) return;

    const name = nameInput.value.trim();

    if (!name) {

      message.textContent =
        "Please enter a player name.";

      message.style.color =
        "#f87171";

      nameInput.focus();

      return;
    }

    if (
      !previewImage.complete ||
      previewImage.naturalWidth === 0
    ) {

      message.textContent =
        "The selected character image is unavailable.";

      message.style.color =
        "#f87171";

      return;
    }

    saving = true;
    saveButton.disabled = true;
    message.textContent = "Saving character…";
    try {
      const selection = {name, color: selectedColor, hat: selectedHat};
      if (accountMode) {
        character = await onSave(selection);
      } else {
        character = saveCharacter(selection);
        await onSave?.({ ...character });
      }
    } catch (error) {

      message.textContent =
        error?.message || "Unable to save character preferences.";

      message.style.color =
        "#f87171";

      return;
    } finally {
      saving = false;
      saveButton.disabled = false;
    }
    close();

  }

  saveButton.addEventListener(
    "click",
    handleSave
  );

  // ========================================
  // OPEN CUSTOMIZATION
  // ========================================

  function open() {

    if (!overlay.hidden) return;

    previousFocus = document.activeElement;

    character = loadCharacter();

    selectedColor = character.color;
    selectedHat = character.hat;
    renderHats();

    nameInput.maxLength = accountMode ? 20 : 16;
    nameInput.readOnly = accountMode;
    nameInput.value = character.name;

    overlay.hidden = false;

    renderColors();

    selectColor(character.color);

    updateNamePreview();

    resetMessage();

    nameInput.focus();

  }

  // ========================================
  // CLOSE CUSTOMIZATION
  // ========================================

  function close() {

    if (overlay.hidden || saving) return;

    overlay.hidden = true;

    previousFocus?.focus();

    if (typeof onClose === "function") {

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

  // ========================================
  // CLOSE AND CANCEL BUTTONS
  // ========================================

  overlay.querySelector(
    ".customize-close"
  ).addEventListener("click", close);

  overlay.querySelector(
    ".customize-cancel"
  ).addEventListener("click", close);

  // Click outside the panel to close

  overlay.addEventListener("click", event => {

    if (event.target === overlay) {

      close();

    }

  });

  // ========================================
  // KEYBOARD CONTROLS
  // ========================================

  function handleKeyboard(event) {

    if (!isOpen()) return;

    // ESC closes customization

    if (event.key === "Escape") {

      event.preventDefault();

      event.stopPropagation();

      close();

      return;
    }

    // ENTER saves the character
    // when typing the username

    if (
      event.key === "Enter" &&
      document.activeElement === nameInput
    ) {

      event.preventDefault();

      if (!saveButton.disabled) {

        handleSave();

      }

      return;
    }

    // Keep keyboard focus inside the dialog

    if (event.key === "Tab") {

      const focusable = [

        ...overlay.querySelectorAll(
          "button:not([disabled]), input:not([disabled])"
        )

      ];

      const first = focusable[0];

      const last =
        focusable[focusable.length - 1];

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

  }

  document.addEventListener(
    "keydown",
    handleKeyboard,
    true
  );

  // ========================================
  // CLEANUP
  // ========================================

  function destroy() {

    document.removeEventListener(
      "keydown",
      handleKeyboard,
      true
    );

    overlay.remove();

  }

  // ========================================
  // PUBLIC CUSTOMIZATION API
  // ========================================

  return {

    element: overlay,

    open,

    close,

    toggle,

    isOpen,

    destroy,

    getCharacter: () => ({ ...character })

  };
}
