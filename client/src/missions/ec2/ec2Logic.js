// ========================================
// EC2 MISSION — GAME LOGIC
// System Breach | Cloud Station 01
// ========================================

export const SERVER_COUNT = 6;

export const SERVER_STATUS = Object.freeze({
  OFFLINE: "offline",
  BOOTING: "booting",
  RUNNING: "running"
});

export const BOOT_DURATION = 1500;

// ========================================
// CREATE DEVELOPMENT CHALLENGE
// ========================================

// This is for local testing only.
// Production challenges will come from the backend.

export function createPreviewChallenge() {

  return {
    missionId: "ec2",

    challengeId: crypto.randomUUID(),

    servers: Array.from(
      { length: SERVER_COUNT },
      (_, index) => ({
        id: `ec2-${String(index + 1).padStart(2, "0")}`,
        name: `EC2 Instance ${index + 1}`
      })
    )
  };

}

// ========================================
// VALIDATE CHALLENGE
// ========================================

export function isValidChallenge(challenge) {

  if (
    !challenge ||
    challenge.missionId !== "ec2" ||
    typeof challenge.challengeId !== "string" ||
    !challenge.challengeId ||
    !Array.isArray(challenge.servers) ||
    challenge.servers.length !== SERVER_COUNT
  ) {
    return false;
  }

  const ids = new Set();

  for (const server of challenge.servers) {

    if (
      !server ||
      typeof server.id !== "string" ||
      !server.id ||
      typeof server.name !== "string" ||
      ids.has(server.id)
    ) {
      return false;
    }

    ids.add(server.id);

  }

  return true;

}

// ========================================
// CREATE INITIAL MISSION STATE
// ========================================

export function createMissionState(challenge) {

  if (!isValidChallenge(challenge)) {
    throw new Error("Invalid EC2 challenge");
  }

  return {

    missionId: challenge.missionId,

    challengeId: challenge.challengeId,

    servers: challenge.servers.map(server => ({

      id: server.id,

      name: server.name,

      status: SERVER_STATUS.OFFLINE,

      progress: 0

    })),

    restoredOrder: [],

    cancelled: false

  };

}

// ========================================
// START SERVER BOOT
// ========================================

export function startBoot(state, serverId) {

  if (state.cancelled || isMissionComplete(state)) {
    return false;
  }

  const server = state.servers.find(
    item => item.id === serverId
  );

  if (
    !server ||
    server.status !== SERVER_STATUS.OFFLINE
  ) {
    return false;
  }

  // Restore one instance at a time.

  const anotherServerBooting = state.servers.some(
    item => item.status === SERVER_STATUS.BOOTING
  );

  if (anotherServerBooting) {
    return false;
  }

  server.status = SERVER_STATUS.BOOTING;

  server.progress = 0;

  return true;

}

// ========================================
// UPDATE BOOT PROGRESS
// ========================================

export function updateBoot(
  state,
  serverId,
  elapsedMilliseconds
) {

  if (
    state.cancelled ||
    !Number.isFinite(elapsedMilliseconds) ||
    elapsedMilliseconds < 0
  ) {
    return false;
  }

  const server = state.servers.find(
    item => item.id === serverId
  );

  if (
    !server ||
    server.status !== SERVER_STATUS.BOOTING
  ) {
    return false;
  }

  const progress = Math.min(
    100,
    (elapsedMilliseconds / BOOT_DURATION) * 100
  );

  server.progress = Math.max(
    server.progress,
    progress
  );

  if (server.progress >= 100) {

    server.progress = 100;

    server.status = SERVER_STATUS.RUNNING;

    state.restoredOrder.push(server.id);

  }

  return true;

}

// ========================================
// CANCEL AN UNFINISHED BOOT
// ========================================

export function cancelBoot(state, serverId) {

  const server = state.servers.find(
    item => item.id === serverId
  );

  if (
    !server ||
    server.status !== SERVER_STATUS.BOOTING
  ) {
    return false;
  }

  server.status = SERVER_STATUS.OFFLINE;

  server.progress = 0;

  return true;

}

// ========================================
// COUNT RESTORED SERVERS
// ========================================

export function getRestoredCount(state) {

  return state.servers.filter(
    server => server.status === SERVER_STATUS.RUNNING
  ).length;

}

// ========================================
// GET TOTAL MISSION PROGRESS
// ========================================

export function getMissionProgress(state) {

  return Math.round(
    (getRestoredCount(state) / SERVER_COUNT) * 100
  );

}

// ========================================
// CHECK MISSION COMPLETION
// ========================================

export function isMissionComplete(state) {

  return (
    !state.cancelled &&
    state.servers.length === SERVER_COUNT &&
    state.servers.every(
      server => server.status === SERVER_STATUS.RUNNING
    )
  );

}

// ========================================
// CANCEL MISSION
// ========================================

export function cancelMission(state) {

  for (const server of state.servers) {

    if (server.status === SERVER_STATUS.BOOTING) {

      server.status = SERVER_STATUS.OFFLINE;

      server.progress = 0;

    }

  }

  state.cancelled = true;

}

// ========================================
// BUILD STRUCTURED MISSION RESPONSE
// ========================================

export function createMissionResponse(state) {

  if (!isMissionComplete(state)) {
    return null;
  }

  return {

    missionId: state.missionId,

    challengeId: state.challengeId,

    response: {

      restoredServerIds: [...state.restoredOrder]

    }

  };

}

// ========================================
// DEVELOPMENT-ONLY RESPONSE VALIDATION
// ========================================

// This is NOT authoritative server validation.
// Used only by the isolated mission preview.

export function validatePreviewResponse(
  challenge,
  submission
) {

  if (!isValidChallenge(challenge)) {
    return false;
  }

  if (
    !submission ||
    submission.missionId !== challenge.missionId ||
    submission.challengeId !== challenge.challengeId
  ) {
    return false;
  }

  const restoredIds =
    submission.response?.restoredServerIds;

  if (
    !Array.isArray(restoredIds) ||
    restoredIds.length !== SERVER_COUNT
  ) {
    return false;
  }

  const uniqueIds = new Set(restoredIds);

  if (uniqueIds.size !== SERVER_COUNT) {
    return false;
  }

  return challenge.servers.every(
    server => uniqueIds.has(server.id)
  );

}