
const NORMAL_VISION = 0.70;
const SABOTAGED_VISION = 0.23;

const NORMAL_DARKNESS = 0.25;
const SABOTAGED_DARKNESS = 0.85;

export function createVision(scene) {
  const container =
    document.getElementById("game-container");

  const overlay = document.createElement("div");

  overlay.id = "vision-overlay";

  Object.assign(overlay.style, {
    position: "absolute",
    pointerEvents: "none",
    zIndex: "5",
    overflow: "hidden"
  });

  container.appendChild(overlay);

  // Power failure warning

  const warning = document.createElement("div");

  warning.textContent = "⚠ POWER FAILURE — FIX LIGHTS";

  Object.assign(warning.style, {
    position: "absolute",
    top: "25px",
    left: "50%",
    transform: "translateX(-50%)",
    background: "rgba(65, 15, 20, 0.9)",
    color: "#ffaaaa",
    border: "2px solid #ef4444",
    borderRadius: "10px",
    padding: "12px 24px",
    fontFamily: "Arial, sans-serif",
    fontSize: "17px",
    fontWeight: "bold",
    pointerEvents: "none",
    zIndex: "20",
    display: "none"
  });

  container.appendChild(warning);

  // Lighting state

  let sabotaged = false;

  let currentVision = NORMAL_VISION;
  let currentDarkness = NORMAL_DARKNESS;

  function sabotageLights() {
    sabotaged = true;
    warning.style.display = "block";
  }

  function restoreLights() {
    sabotaged = false;
    warning.style.display = "none";
  }

  function render() {
    const gameCanvas = scene.game.canvas;

    const rect =
      gameCanvas.getBoundingClientRect();

    const parentRect =
      container.getBoundingClientRect();

    const width = rect.width;
    const height = rect.height;

    if (!width || !height) return;

    overlay.style.left =
      `${rect.left - parentRect.left}px`;

    overlay.style.top =
      `${rect.top - parentRect.top}px`;

    overlay.style.width = `${width}px`;
    overlay.style.height = `${height}px`;

    // Smooth lighting transitions

    const targetVision = sabotaged
      ? SABOTAGED_VISION
      : NORMAL_VISION;

    const targetDarkness = sabotaged
      ? SABOTAGED_DARKNESS
      : NORMAL_DARKNESS;

    currentVision +=
      (targetVision - currentVision) * 0.08;

    currentDarkness +=
      (targetDarkness - currentDarkness) * 0.08;

    const camera = scene.cameras.main;

    // Calculate player position relative
    // to the camera's visible world.

    const worldView = camera.worldView;

    const x =
      ((scene.playerX - worldView.x) /
        worldView.width) * width;

    const y =
      ((scene.playerY - worldView.y) /
        worldView.height) * height;

    if (!Number.isFinite(x) || !Number.isFinite(y)) {
      return;
    }

    const radius = height * currentVision;

    const color = sabotaged
      ? "5, 8, 14"
      : "85, 95, 105";

    overlay.style.background = `
      radial-gradient(
        circle ${radius}px at ${x}px ${y}px,
        rgba(${color}, 0) 0%,
        rgba(${color}, 0) 45%,
        rgba(${color}, ${currentDarkness * 0.3}) 70%,
        rgba(${color}, ${currentDarkness}) 100%
      )
    `;
  }

  scene.game.events.on("postrender", render);

  scene.events.once("shutdown", () => {
    scene.game.events.off("postrender", render);

    overlay.remove();
    warning.remove();
  });

  return {
    sabotageLights,
    restoreLights,
    isSabotaged: () => sabotaged
  };
}
