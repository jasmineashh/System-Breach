import fs from "node:fs";
import assert from "node:assert/strict";

const path = "client/src/ui/customize.js";
const cssPath = "client/src/ui/customize.css";

let code = fs.readFileSync(path, "utf8").replace(/\r\n/g, "\n");
let css = fs.readFileSync(cssPath, "utf8");

assert(!code.includes("export const HATS"), "Hats already installed.");

function replace(oldText, newText) {
    assert(code.includes(oldText), "Expected code not found: " + oldText);
    code = code.replace(oldText, newText);
}

replace('const DEFAULT_CHARACTER = {', `
export const HATS = [
    "none", "captain", "cowboy", "crown",
    "party", "antenna", "flower", "beanie", "horns"
];

export function hatPath(id) {
    return HATS.includes(id) && id !== "none"
        ? "/assets/characters/accessories/hats/" + id + ".png"
        : null;
}

const DEFAULT_CHARACTER = {`);

replace('color: "cyan"\n};',
    'color: "cyan",\n  hat: "none"\n};');

replace(': DEFAULT_CHARACTER.color\n  };',
    ': DEFAULT_CHARACTER.color,\n    hat: HATS.includes(character?.hat) ? character.hat : "none"\n  };');

replace('let selectedColor = character.color;',
    'let selectedColor = character.color;\n  let selectedHat = character.hat;');

replace(
    '<img\n            id="customize-character-image"',
    '<div class="hat-preview-stack"><img\n            id="customize-character-image"'
);

replace(
    '<div class="preview-platform">',
    '<img id="hat-preview" alt="" hidden /></div>\n          <div class="preview-platform">'
);

replace('<!-- INFORMATION -->', `
<div class="customize-section">
    <span class="customize-section-label">
        HEAD ACCESSORIES
    </span>
    <div id="hat-grid" class="hat-grid"></div>
</div>
<!-- INFORMATION -->`);

replace('function renderColors() {', `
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

function renderColors() {`);

replace(
    'color: selectedColor\n',
    'color: selectedColor,\n        hat: selectedHat\n'
);

replace(
    '    selectedColor = character.color;\n',
    '    selectedColor = character.color;\n    selectedHat = character.hat;\n    renderHats();\n'
);

css += `

/* IMAGE-ONLY ACCESSORY CUSTOMIZATION */

.hat-grid {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 9px;
}

.hat-choice {
    position: relative;
    min-width: 0;
    height: 64px;
    padding: 5px;
    display: flex;
    align-items: center;
    justify-content: center;
    background: #142638;
    color: #91a9bf;
    border: 1px solid #344e65;
    border-radius: 9px;
    cursor: pointer;
    font-size: 32px;
    transition: background .2s, border-color .2s;
}

.hat-choice:hover {
    background: #203c50;
    border-color: #79c9e6;
}

.hat-choice[aria-pressed="true"] {
    background: #214454;
    border-color: #35bbd4;
    box-shadow: 0 0 8px #35bbd44a;
}

.hat-choice[aria-pressed="true"]::after {
    content: "✓";
    position: absolute;
    right: 5px;
    bottom: 3px;
    color: #67e8f9;
    font-size: 14px;
}

.hat-choice img {
    width: 100%;
    height: 100%;
    object-fit: contain;
    pointer-events: none;
}

.hat-preview-stack {
    position: relative;
    width: min(65%, 202px);
    margin-top: 10px;
    z-index: 4;
    animation: customizeFloat 4s ease-in-out infinite;
}

.hat-preview-stack .customize-character-image {
    width: 100%;
    max-height: none;
    display: block;
    margin: 0;
    animation: none;
}

#hat-preview {
    position: absolute;
    width: 82%;
    height: auto;
    left: 50%;
    top: -9%;
    transform: translateX(-50%);
    z-index: 6;
    pointer-events: none;
}

#hat-preview[hidden] {
    display: none !important;
}

@media (prefers-reduced-motion: reduce) {
    .hat-preview-stack {
        animation: none;
    }
}
`;

fs.mkdirSync(".git/system-breach-backups", { recursive: true });

fs.copyFileSync(path, ".git/system-breach-backups/customize-before-hats.js");
fs.copyFileSync(cssPath, ".git/system-breach-backups/customize-before-hats.css");

fs.writeFileSync(path, code, "utf8");
fs.writeFileSync(cssPath, css, "utf8");

console.log("Image-only hat customization installed successfully.");
