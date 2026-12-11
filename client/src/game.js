
import Phaser from "phaser";

import { createVision } from "./vision.js";
import { createHUD } from "./hud.js";

import {
  loadCharacter,
  getCharacterImage
} from "./ui/customize.js";

// ========================================
// GAME CONFIGURATION
// ========================================

const GAME_WIDTH = 1600;
const GAME_HEIGHT = 900;

const WORLD_WIDTH = 3072;
const WORLD_HEIGHT = 1728;

const MAP_SCALE = 2;

const PLAYER_SPEED = 260;

const CAMERA_ZOOM = 1.4;

const PLAYER_WIDTH = 60;
const PLAYER_HEIGHT = 80;

const HITBOX_RADIUS = 10;
const FEET_OFFSET = 25;

const WALK_FRAME_RATE = 10;

const DEBUG_COLLISIONS = false;

// ========================================
// WALKABLE AREAS
// ========================================

const WALKABLE_AREAS = [

  // EC2 ROOM

  [
    [180, 157],
    [245, 100],
    [648, 100],
    [669, 130],
    [669, 279],
    [614, 349],
    [200, 349],
    [180, 325]
  ],

  // NETWORK ROOM

  [
    [867, 130],
    [891, 100],
    [1283, 100],
    [1350, 157],
    [1350, 325],
    [1330, 349],
    [922, 349],
    [867, 279]
  ],

  // SECURITY ROOM

  [
    [166, 535],
    [206, 497],
    [614, 497],
    [669, 563],
    [669, 723],
    [644, 754],
    [220, 754],
    [166, 700]
  ],

  // POWER ROOM

  [
    [867, 563],
    [922, 497],
    [1330, 497],
    [1368, 535],
    [1368, 700],
    [1302, 754],
    [891, 754],
    [867, 723]
  ],

  // LEFT HORIZONTAL CORRIDOR

  [
    [171, 382],
    [642, 382],
    [642, 449],
    [171, 449]
  ],

  // RIGHT HORIZONTAL CORRIDOR

  [
    [892, 382],
    [1365, 382],
    [1365, 449],
    [892, 449]
  ],

  // TOP VERTICAL CORRIDOR

  [
    [721, 98],
    [815, 98],
    [815, 316],
    [721, 316]
  ],

  // BOTTOM VERTICAL CORRIDOR

  [
    [721, 496],
    [815, 496],
    [815, 731],
    [721, 731]
  ],

  // CENTRAL MEETING HUB

  [
    [723, 307],
    [813, 307],
    [859, 332],
    [884, 369],
    [898, 389],
    [898, 439],
    [877, 470],
    [842, 499],
    [809, 515],
    [727, 515],
    [694, 499],
    [659, 470],
    [638, 439],
    [638, 389],
    [652, 369],
    [677, 332]
  ],

  // ROOM DOORWAYS

  [
    [280, 339],
    [379, 339],
    [379, 392],
    [280, 392]
  ],

  [
    [1155, 339],
    [1255, 339],
    [1255, 392],
    [1155, 392]
  ],

  [
    [280, 439],
    [379, 439],
    [379, 510],
    [280, 510]
  ],

  [
    [1155, 439],
    [1255, 439],
    [1255, 510],
    [1155, 510]
  ],

  [
    [655, 186],
    [735, 186],
    [735, 248],
    [655, 248]
  ],

  [
    [801, 186],
    [881, 186],
    [881, 248],
    [801, 248]
  ],

  [
    [655, 591],
    [735, 591],
    [735, 665],
    [655, 665]
  ],

  [
    [801, 591],
    [881, 591],
    [881, 665],
    [801, 665]
  ]

];

// ========================================
// RECTANGULAR OBSTACLES
// ========================================

const OBSTACLES = [

  { x: 303, y: 58, w: 295, h: 94 },

  { x: 968, y: 58, w: 291, h: 94 },

  { x: 241, y: 475, w: 319, h: 92 },

  { x: 954, y: 474, w: 376, h: 97 },

  { x: 175, y: 189, w: 28, h: 82 },

  { x: 1334, y: 189, w: 30, h: 82 },

  { x: 157, y: 574, w: 28, h: 98 },

  { x: 1349, y: 574, w: 30, h: 98 }

];

// ========================================
// ROUND OBSTACLES
// ========================================

const ROUND_OBSTACLES = [

  { x: 768, y: 410, rx: 49, ry: 46 },

  { x: 768, y: 352, rx: 14, ry: 12 },

  { x: 768, y: 460, rx: 14, ry: 14 },

  { x: 714, y: 403, rx: 14, ry: 20 },

  { x: 822, y: 403, rx: 14, ry: 20 },

  { x: 730, y: 444, rx: 15, ry: 16 },

  { x: 806, y: 444, rx: 15, ry: 16 },

  { x: 733, y: 376, rx: 12, ry: 12 },

  { x: 803, y: 376, rx: 12, ry: 12 }

];

// ========================================
// START GAME
// ========================================

export function startGame() {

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

      preload,

      create,

      update

    }

  });

}

// ========================================
// LOAD GAME ASSETS
// ========================================

function preload() {

  // Load the saved player customization.

  this.character = loadCharacter();

  const selectedColor = this.character.color;

  console.log(
    "Loading player character:",
    this.character
  );

  // Station map

  this.load.image(

    "station",

    "/assets/maps/station.png"

  );

  // Selected astronaut standing image

  this.load.image(

    "astronaut",

    getCharacterImage(selectedColor)

  );

  // Selected astronaut walking animation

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

  // Rectangular obstacles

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

  // Round obstacles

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

  const feetX = playerX;

  const feetY = playerY + FEET_OFFSET;

  if (!isWalkable(feetX, feetY)) {

    return false;

  }

  for (let i = 0; i < 8; i++) {

    const angle = i * Math.PI / 4;

    const checkX =

      feetX + Math.cos(angle) * HITBOX_RADIUS;

    const checkY =

      feetY + Math.sin(angle) * HITBOX_RADIUS;

    if (!isWalkable(checkX, checkY)) {

      return false;

    }

  }

  return true;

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

  // Create selected walking animation

  createAnimations(this);

  // Player spawn position

  this.playerX = 768 * MAP_SCALE;

  this.playerY = 620 * MAP_SCALE;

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

  // Saved customized username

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

  this.input.keyboard.on(

    "keydown-L",

    event => {

      if (!event.repeat) {

        this.vision.sabotageLights();

      }

    }

  );

  this.input.keyboard.on(

    "keydown-R",

    event => {

      if (!event.repeat) {

        this.vision.restoreLights();

      }

    }

  );

  // ========================================
  // GAME HUD
  // ========================================

  this.hud = createHUD(this);

  document.getElementById(

    "hud-report"

  )?.remove();

  // Station map shortcut

  this.input.keyboard.on(

    "keydown-M",

    event => {

      if (event.repeat) return;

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

  // Disable movement while viewing map
  // or while gameplay keyboard is disabled.

  if (

    document.getElementById("map-player-marker") ||

    !this.input.keyboard.enabled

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

  const steps = Math.max(

    1,

    Math.ceil(distance / 4)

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
  // SELECTED CHARACTER WALKING ANIMATION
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

    // Return to the selected character's
    // standing image.

    this.player.setTexture("astronaut");

    this.player.setDisplaySize(

      PLAYER_WIDTH,

      PLAYER_HEIGHT

    );

  }

  this.wasMoving = isMoving;

}
