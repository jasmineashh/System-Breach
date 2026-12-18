import { STATION_V71 } from "../../config/stationV71.js";
import { createMission as createEC2Mission } from "../ec2/ec2.js";
import { createPreviewChallenge, validatePreviewResponse } from "../ec2/ec2Logic.js";
import { createCloudMission } from "./cloudMissions.js";
import { createChallenge, validateResponse } from "./cloudLogic.js";

const STATIONS = [
  ["ec2", "EC2 Server Room", "ec2-left-console"],
  ["network", "Network Center", "network-console"],
  ["database", "Database Room", "database-left-console"],
  ["security", "Security Room", "security-wall-console"],
  ["storage", "Storage Room", "storage-left-shelf"],
  ["power", "Power Station", "power-wall-console"]
];

export function attachCloudMissionInteraction(scene) {
  // This mode matches the existing EC2 practice integration. Production must use server-authoritative challenges.
  if (!import.meta.env.DEV) return null;
  const stations = STATIONS.map(([id,room,furniture]) => ({
    id, room, rect: STATION_V71.furniture.find(f => f.id === furniture && f.enabled)
  })).filter(s => s.rect);
  const keyboard = scene.input.keyboard;
  const app = document.getElementById("app");
  const hudElement = document.getElementById("game-hud");
  const graphics = scene.add.graphics().setDepth(3);
  const pulse = scene.tweens.add({targets: graphics,alpha:{from:1,to:0.55},duration:650,yoyo:true,repeat:-1,ease:"Sine.easeInOut"});
  const completed = new Set();
  let destroyed = false, active = null, host = null, observer = null, available = null;
  let previousKeyboard = true, previousApp = false, previousHud = false;
  function stationInRange() {
    if (destroyed || host || !keyboard.enabled || scene.hud.isMapOpen() || scene.practiceRole === "rogue") return null;
    const room = scene.hud.detectRoom();
    const x = scene.playerX, y = scene.playerY + STATION_V71.player.feetHitbox.offsetY;
    return stations.find(s => {
      if (completed.has(s.id) || s.room !== room || (s.id === "power" && !scene.vision.isSabotaged())) return false;
      const r = s.rect;
      const closestX = Math.max(r.x,Math.min(x,r.x+r.w));
      const closestY = Math.max(r.y,Math.min(y,r.y+r.h));
      return Math.hypot(x-closestX,y-closestY) <= 45;
    }) || null;
  }
  function refresh() {
    if (destroyed) return;
    const next = stationInRange();
    if (next !== available) {
      available = next;
      scene.hud.setInteraction(available ? open : null);
    }
    graphics.clear();
    for (const s of stations) {
      if (completed.has(s.id) || scene.practiceRole === "rogue" || (s.id === "power" && !scene.vision.isSabotaged())) continue;
      const {x,y,w,h} = s.rect;
      const bright = s === available;
      graphics.fillStyle(bright ? 0xb9d4ea : 0x9db4c8,bright ? 0.28 : 0.15);
      graphics.lineStyle(bright ? 3 : 2,bright ? 0xeaf6ff : 0xd9e7f5,bright ? 0.95 : 0.70);
      graphics.fillRoundedRect(x-6,y-6,w+12,h+12,10);
      graphics.strokeRoundedRect(x-6,y-6,w+12,h+12,10);
    }
  }
  function resetKeys() {
    keyboard.resetKeys();
    for (const key of Object.values(scene.cursors || {})) key?.reset?.();
    for (const key of Object.values(scene.keys || {})) key?.reset?.();
  }
  function finish(resume=true) {
    if (!host) return;
    observer?.disconnect(); observer = null;
    active?.destroy?.(); active = null;
    host.remove(); host = null;
    if (hudElement) hudElement.inert = previousHud;
    if (app) app.inert = previousApp;
    if (resume && !destroyed) {
      resetKeys(); keyboard.enabled = previousKeyboard; refresh();
    }
  }
  function open() {
    const chosen = stationInRange();
    if (!chosen) return;
    previousKeyboard = keyboard.enabled;
    previousApp = app?.inert ?? false;
    previousHud = hudElement?.inert ?? false;
    // Keep the existing host ID and main.js cleanup contract.
    host = document.createElement("div");
    host.id = "ec2-game-mission-host";
    document.body.append(host);
    resetKeys(); keyboard.enabled = false;
    if (scene.player) {
      scene.player.anims?.stop?.();
      scene.player.setTexture("astronaut");
      scene.player.setDisplaySize(STATION_V71.player.width,STATION_V71.player.height);
      scene.wasMoving = false;
    }
    if (app) app.inert = true;
    if (hudElement) hudElement.inert = true;
    scene.hud.setInteraction(null); available = null;
    try {
      const ec2 = chosen.id === "ec2";
      const challenge = ec2 ? createPreviewChallenge() : createChallenge(chosen.id);
      const validate = ec2 ? validatePreviewResponse : validateResponse;
      const create = ec2 ? createEC2Mission : createCloudMission;
      const overlaySelector = ec2 ? ".ec2-overlay" : ".cloud-task-overlay";
      observer = new MutationObserver(() => {
        if (host && !host.querySelector(overlaySelector)) finish();
      });
      observer.observe(host,{childList:true});
      active = create({
        container:host,challenge,
        onSubmit(response) {
          if (destroyed || !host || completed.has(chosen.id) || scene.practiceRole === "rogue" || (chosen.id === "power" && !scene.vision.isSabotaged()) || !validate(challenge,response)) {
            return {success:false,message:"Local challenge validation failed."};
          }
          if(chosen.id === "power") scene.vision.restoreLights();
          else { completed.add(chosen.id); scene.hud.completeTask(chosen.id); }
          return {success:true};
        },
        onCancel() { finish(); }
      });
    } catch (error) {
      console.error("Could not open mission",chosen.id,error);
      finish();
    }
  }
  const onKey = e => { if (!e.repeat) open(); };
  function destroy() {
    if (destroyed) return;
    destroyed = true;
    keyboard.off("keydown-E",onKey);
    scene.events.off("update",refresh);
    scene.events.off("shutdown",destroy);
    finish(false); pulse?.stop?.(); graphics.destroy();
  }
  keyboard.on("keydown-E",onKey);
  scene.events.on("update",refresh);
  scene.events.once("shutdown",destroy);
  refresh();
  return {destroy,isOpen:()=>Boolean(host)};
}
