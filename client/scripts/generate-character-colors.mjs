
import fs from "node:fs";
import path from "node:path";
import { PNG } from "pngjs";

const BASE_DIR = path.resolve(
  "public/assets/characters/base"
);

const OUTPUT_DIR = path.join(BASE_DIR, "colors");

const COLORS = {
  red: "#DB6267",
  blue: "#4285D4",
  green: "#39B981",
  yellow: "#F2BB40",
  pink: "#DF72A5",
  purple: "#9270D4",
  orange: "#F39A50",
  cyan: "#35BBD4"
};

const clamp = (n, min, max) =>
  Math.max(min, Math.min(max, n));

function hexToRgb(hex) {
  return [
    parseInt(hex.slice(1, 3), 16),
    parseInt(hex.slice(3, 5), 16),
    parseInt(hex.slice(5, 7), 16)
  ];
}

function brightness(data, i) {
  return (
    data[i] * 0.2126 +
    data[i + 1] * 0.7152 +
    data[i + 2] * 0.0722
  );
}

function loadPng(file) {
  return PNG.sync.read(fs.readFileSync(file));
}

function savePng(png, file) {
  fs.writeFileSync(file, PNG.sync.write(png));
}

// Protect enclosed regions using flood fill.
// Dark outlines act as boundaries.
function createProtectedMask(source) {
  const { width, height, data } = source;

  const mask = new Uint8Array(width * height);

  function floodFill(startX, startY) {
    const queue = [];
    let head = 0;
    let count = 0;

    function visit(x, y) {
      if (
        x < 0 ||
        y < 0 ||
        x >= width ||
        y >= height
      ) return;

      const p = y * width + x;
      const i = p * 4;

      if (mask[p]) return;
      if (data[i + 3] === 0) return;
      if (brightness(data, i) < 65) return;

      mask[p] = 1;
      queue.push(p);
      count++;
    }

    visit(startX, startY);

    while (head < queue.length) {
      const p = queue[head++];

      const x = p % width;
      const y = Math.floor(p / width);

      visit(x - 1, y);
      visit(x + 1, y);
      visit(x, y - 1);
      visit(x, y + 1);
    }

    return count;
  }

  // Exact seed positions for our approved master.
  const visorCount = floodFill(130, 110);
  const badgeCount = floodFill(120, 180);

  if (
    visorCount < 3500 ||
    visorCount > 6000 ||
    badgeCount < 700 ||
    badgeCount > 1600
  ) {
    throw new Error(
      "Protected mask verification failed. " +
      "Check the master image."
    );
  }

  console.log(`Visor protected: ${visorCount} pixels`);
  console.log(`Badge protected: ${badgeCount} pixels`);

  return mask;
}

function recolor(source, target, mask) {
  const output = new PNG({
    width: source.width,
    height: source.height
  });

  source.data.copy(output.data);

  let changed = 0;

  for (
    let p = 0;
    p < source.width * source.height;
    p++
  ) {
    const i = p * 4;

    if (source.data[i + 3] === 0) continue;
    if (mask[p]) continue;

    const light = brightness(source.data, i);

    // Preserve dark outlines.
    if (light < 65) continue;

    // Apply suit color while retaining shading.
    const shade = clamp(
      light / 225,
      0.30,
      1.15
    );

    for (let c = 0; c < 3; c++) {
      output.data[i + c] = Math.round(
        clamp(target[c] * shade, 0, 255)
      );
    }

    changed++;
  }

  if (changed < 10000 || changed > 17000) {
    throw new Error(
      `Unexpected recolored pixel count: ${changed}`
    );
  }

  return { output, changed };
}

// Alpha-aware 4x downsampling.
// Preserves transparent edges.
function resizeForGameplay(source) {
  const width = 48;
  const height = 64;

  const result = new PNG({ width, height });

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      let r = 0;
      let g = 0;
      let b = 0;
      let alpha = 0;

      for (let dy = 0; dy < 4; dy++) {
        for (let dx = 0; dx < 4; dx++) {
          const sx = x * 4 + dx;
          const sy = y * 4 + dy;

          const si =
            (sy * source.width + sx) * 4;

          const a = source.data[si + 3] / 255;

          r += source.data[si] * a;
          g += source.data[si + 1] * a;
          b += source.data[si + 2] * a;

          alpha += a;
        }
      }

      const di = (y * width + x) * 4;

      result.data[di] =
        alpha ? Math.round(r / alpha) : 0;

      result.data[di + 1] =
        alpha ? Math.round(g / alpha) : 0;

      result.data[di + 2] =
        alpha ? Math.round(b / alpha) : 0;

      result.data[di + 3] =
        Math.round(alpha / 16 * 255);
    }
  }

  return result;
}

function main() {
  console.log(
    "\nSYSTEM BREACH - COLOR GENERATOR V3\n"
  );

  const source = loadPng(
    path.join(BASE_DIR, "astronaut_base.png")
  );

  if (
    source.width !== 192 ||
    source.height !== 256
  ) {
    throw new Error("Incorrect master dimensions.");
  }

  const mask = createProtectedMask(source);

  fs.mkdirSync(OUTPUT_DIR, {
    recursive: true
  });

  let total = 0;

  for (const [name, hex] of Object.entries(COLORS)) {
    const { output, changed } = recolor(
      source,
      hexToRgb(hex),
      mask
    );

    const small = resizeForGameplay(output);

    savePng(
      output,
      path.join(
        OUTPUT_DIR,
        `astronaut_${name}.png`
      )
    );

    savePng(
      small,
      path.join(
        OUTPUT_DIR,
        `astronaut_${name}_48x64.png`
      )
    );

    console.log(
      `${name.toUpperCase()}: ${changed} pixels recolored`
    );

    total += 2;
  }

  console.log(`\nTotal generated: ${total}`);
  console.log("MASK VALIDATION: PASSED");
  console.log("GENERATION: PASSED");
}

main();
