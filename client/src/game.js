
import { hatPath } from "./ui/customize.js";
import { STATION_V71 } from "./config/stationV71.js";
import Phaser from "phaser";

import { createVision } from "./vision.js";
import { createHUD } from "./hud.js";
import { attachVentPractice } from "./gameplay/ventPractice.js";
import { preloadRemotePlayers, attachRemotePlayers } from "./multiplayer/remotePlayers.js";
import { attachOnlineGameplay } from "./multiplayer/onlineGameplay.js";

import { attachCloudMissionInteraction as attachEC2Interaction } from "./missions/cloud/cloudInteraction.js";

import {
  loadCharacter,
  getCharacterImage
} from "./ui/customize.js";

// ========================================
// GAME CONFIGURATION
// ========================================

const GAME_WIDTH = 1600;
const GAME_HEIGHT = 900;

const WORLD_WIDTH = STATION_V71.world.width;
const WORLD_HEIGHT = STATION_V71.world.height;

const MAP_SCALE = 1;

const PLAYER_SPEED = STATION_V71.player.speed;

const CAMERA_ZOOM = Math.max(
  1.8,
  GAME_WIDTH / 850,
  GAME_HEIGHT / 460
);

const PLAYER_WIDTH = STATION_V71.player.width;
const PLAYER_HEIGHT = STATION_V71.player.height;

const HITBOX_RADIUS = STATION_V71.player.feetHitbox.radius;
const FEET_OFFSET = STATION_V71.player.feetHitbox.offsetY;

const WALK_FRAME_RATE = 10;

const DEBUG_COLLISIONS = false;

// ========================================
// WALKABLE AREAS
// ========================================

const WALKABLE_AREAS = STATION_V71.walkable;

// ========================================
// RECTANGULAR OBSTACLES
// ========================================

const OBSTACLES = STATION_V71.furniture.filter(
  o => o.enabled && o.shape !== "ellipse"
);

// ========================================
// ROUND OBSTACLES
// ========================================

const ROUND_OBSTACLES = STATION_V71.furniture
  .filter(o => o.enabled && o.shape === "ellipse")
  .map(o => ({
    x: o.x + o.w / 2,
    y: o.y + o.h / 2,
    rx: o.w / 2,
    ry: o.h / 2
  }));

// ========================================
// START GAME
// ========================================

export function startGame(multiplayer = null) {
  return new Phaser.Game({
    type: Phaser.AUTO,

    width: GAME_WIDTH,
    height: GAME_HEIGHT,

    parent: "game-container",

    backgroundColor: "#070c18",

    antialias: true,
    pixelArt: false,
    roundPixels: false,

    scene: {
      preload() { this.multiplayer=multiplayer; preload.call(this); },
      create,
      update
    }
  });
}

// ========================================
// LOAD GAME ASSETS
// ========================================

function preload() {

  this.character = this.multiplayer?.room.players.find(p=>p.id===this.multiplayer.selfId)?.character || loadCharacter();
  if(this.multiplayer)preloadRemotePlayers(this);

  const selectedHatPath = hatPath(
    this.character.hat
  );

  if (selectedHatPath) {
    this.load.image(
      "player-hat",
      selectedHatPath
    );
  }

  const selectedColor = this.character.color;

  console.log(
    "Loading player character:",
    this.character
  );

  // Station map

  this.load.image(
    "station",
    STATION_V71.gameplayAssetPath
  );

  // Standing astronaut

  this.load.image(
    "astronaut",
    getCharacterImage(selectedColor)
  );

  // Walking animation

  this.load.spritesheet(
    "astronaut-walk",
    `/assets/characters/spritesheets/astronaut_${selectedColor}_walk.png`,
    {
      frameWidth: 192,
      frameHeight: 256
    }
  );
}

// ========================================
// CREATE WALKING ANIMATION
// ========================================

function createAnimations(scene) {

  if (scene.anims.exists("walk")) {
    return;
  }

  if (!scene.textures.exists("astronaut-walk")) {
    console.warn(
      "Walking spritesheet could not be loaded."
    );

    return;
  }

  scene.anims.create({
    key: "walk",

    frames: scene.anims.generateFrameNumbers(
      "astronaut-walk",
      {
        start: 0,
        end: 5
      }
    ),

    frameRate: WALK_FRAME_RATE,

    repeat: -1
  });
}

// ========================================
// POINT INSIDE POLYGON
// ========================================

function pointInPolygon(x, y, polygon) {

  let inside = false;

  for (
    let i = 0, j = polygon.length - 1;
    i < polygon.length;
    j = i++
  ) {

    const [xi, yi] = polygon[i];
    const [xj, yj] = polygon[j];

    const intersects =
      (yi > y) !== (yj > y) &&
      x <
        ((xj - xi) * (y - yi)) /
        (yj - yi) +
        xi;

    if (intersects) {
      inside = !inside;
    }
  }

  return inside;
}

// ========================================
// CHECK WALKABLE POSITION
// ========================================

function isWalkable(worldX, worldY) {

  const x = worldX / MAP_SCALE;
  const y = worldY / MAP_SCALE;

  const insideWalkableArea =
    WALKABLE_AREAS.some(polygon =>
      pointInPolygon(x, y, polygon)
    );

  if (!insideWalkableArea) {
    return false;
  }

  for (const obstacle of OBSTACLES) {

    if (
      x >= obstacle.x &&
      x <= obstacle.x + obstacle.w &&
      y >= obstacle.y &&
      y <= obstacle.y + obstacle.h
    ) {
      return false;
    }
  }

  for (const obstacle of ROUND_OBSTACLES) {

    const dx =
      (x - obstacle.x) / obstacle.rx;

    const dy =
      (y - obstacle.y) / obstacle.ry;

    if (dx * dx + dy * dy <= 1) {
      return false;
    }
  }

  return true;
}

// ========================================
// PLAYER COLLISION CHECK
// ========================================

function canMoveTo(playerX, playerY) {

  const x = playerX;
  const y = playerY + FEET_OFFSET;
  const r = HITBOX_RADIUS;

  const samples = [
    [x, y],

    ...Array.from(
      { length: 12 },
      (_, i) => [
        x + r * Math.cos(i * Math.PI / 6),
        y + r * Math.sin(i * Math.PI / 6)
      ]
    )
  ];

  if (
    !samples.every(([a, b]) =>
      WALKABLE_AREAS.some(poly =>
        pointInPolygon(a, b, poly)
      )
    )
  ) {
    return false;
  }

  return !STATION_V71.furniture.some(o => {

    if (!o.enabled) return false;

    if (o.shape === "ellipse") {

      return (
        ((x - o.x - o.w / 2) /
          (o.w / 2 + r)) ** 2 +

        ((y - o.y - o.h / 2) /
          (o.h / 2 + r)) ** 2
      ) < 1;
    }

    const a = Math.max(
      o.x,
      Math.min(x, o.x + o.w)
    );

    const b = Math.max(
      o.y,
      Math.min(y, o.y + o.h)
    );

    return (
      (x - a) ** 2 +
      (y - b) ** 2
    ) < r * r;

  });
}

// ========================================
// COLLISION DEBUG GRAPHICS
// ========================================

function createCollisionDebug(scene) {

  const graphics = scene.add.graphics();

  graphics.setDepth(10);

  // Walkable areas

  WALKABLE_AREAS.forEach(polygon => {

    const points = polygon.map(([x, y]) => ({
      x: x * MAP_SCALE,
      y: y * MAP_SCALE
    }));

    graphics.fillStyle(0x00ff66, 0.12);
    graphics.lineStyle(2, 0x00ff66, 0.8);

    graphics.fillPoints(points, true);
    graphics.strokePoints(points, true);
  });

  // Rectangular obstacles

  OBSTACLES.forEach(obstacle => {

    graphics.fillStyle(0xff3333, 0.3);
    graphics.lineStyle(2, 0xff3333, 0.9);

    graphics.fillRect(
      obstacle.x * MAP_SCALE,
      obstacle.y * MAP_SCALE,
      obstacle.w * MAP_SCALE,
      obstacle.h * MAP_SCALE
    );

    graphics.strokeRect(
      obstacle.x * MAP_SCALE,
      obstacle.y * MAP_SCALE,
      obstacle.w * MAP_SCALE,
      obstacle.h * MAP_SCALE
    );
  });

  // Round obstacles

  ROUND_OBSTACLES.forEach(obstacle => {

    graphics.fillStyle(0xff3333, 0.3);
    graphics.lineStyle(2, 0xff3333, 0.9);

    graphics.fillEllipse(
      obstacle.x * MAP_SCALE,
      obstacle.y * MAP_SCALE,
      obstacle.rx * 2 * MAP_SCALE,
      obstacle.ry * 2 * MAP_SCALE
    );

    graphics.strokeEllipse(
      obstacle.x * MAP_SCALE,
      obstacle.y * MAP_SCALE,
      obstacle.rx * 2 * MAP_SCALE,
      obstacle.ry * 2 * MAP_SCALE
    );
  });

  graphics.setVisible(DEBUG_COLLISIONS);

  return graphics;
}

// ========================================
// CREATE GAME SCENE
// ========================================

function create() {

  // Station background

  this.station = this.add.image(
    0,
    0,
    "station"
  );

  this.station.setOrigin(0, 0);

  this.station.setDisplaySize(
    WORLD_WIDTH,
    WORLD_HEIGHT
  );

  // ========================================
  // STATION VENTS
  // ========================================

  for (
    const v of STATION_V71.vents.filter(
      v => v.enabled
    )
  ) {

    const g = this.add.graphics().setDepth(1);

    g.fillStyle(0x152938);

    g.fillRoundedRect(
      v.x - v.width / 2,
      v.y - v.height / 2,
      v.width,
      v.height,
      4
    );

    g.lineStyle(2, 0x92b5c8);

    g.strokeRoundedRect(
      v.x - v.width / 2,
      v.y - v.height / 2,
      v.width,
      v.height,
      4
    );

    g.lineStyle(2, 0x7795a6);

    for (let i = -5; i <= 5; i += 5) {

      g.lineBetween(
        v.x - 12,
        v.y + i,
        v.x + 12,
        v.y + i
      );
    }
  }

  // Create selected walking animation

  createAnimations(this);

  // ========================================
  // PLAYER SPAWN
  // ========================================

  const spawn=this.multiplayer?.room.players.find(p=>p.id===this.multiplayer.selfId) || STATION_V71.player.spawn;
  this.playerX=spawn.x;
  this.playerY=spawn.y;

  this.wasMoving = false;

  // Player shadow

  this.playerShadow = this.add.ellipse(
    this.playerX,
    this.playerY + FEET_OFFSET,
    42,
    10,
    0x000000,
    0.28
  );

  this.playerShadow.setDepth(19);

  // Player sprite

  this.player = this.add.sprite(
    this.playerX,
    this.playerY,
    "astronaut"
  );

  this.player.setDisplaySize(
    PLAYER_WIDTH,
    PLAYER_HEIGHT
  );

  this.player.setDepth(20);

  // ========================================
  // PLAYER HAT
  // ========================================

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

  // ========================================
  // PLAYER NAME
  // ========================================

  this.playerName = this.add.text(
    this.playerX,
    this.playerY - 48,
    this.character.name,
    {
      fontFamily: "Arial",
      fontSize: "16px",
      fontStyle: "bold",
      color: "#ffffff",
      stroke: "#101923",
      strokeThickness: 4
    }
  );

  this.playerName.setOrigin(0.5);
  this.playerName.setDepth(21);

  // ========================================
  // KEYBOARD CONTROLS
  // ========================================

  this.cursors =
    this.input.keyboard.createCursorKeys();

  this.keys =
    this.input.keyboard.addKeys("W,A,S,D");

  // ========================================
  // COLLISION DEBUG
  // ========================================

  this.collisionDebug =
    createCollisionDebug(this);

  this.input.keyboard.on(
    "keydown-F2",
    event => {

      if (event.repeat) return;

      this.collisionDebug.setVisible(
        !this.collisionDebug.visible
      );
    }
  );

  // ========================================
  // CAMERA
  // ========================================

  const camera = this.cameras.main;

  camera.setBounds(
    0,
    0,
    WORLD_WIDTH,
    WORLD_HEIGHT
  );

  camera.setZoom(CAMERA_ZOOM);

  camera.startFollow(
    this.playerShadow,
    false,
    0.1,
    0.1,
    0,
    FEET_OFFSET
  );

  camera.centerOn(
    this.playerX,
    this.playerY
  );

  // ========================================
  // SABOTAGE LIGHTING
  // ========================================

  this.vision = createVision(this);

  // ========================================
  // GAME HUD
  // ========================================

  this.hud = createHUD(this);

  // ========================================
  // EC2 MISSION INTEGRATION
  // Development-only local validation
  // ========================================

  this.ec2Interaction = this.multiplayer ? null : attachEC2Interaction(this);
  this.ventPractice = this.multiplayer ? null : attachVentPractice(this, canMoveTo);
  this.remotePlayers = this.multiplayer ? attachRemotePlayers(this,this.multiplayer) : null;
  this.onlineGameplay=this.multiplayer?attachOnlineGameplay(this,this.multiplayer):null;

  document.getElementById(
    "hud-report"
  )?.remove();

  // ========================================
  // STATION MAP SHORTCUT
  // ========================================

  this.input.keyboard.on(
    "keydown-M",
    event => {

      if (
        event.repeat ||
        this.ec2Interaction?.isOpen() ||
        this.ventPractice?.isBusy() || this.onlineGameplay?.isBusy()
      ) {
        return;
      }

      this.hud.toggleMap();

      this.input.keyboard.resetKeys();
    }
  );
}

// ========================================
// GAME UPDATE LOOP
// ========================================

function update(time, delta) {

  let dx = 0;
  let dy = 0;

  // ========================================
  // MOVEMENT INPUT
  // ========================================

  if (
    this.cursors.left.isDown ||
    this.keys.A.isDown
  ) {
    dx--;
  }

  if (
    this.cursors.right.isDown ||
    this.keys.D.isDown
  ) {
    dx++;
  }

  if (
    this.cursors.up.isDown ||
    this.keys.W.isDown
  ) {
    dy--;
  }

  if (
    this.cursors.down.isDown ||
    this.keys.S.isDown
  ) {
    dy++;
  }

  // ========================================
  // DISABLE MOVEMENT DURING OVERLAYS
  // ========================================

  if (
    document.getElementById("map-player-marker") ||
    !this.input.keyboard.enabled ||
    this.ec2Interaction?.isOpen() || (this.onlineGameplay && !this.onlineGameplay.canMove())
  ) {
    dx = 0;
    dy = 0;
  }

  // ========================================
  // NORMALIZE DIAGONAL MOVEMENT
  // ========================================

  const length = Math.hypot(dx, dy);

  if (length > 0) {
    dx /= length;
    dy /= length;
  }

  const distance =
    PLAYER_SPEED * Math.min(delta / 1000, 0.05);

  const previousX = this.playerX;
  const previousY = this.playerY;

  // ========================================
  // COLLISION SAFE MOVEMENT
  // ========================================

  if (dx !== 0 || dy !== 0) {

    const steps = Math.max(
      1,
      Math.ceil(distance / 3)
    );

    const stepX = dx * distance / steps;
    const stepY = dy * distance / steps;

    for (let i = 0; i < steps; i++) {

      const nextX = this.playerX + stepX;

      if (canMoveTo(nextX, this.playerY)) {
        this.playerX = nextX;
      }

      const nextY = this.playerY + stepY;

      if (canMoveTo(this.playerX, nextY)) {
        this.playerY = nextY;
      }
    }
  }

  // ========================================
  // CHECK ACTUAL MOVEMENT
  // ========================================

  const isMoving =
    this.playerX !== previousX ||
    this.playerY !== previousY;

  // ========================================
  // CHARACTER DIRECTION
  // ========================================

  if (dx < 0) {

    this.player.setFlipX(true);

  } else if (dx > 0) {

    this.player.setFlipX(false);
  }

  // ========================================
  // UPDATE CHARACTER POSITION
  // ========================================

  this.player.setPosition(
    this.playerX,
    this.playerY
  );

  this.playerShadow.setPosition(
    this.playerX,
    this.playerY + FEET_OFFSET
  );

  this.playerName.setPosition(
    this.playerX,
    this.playerY - 48
  );

  // ========================================
  // WALKING ANIMATION
  // ========================================

  if (isMoving && !this.wasMoving) {

    if (this.anims.exists("walk")) {

      this.player.play("walk", true);

      this.player.setDisplaySize(
        PLAYER_WIDTH,
        PLAYER_HEIGHT
      );
    }

  } else if (!isMoving && this.wasMoving) {

    this.player.anims.stop();

    this.player.setTexture("astronaut");

    this.player.setDisplaySize(
      PLAYER_WIDTH,
      PLAYER_HEIGHT
    );
  }

  // ========================================
  // UPDATE PLAYER HAT
  // ========================================

  if (this.playerHat) {

    this.playerHat.setPosition(
      this.player.x,
      this.player.y - 26
    );

    this.playerHat.setFlipX(
      this.player.flipX
    );

    this.playerHat.setVisible(
      this.player.visible && (this.onlineGameplay?.isAlive()??true)
    );

    this.playerName.setPosition(
      this.player.x,
      this.player.y - 54
    );
  }

  this.wasMoving = isMoving;
  this.remotePlayers?.update(time,delta,isMoving);
}
