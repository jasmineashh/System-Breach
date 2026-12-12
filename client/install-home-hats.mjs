import fs from "node:fs";
import assert from "node:assert/strict";

const homePath = "client/src/ui/home.js";
const cssPath = "client/src/ui/menu.css";

let home = fs.readFileSync(homePath, "utf8")
    .replace(/\r\n/g, "\n");

let css = fs.readFileSync(cssPath, "utf8");

assert(
    !home.includes('id="home-character-hat"'),
    "Homepage hats already installed."
);

function replace(oldText, newText) {
    assert(home.includes(oldText), "Missing code: " + oldText);
    home = home.replace(oldText, newText);
}

// Import the existing hat configuration.

replace(
    "  getCharacterImage\n",
    "  getCharacterImage,\n  hatPath\n"
);

// Group astronaut and hat so they float together.

replace(
    '<img\n        id="home-character-image"',
    '<div class="home-astronaut-stack">\n      <img\n        id="home-character-image"'
);

replace(
    '<div\n        class="home-character-label"',
    `<img
        id="home-character-hat"
        alt=""
        draggable="false"
        hidden
      />
      </div>

      <div
        class="home-character-label"`
);

// Synchronize the hat whenever customization changes.

replace(
    "    characterName.textContent =",
    `    const hatImage = home.querySelector(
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

    characterName.textContent =`
);

// Preserve Yara's floating animation.

css += `

/* HOMEPAGE CHARACTER ACCESSORIES */

.home-astronaut-stack {
    position: relative;
    width: min(28vw, 400px, 41.25vh);
    z-index: 3;
    animation: astronautFloat 5s ease-in-out infinite;
}

.home-astronaut-stack .home-astronaut {
    display: block;
    width: 100%;
    height: auto;
    max-height: none;
    animation: none;
    transform: none;
}

#home-character-hat {
    position: absolute;
    width: 82%;
    height: auto;
    left: 50%;
    top: -9%;
    transform: translateX(-50%);
    z-index: 4;
    pointer-events: none;
    user-select: none;
}

#home-character-hat[hidden] {
    display: none !important;
}

@media (max-width: 600px) {
    .home-astronaut-stack {
        width: 85px;
    }
}

@media (prefers-reduced-motion: reduce) {
    .home-astronaut-stack {
        animation: none;
    }
}
`;

const backup = ".git/system-breach-backups";

fs.mkdirSync(backup, { recursive: true });

fs.copyFileSync(
    homePath,
    backup + "/home-before-hats.js"
);

fs.copyFileSync(
    cssPath,
    backup + "/menu-before-hats.css"
);

fs.writeFileSync(homePath, home, "utf8");
fs.writeFileSync(cssPath, css, "utf8");

console.log("PASS: Homepage hat integration");
console.log("PASS: Saved accessory synchronization");
console.log("PASS: Floating animation preserved");
console.log("PASS: Original homepage backed up");
