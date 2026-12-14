
import test from "node:test";
import assert from "node:assert/strict";

import {
  SERVER_COUNT,
  SERVER_STATUS,
  BOOT_DURATION,
  createPreviewChallenge,
  isValidChallenge,
  createMissionState,
  startBoot,
  updateBoot,
  cancelBoot,
  getRestoredCount,
  getMissionProgress,
  isMissionComplete,
  cancelMission,
  createMissionResponse,
  validatePreviewResponse
} from "../../src/missions/ec2/ec2Logic.js";

// ========================================
// TEST HELPER
// ========================================

function setup() {
  const challenge = createPreviewChallenge();
  const state = createMissionState(challenge);

  return { challenge, state };
}

function restoreAllServers(state) {
  for (const server of state.servers) {
    startBoot(state, server.id);
    updateBoot(state, server.id, BOOT_DURATION);
  }
}

// ========================================
// TEST 1 — VALID CHALLENGE
// ========================================

test("Creates a valid EC2 challenge", () => {
  const challenge = createPreviewChallenge();

  assert.equal(isValidChallenge(challenge), true);
  assert.equal(challenge.missionId, "ec2");
  assert.equal(challenge.servers.length, SERVER_COUNT);
});

// ========================================
// TEST 2 — INITIAL STATE
// ========================================

test("All six servers are initially offline", () => {
  const { state } = setup();

  assert.equal(state.servers.length, 6);
  assert.equal(getRestoredCount(state), 0);
  assert.equal(getMissionProgress(state), 0);

  for (const server of state.servers) {
    assert.equal(server.status, SERVER_STATUS.OFFLINE);
    assert.equal(server.progress, 0);
  }
});

// ========================================
// TEST 3 — START BOOT
// ========================================

test("An offline server can start booting", () => {
  const { state } = setup();

  const server = state.servers[0];

  assert.equal(startBoot(state, server.id), true);
  assert.equal(server.status, SERVER_STATUS.BOOTING);
});

// ========================================
// TEST 4 — SINGLE SERVER BOOT
// ========================================

test("Only one server can boot at a time", () => {
  const { state } = setup();

  assert.equal(
    startBoot(state, state.servers[0].id),
    true
  );

  assert.equal(
    startBoot(state, state.servers[1].id),
    false
  );
});

// ========================================
// TEST 5 — PARTIAL BOOT
// ========================================

test("An incomplete boot does not restore a server", () => {
  const { state } = setup();

  const server = state.servers[0];

  startBoot(state, server.id);

  updateBoot(
    state,
    server.id,
    BOOT_DURATION / 2
  );

  assert.equal(server.progress, 50);
  assert.equal(server.status, SERVER_STATUS.BOOTING);
  assert.equal(getRestoredCount(state), 0);
});

// ========================================
// TEST 6 — INTERRUPTED BOOT
// ========================================

test("Releasing early resets boot progress", () => {
  const { state } = setup();

  const server = state.servers[0];

  startBoot(state, server.id);
  updateBoot(state, server.id, 500);
  cancelBoot(state, server.id);

  assert.equal(server.progress, 0);
  assert.equal(server.status, SERVER_STATUS.OFFLINE);
});

// ========================================
// TEST 7 — SUCCESSFUL BOOT
// ========================================

test("A completed boot restores the server", () => {
  const { state } = setup();

  const server = state.servers[0];

  startBoot(state, server.id);
  updateBoot(state, server.id, BOOT_DURATION);

  assert.equal(server.progress, 100);
  assert.equal(server.status, SERVER_STATUS.RUNNING);
  assert.equal(getRestoredCount(state), 1);
});

// ========================================
// TEST 8 — DUPLICATE RESTORATION
// ========================================

test("A restored server cannot be restored twice", () => {
  const { state } = setup();

  const server = state.servers[0];

  startBoot(state, server.id);
  updateBoot(state, server.id, BOOT_DURATION);

  assert.equal(startBoot(state, server.id), false);
  assert.equal(getRestoredCount(state), 1);
  assert.equal(state.restoredOrder.length, 1);
});

// ========================================
// TEST 9 — INCOMPLETE MISSION
// ========================================

test("An incomplete mission cannot submit completion", () => {
  const { state } = setup();

  assert.equal(isMissionComplete(state), false);
  assert.equal(createMissionResponse(state), null);
});

// ========================================
// TEST 10 — COMPLETE MISSION
// ========================================

test("Restoring all six servers completes the mission", () => {
  const { challenge, state } = setup();

  restoreAllServers(state);

  assert.equal(getRestoredCount(state), 6);
  assert.equal(getMissionProgress(state), 100);
  assert.equal(isMissionComplete(state), true);

  const submission = createMissionResponse(state);

  assert.equal(
    validatePreviewResponse(challenge, submission),
    true
  );
});

// ========================================
// TEST 11 — CANCEL MISSION
// ========================================

test("Cancelling a mission prevents completion", () => {
  const { state } = setup();

  const server = state.servers[0];

  startBoot(state, server.id);
  updateBoot(state, server.id, 500);

  cancelMission(state);

  assert.equal(state.cancelled, true);
  assert.equal(server.status, SERVER_STATUS.OFFLINE);
  assert.equal(server.progress, 0);
  assert.equal(isMissionComplete(state), false);
  assert.equal(createMissionResponse(state), null);
  assert.equal(startBoot(state, server.id), false);
});

// ========================================
// TEST 12 — INVALID SERVER ID
// ========================================

test("An unknown server ID is rejected", () => {
  const { state } = setup();

  assert.equal(
    startBoot(state, "invalid-server"),
    false
  );
});

// ========================================
// TEST 13 — INVALID SUBMISSION
// ========================================

test("Duplicate server IDs in a submission are rejected", () => {
  const { challenge } = setup();

  const submission = {
    missionId: "ec2",
    challengeId: challenge.challengeId,
    response: {
      restoredServerIds: Array(6).fill(
        challenge.servers[0].id
      )
    }
  };

  assert.equal(
    validatePreviewResponse(challenge, submission),
    false
  );
});

// ========================================
// TEST 14 — WRONG CHALLENGE ID
// ========================================

test("A response for a different challenge is rejected", () => {
  const { challenge, state } = setup();

  restoreAllServers(state);

  const submission = createMissionResponse(state);

  submission.challengeId = "wrong-challenge";

  assert.equal(
    validatePreviewResponse(challenge, submission),
    false
  );
});

// ========================================
// TEST 15 — INVALID CHALLENGE
// ========================================

test("Invalid challenges cannot initialize missions", () => {
  assert.equal(isValidChallenge(null), false);

  assert.throws(
    () => createMissionState(null),
    /Invalid EC2 challenge/
  );
});

// ========================================
// TEST 16 — REOPEN AFTER CANCELLATION
// ========================================

test("A reopened mission starts with fresh progress", () => {
  const { challenge, state } = setup();

  startBoot(state, state.servers[0].id);
  updateBoot(state, state.servers[0].id, BOOT_DURATION);

  cancelMission(state);

  const newState = createMissionState(challenge);

  assert.equal(newState.cancelled, false);
  assert.equal(getRestoredCount(newState), 0);
  assert.equal(getMissionProgress(newState), 0);
});
