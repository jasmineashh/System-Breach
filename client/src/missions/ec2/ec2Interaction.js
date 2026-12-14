import { STATION_V71 } from "../../config/stationV71.js";
import { createMission } from "./ec2.js";
import {
  createPreviewChallenge,
  validatePreviewResponse
} from "./ec2Logic.js";

export function attachEC2Interaction(scene) {
  if (!import.meta.env.DEV) return null;

  const station = STATION_V71.furniture.find(
    item =>
      item.id === "ec2-left-console" &&
      item.enabled
  );

  if (!station) {
    console.warn("EC2 mission station not found.");
    return null;
  }

  const keyboard = scene.input.keyboard;
  const hudElement = document.getElementById("game-hud");
  const app = document.getElementById("app");

  // ========================================
  // STRONGER INTERACTION OVERLAY
  // ========================================

  const interactionOverlay = scene.add.graphics();
  interactionOverlay.setDepth(3);
  interactionOverlay.setVisible(true);

  const pulseTween = scene.tweens.add({
    targets: interactionOverlay,
    alpha: { from: 1, to: 0.45 },
    duration: 650,
    yoyo: true,
    repeat: -1,
    ease: "Sine.easeInOut"
  });

  function drawOverlay(isAvailable = false) {
    interactionOverlay.clear();

    const x = station.x - 6;
    const y = station.y - 6;
    const w = station.w + 12;
    const h = station.h + 12;
    const r = 10;

    if (isAvailable) {
      // brighter when player is near
      interactionOverlay.fillStyle(0xb9d4ea, 0.28);
      interactionOverlay.lineStyle(3, 0xeaf6ff, 0.95);
      interactionOverlay.fillRoundedRect(x, y, w, h, r);
      interactionOverlay.strokeRoundedRect(x, y, w, h, r);

      // outer glow line
      interactionOverlay.lineStyle(6, 0x7dd3fc, 0.22);
      interactionOverlay.strokeRoundedRect(x - 2, y - 2, w + 4, h + 4, r + 2);
    } else {
      // idle state
      interactionOverlay.fillStyle(0x9db4c8, 0.18);
      interactionOverlay.lineStyle(2, 0xd9e7f5, 0.70);
      interactionOverlay.fillRoundedRect(x, y, w, h, r);
      interactionOverlay.strokeRoundedRect(x, y, w, h, r);

      interactionOverlay.lineStyle(4, 0x8fb7d8, 0.16);
      interactionOverlay.strokeRoundedRect(x - 1, y - 1, w + 2, h + 2, r + 1);
    }

    // small corner accents
    const corner = 14;
    const offset = 4;

    interactionOverlay.lineStyle(
      3,
      isAvailable ? 0xffffff : 0xdbeafe,
      isAvailable ? 0.95 : 0.72
    );

    // top-left
    interactionOverlay.beginPath();
    interactionOverlay.moveTo(x + offset, y + corner);
    interactionOverlay.lineTo(x + offset, y + offset);
    interactionOverlay.lineTo(x + corner, y + offset);
    interactionOverlay.strokePath();

    // top-right
    interactionOverlay.beginPath();
    interactionOverlay.moveTo(x + w - corner, y + offset);
    interactionOverlay.lineTo(x + w - offset, y + offset);
    interactionOverlay.lineTo(x + w - offset, y + corner);
    interactionOverlay.strokePath();

    // bottom-left
    interactionOverlay.beginPath();
    interactionOverlay.moveTo(x + offset, y + h - corner);
    interactionOverlay.lineTo(x + offset, y + h - offset);
    interactionOverlay.lineTo(x + corner, y + h - offset);
    interactionOverlay.strokePath();

    // bottom-right
    interactionOverlay.beginPath();
    interactionOverlay.moveTo(x + w - corner, y + h - offset);
    interactionOverlay.lineTo(x + w - offset, y + h - offset);
    interactionOverlay.lineTo(x + w - offset, y + h - corner);
    interactionOverlay.strokePath();
  }

  let activeMission = null;
  let missionHost = null;
  let observer = null;
  let completed = false;
  let destroyed = false;
  let available = false;

  let previousKeyboard = true;
  let previousHudInert = false;
  let previousAppInert = false;

  const use = () => openMission();

  function canUse() {
    if (
      destroyed ||
      completed ||
      missionHost ||
      !keyboard.enabled ||
      scene.hud.isMapOpen()
    ) {
      return false;
    }

    if (scene.hud.detectRoom() !== "EC2 Server Room") {
      return false;
    }

    const x = scene.playerX;
    const y =
      scene.playerY +
      STATION_V71.player.feetHitbox.offsetY;

    const closestX = Math.max(
      station.x,
      Math.min(x, station.x + station.w)
    );

    const closestY = Math.max(
      station.y,
      Math.min(y, station.y + station.h)
    );

    const distance = Math.hypot(
      x - closestX,
      y - closestY
    );

    return distance <= 45;
  }

  function refresh() {
    if (destroyed) return;

    const nextAvailable = canUse();

    if (nextAvailable !== available) {
      available = nextAvailable;
      scene.hud.setInteraction(
        available ? use : null
      );
    }

    interactionOverlay.setVisible(!completed);
    drawOverlay(available);
  }

  function finishMission(resume = true) {
    if (!missionHost) return;

    observer?.disconnect();
    observer = null;

    activeMission?.destroy?.();
    activeMission = null;

    missionHost.remove();
    missionHost = null;

    if (hudElement) {
      hudElement.inert = previousHudInert;
    }

    if (app) {
      app.inert = previousAppInert;
    }

    if (resume && !destroyed) {
      keyboard.resetKeys();
      keyboard.enabled = previousKeyboard;

      Object.values(scene.cursors || {}).forEach(
        key => key?.reset?.()
      );

      Object.values(scene.keys || {}).forEach(
        key => key?.reset?.()
      );

      refresh();
    }
  }

  function openMission() {
    if (!canUse()) return;

    previousKeyboard = keyboard.enabled;
    previousHudInert = hudElement?.inert ?? false;
    previousAppInert = app?.inert ?? false;

    missionHost = document.createElement("div");
    missionHost.id = "ec2-game-mission-host";
    document.body.appendChild(missionHost);

    keyboard.resetKeys();
    keyboard.enabled = false;

    Object.values(scene.cursors || {}).forEach(
      key => key?.reset?.()
    );

    Object.values(scene.keys || {}).forEach(
      key => key?.reset?.()
    );

    if (scene.player) {
      scene.player.anims?.stop?.();
      scene.player.setTexture("astronaut");
      scene.player.setDisplaySize(
        STATION_V71.player.width,
        STATION_V71.player.height
      );
      scene.wasMoving = false;
    }

    if (hudElement) {
      hudElement.inert = true;
    }

    if (app) {
      app.inert = true;
    }

    scene.hud.setInteraction(null);
    available = false;
    drawOverlay(false);

    try {
      const challenge = createPreviewChallenge();

      observer = new MutationObserver(() => {
        if (
          missionHost &&
          !missionHost.querySelector(".ec2-overlay")
        ) {
          finishMission();
        }
      });

      observer.observe(missionHost, {
        childList: true
      });

      activeMission = createMission({
        container: missionHost,
        challenge,

        onSubmit(submission) {
          if (
            destroyed ||
            !missionHost ||
            completed ||
            !validatePreviewResponse(
              challenge,
              submission
            )
          ) {
            return {
              success: false,
              message:
                "Local recovery validation failed."
            };
          }

          completed = true;
          scene.hud.completeTask("ec2");
          interactionOverlay.setVisible(false);

          console.log(
            "EC2 mission completed successfully!"
          );

          return { success: true };
        },

        onCancel() {
          console.log("EC2 mission cancelled.");
          finishMission();
        }
      });
    } catch (error) {
      console.error(
        "Could not open EC2 mission:",
        error
      );
      finishMission();
    }
  }

  function onKey(event) {
    if (event.repeat) return;

    if (canUse()) {
      openMission();
    }
  }

  keyboard.on("keydown-E", onKey);
  scene.events.on("update", refresh);

  function destroy() {
    if (destroyed) return;

    destroyed = true;

    keyboard.off("keydown-E", onKey);
    scene.events.off("update", refresh);
    scene.events.off("shutdown", destroy);

    finishMission(false);

    pulseTween?.stop?.();
    interactionOverlay.destroy();
  }

  scene.events.once("shutdown", destroy);

  drawOverlay(false);
  refresh();

  console.log(
    "EC2 gameplay interaction initialized."
  );

  return {
    destroy,
    isOpen: () => Boolean(missionHost)
  };
}