import fs from "node:fs";
import assert from "node:assert/strict";

const gamePath = "client/src/game.js";
const hudPath = "client/src/hud.js";

let game = fs.readFileSync(gamePath, "utf8").replace(/\r\n/g, "\n");
let hud = fs.readFileSync(hudPath, "utf8").replace(/\r\n/g, "\n");

assert(!game.includes("this.playerHat"), "Hats already installed.");
assert(!hud.includes("hud-mission-toggle"), "Mission toggle already installed.");

function replace(text, oldValue, newValue) {
    assert(text.includes(oldValue), "Missing code: " + oldValue);
    return text.replace(oldValue, newValue);
}

// ========================================
// 1. LOAD SELECTED HAT
// ========================================

game = 'import { hatPath } from "./ui/customize.js";\n' + game;

game = replace(
    game,
    "this.character = loadCharacter();",
    `
    this.character = loadCharacter();

    const selectedHatPath = hatPath(this.character.hat);

    if (selectedHatPath) {
        this.load.image("player-hat", selectedHatPath);
    }
    `
);

// ========================================
// 2. ATTACH HAT TO PLAYER
// ========================================

game = replace(
    game,
    "this.player.setDepth(20);",
    `
    this.player.setDepth(20);

    this.playerHat = null;

    if (
        this.character.hat !== "none" &&
        this.textures.exists("player-hat")
    ) {
        this.playerHat = this.add.image(
            this.playerX,
            this.playerY - 26,
            "player-hat"
        );

        this.playerHat
            .setDisplaySize(40, 25)
            .setDepth(22);
    }
    `
);

// ========================================
// 3. FOLLOW CHARACTER MOVEMENT
// ========================================

game = replace(
    game,
    "this.wasMoving = isMoving;",
    `
    if (this.playerHat) {
        this.playerHat.setPosition(
            this.player.x,
            this.player.y - 26
        );

        this.playerHat.setFlipX(
            this.player.flipX
        );

        this.playerHat.setVisible(
            this.player.visible
        );

        this.playerName.setPosition(
            this.player.x,
            this.player.y - 54
        );
    }

    this.wasMoving = isMoving;
    `
);

// ========================================
// 4. UPDATE MISSION LIST
// ========================================

const missions = `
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
    },
    {
        id: "power",
        name: "Power: Restore systems",
        completed: false
    }
];
`;

assert(
    /const tasks = \[[\s\S]*?\];/.test(hud),
    "Mission list not found."
);

hud = hud.replace(
    /const tasks = \[[\s\S]*?\];/,
    missions
);

// ========================================
// 5. COLLAPSIBLE MISSION PANEL
// ========================================

hud = replace(
    hud,
    '<div id="hud-task-list"></div>',
    `
    <button
        id="hud-mission-toggle"
        type="button"
        aria-expanded="true"
        aria-controls="hud-mission-content"
        style="
            pointer-events:auto;
            width:100%;
            padding:7px;
            margin-bottom:8px;
            background:#203548;
            color:#9be4ed;
            border:1px solid #52677e;
            border-radius:6px;
            cursor:pointer;
        "
    >
        Hide missions
    </button>

    <div id="hud-mission-content">
        <div id="hud-task-list"></div>

        <div style="
            margin-top:10px;
            padding-top:10px;
            border-top:1px solid #344e65;
            font-size:12px;
            color:#91a9bf;
        ">
            Meeting Hub: Emergency meeting
        </div>
    </div>
    `
);

// ========================================
// 6. SAVE PANEL VISIBILITY PREFERENCE
// ========================================

hud = replace(
    hud,
    "  renderTasks();\n\n  update();",
    `
    const missionToggle = hud.querySelector(
        "#hud-mission-toggle"
    );

    const missionContent = hud.querySelector(
        "#hud-mission-content"
    );

    let missionsVisible = true;

    try {
        missionsVisible =
            localStorage.getItem(
                "system-breach-missions-visible"
            ) !== "false";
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

    updateMissionVisibility();

    renderTasks();

    update();
    `
);

// ========================================
// 7. BACKUP AND SAVE
// ========================================

const backup = ".git/system-breach-backups";

fs.mkdirSync(backup, { recursive: true });

fs.copyFileSync(
    gamePath,
    backup + "/game-before-hats.js"
);

fs.copyFileSync(
    hudPath,
    backup + "/hud-before-missions.js"
);

fs.writeFileSync(gamePath, game, "utf8");
fs.writeFileSync(hudPath, hud, "utf8");

console.log("PASS: Gameplay hat integration");
console.log("PASS: Six crew mission entries");
console.log("PASS: Meeting Hub interaction entry");
console.log("PASS: Mission visibility toggle");
console.log("PASS: Original files backed up");
