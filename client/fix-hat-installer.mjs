import fs from "node:fs";
import assert from "node:assert/strict";

const path = "client/install-gameplay-hats.mjs";

let code = fs.readFileSync(path, "utf8");

const oldGame = 'let game = fs.readFileSync(gamePath, "utf8");';
const oldHud = 'let hud = fs.readFileSync(hudPath, "utf8");';

assert(code.includes(oldGame), "Game loader not found");
assert(code.includes(oldHud), "HUD loader not found");

code = code.replace(
    oldGame,
    'let game = fs.readFileSync(gamePath, "utf8").replace(/\\r\\n/g, "\\n");'
);

code = code.replace(
    oldHud,
    'let hud = fs.readFileSync(hudPath, "utf8").replace(/\\r\\n/g, "\\n");'
);

fs.writeFileSync(path, code, "utf8");

console.log("PASS: Windows line endings compatibility fixed.");
