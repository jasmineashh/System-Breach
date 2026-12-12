import fs from "fs";

const cfgPath = "client/src/config/stationV71.js";
const hudPath = "client/src/hud.js";

function loadStationConfig(filePath) {
  const text = fs.readFileSync(filePath, "utf8");
  const match = text.match(/export const STATION_V71\s*=\s*(\{[\s\S]*\});?\s*$/);

  if (!match) {
    throw new Error("Could not parse STATION_V71 config.");
  }

  const configObject = Function(`"use strict"; return (${match[1]});`)();
  return { text, configObject };
}

function saveStationConfig(filePath, configObject) {
  const output =
    "export const STATION_V71 = " +
    JSON.stringify(configObject, null, 2) +
    ";\n";

  fs.writeFileSync(filePath, output, "utf8");
}

const { configObject: cfg } = loadStationConfig(cfgPath);

// 1) Use the clean gameplay map texture
cfg.mapAssetPath = "/assets/maps/cloud-station-v7-1-clean.png";

// 2) Make Storage room movement easier
// rooms order: ec2, database, network, security, storage, power, meeting
cfg.walkable[4] = [
  [684, 563],
  [720, 529],
  [796, 571],
  [910, 618],
  [1119, 618],
  [1235, 571],
  [1312, 529],
  [1348, 565],
  [1348, 744],
  [1281, 800],
  [748, 800],
  [684, 738]
];

// 3) Relax storage furniture collision a bit
cfg.furniture = cfg.furniture.map((item) => {
  if (item.id === "storage-left-shelf") {
    return {
      ...item,
      x: 742,
      y: 624,
      w: 132,
      h: 124
    };
  }

  if (item.id === "storage-right-shelf") {
    return {
      ...item,
      x: 1163,
      y: 624,
      w: 132,
      h: 124
    };
  }

  return item;
});

saveStationConfig(cfgPath, cfg);

// 4) Clean HUD title / remove possible encoding junk
let hud = fs.readFileSync(hudPath, "utf8");

hud = hud.replace(/CLOUD STATION 01[^<]*MAP/g, "CLOUD STATION 01 - MAP");
hud = hud.replace(/âš™|âš¡|â€¢|â€"|â€™|â€œ|â€/g, "");

fs.writeFileSync(hudPath, hud, "utf8");

console.log("V7.1 final cleanup patch applied successfully.");
