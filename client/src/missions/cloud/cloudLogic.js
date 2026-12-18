export const CABLES = [
  { id: "red", name: "Red", symbol: "▲", color: "#ef6b77" },
  { id: "blue", name: "Blue", symbol: "●", color: "#6ca9ff" },
  { id: "green", name: "Green", symbol: "◆", color: "#67d39b" },
  { id: "yellow", name: "Yellow", symbol: "■", color: "#f5cc66" }
];
export const CATEGORIES = ["Images", "Documents", "Videos"];
export const FILES = [
  { id: "f1", name: "station-map.png", category: "Images" },
  { id: "f2", name: "crew-photo.jpg", category: "Images" },
  { id: "f3", name: "incident-report.pdf", category: "Documents" },
  { id: "f4", name: "server-notes.txt", category: "Documents" },
  { id: "f5", name: "security-feed.mp4", category: "Videos" },
  { id: "f6", name: "training-demo.mov", category: "Videos" }
];

export const BREAKERS = ["Reactor link", "Relay control", "Station grid"];
const IDS = ["network", "database", "security", "storage", "power"];
export function shuffle(values, rng = Math.random) {
  const copy = [...values];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}
export function createChallenge(missionId, rng = Math.random, challengeId = globalThis.crypto.randomUUID()) {
  if (!IDS.includes(missionId)) throw new Error("Unknown mission");
  const base = { missionId, challengeId };
  if (missionId === "network") return { ...base, left: shuffle(CABLES.map(c => c.id), rng), right: shuffle(CABLES.map(c => c.id), rng) };
  if (missionId === "database") return { ...base, sequence: Array.from({ length: 5 }, () => Math.floor(rng() * 4)) };
  if (missionId === "security") return { ...base, code: Array.from({ length: 4 }, () => Math.floor(rng() * 10)).join("") };
  if (missionId === "power") return { ...base, breakers: shuffle(BREAKERS, rng) };
  return { ...base, files: shuffle(FILES.map(({ id, name }) => ({ id, name })), rng) };
}
export function validateResponse(challenge, response) {
  if (!challenge || !response || !IDS.includes(challenge.missionId) ||
      response.challengeId !== challenge.challengeId || response.missionId !== challenge.missionId) return false;
  const a = response.answer;
  switch (challenge.missionId) {
    case "network":
      return Array.isArray(a) && a.length === 4 &&
        new Set(a.map(p => p?.[0])).size === 4 &&
        a.every(p => Array.isArray(p) && p.length === 2 && challenge.left.includes(p[0]) && challenge.right.includes(p[1]) && p[0] === p[1]);
    case "database":
      return Array.isArray(a) && a.length === challenge.sequence.length && a.every((v, i) => v === challenge.sequence[i]);
    case "security":
      return typeof a === "string" && /^\d{4}$/.test(a) && a === challenge.code;
    case "power":
      return Array.isArray(a) && a.length === BREAKERS.length && new Set(a).size === BREAKERS.length && a.every(id => challenge.breakers.includes(id) && BREAKERS.includes(id));
    case "storage":
      return Array.isArray(a) && a.length === FILES.length &&
        new Set(a.map(p => p?.[0])).size === FILES.length &&
        a.every(p => Array.isArray(p) && p.length === 2 && FILES.some(f => f.id === p[0] && f.category === p[1]));
    default:
      return false;
  }
}
