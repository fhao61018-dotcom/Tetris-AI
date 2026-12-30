import test from "node:test";
import assert from "node:assert/strict";
import { AIController } from "../src/ai/aiController.js";
import { findBestMove } from "../src/ai/search.js";
import { GameState } from "../src/core/gameState.js";
import { ActivePiece } from "../src/core/tetromino.js";

class FakeWorker {
  constructor({ respond = true } = {}) {
    this.listeners = new Map();
    this.respond = respond;
    this.messages = [];
    this.terminated = false;
  }

  addEventListener(type, listener) {
    if (!this.listeners.has(type)) {
      this.listeners.set(type, new Set());
    }
    this.listeners.get(type).add(listener);
  }

  emit(type, data) {
    for (const listener of this.listeners.get(type) ?? []) {
      listener(type === "error" ? data : { data });
    }
  }

  postMessage(message) {
    this.messages.push(message);
    if (!this.respond) {
      return;
    }
    const snapshot = message.snapshot;
    const decision = findBestMove({
      board: snapshot.board,
      pieceType: snapshot.activePiece.type,
      activePiece: snapshot.activePiece,
      nextPieceTypes: message.nextPieceTypes,
      beamWidth: message.beamWidth
    });
    this.emit("message", { requestId: message.requestId, decision });
  }

  terminate() {
    this.terminated = true;
  }
}

function createHarness({
  workerResponds = true,
  forceGameOverAfterDrop = false,
  game = new GameState({ seed: "ai-controller-test" })
} = {}) {
  game.status = "playing";
  const workers = [];
  const scheduled = new Map();
  let nextTimerId = 0;
  const actions = [];

  const controller = new AIController({
    getSnapshot: () => game.getSnapshot(),
    performAction(action) {
      actions.push(action);
      switch (action) {
        case "move-left":
          return game.move(-1, 0);
        case "move-right":
          return game.move(1, 0);
        case "rotate-clockwise":
          return game.rotate(1);
        case "rotate-counterclockwise":
          return game.rotate(-1);
        case "soft-drop":
          return game.softDrop();
        case "hard-drop":
          game.hardDrop();
          if (forceGameOverAfterDrop) {
            game.status = "game-over";
          }
          return true;
        default:
          return false;
      }
    },
    workerFactory() {
      const worker = new FakeWorker({ respond: workerResponds });
      workers.push(worker);
      return worker;
    },
    schedule(callback, delay) {
      const id = ++nextTimerId;
      scheduled.set(id, { callback, delay });
      return id;
    },
    cancelSchedule(id) {
      scheduled.delete(id);
    },
    speed: 10
  });

  return {
    actions,
    controller,
    game,
    scheduled,
    workers,
    runNext() {
      const [id, timer] = scheduled.entries().next().value ?? [];
      if (id === undefined) {
        return false;
      }
      scheduled.delete(id);
      timer.callback();
      return true;
    }
  };
}

test("AI controller uses a reachable plan and locks pieces through game actions", () => {
  const harness = createHarness();
  harness.controller.start();

  let lockedPieces = 0;
  for (let count = 0; count < 1000 && lockedPieces < 3; count += 1) {
    const previousBoard = JSON.stringify(harness.game.board.cells);
    assert.equal(harness.runNext(), true);
    if (harness.actions.at(-1) === "hard-drop" &&
        JSON.stringify(harness.game.board.cells) !== previousBoard) {
      lockedPieces += 1;
    }
  }

  assert.equal(lockedPieces, 3);
  assert.equal(harness.actions.filter((action) => action === "hard-drop").length, 3);
  assert.equal(harness.workers[0].messages[0].nextPieceTypes.length, 1);
  harness.controller.stop();
});

test("AI executes a selected placement that clears a line", () => {
  const game = new GameState({ width: 4, height: 4, seed: "ai-line-clear" });
  game.status = "playing";
  game.board.cells[3][2] = "J";
  game.board.cells[3][3] = "J";
  game.activePiece = new ActivePiece("O", 1, 0);
  const harness = createHarness({ game });
  harness.controller.start();

  for (let count = 0; count < 20 && game.lines === 0; count += 1) {
    assert.equal(harness.runNext(), true);
  }

  assert.equal(game.lines, 1);
  assert.ok(game.score >= 100);
  assert.ok(harness.actions.includes("hard-drop"));
  harness.controller.stop();
});

test("AI stops automatically when a hard drop ends the game", () => {
  const harness = createHarness({ forceGameOverAfterDrop: true });
  harness.controller.start();

  for (let count = 0; count < 100 && harness.controller.running; count += 1) {
    harness.runNext();
  }

  assert.equal(harness.game.status, "game-over");
  assert.equal(harness.controller.running, false);
  assert.equal(harness.actions.at(-1), "hard-drop");
});

test("stopping AI cancels pending operations and rejects late worker results", () => {
  const harness = createHarness({ workerResponds: false });
  harness.controller.start();
  const worker = harness.workers[0];
  const request = worker.messages[0];

  harness.controller.stop();
  worker.emit("message", {
    requestId: request.requestId,
    decision: {
      x: 0,
      rotation: 0,
      path: [],
      pieceType: harness.game.activePiece.type,
      clearedLines: 0,
      score: 0
    }
  });

  assert.equal(worker.terminated, true);
  assert.equal(harness.scheduled.size, 0);
  assert.deepEqual(harness.actions, []);
});

test("stopping AI after a decision cancels the queued action", () => {
  const harness = createHarness();
  harness.controller.start();
  assert.equal(harness.scheduled.size, 1);

  harness.controller.stop();

  assert.equal(harness.scheduled.size, 0);
  assert.equal(harness.runNext(), false);
  assert.deepEqual(harness.actions, []);
});

test("a decision is discarded when the active piece changes before execution", () => {
  const harness = createHarness();
  harness.controller.start();
  assert.equal(harness.scheduled.size, 1);

  assert.equal(harness.game.move(0, 1), true);
  assert.equal(harness.runNext(), true);

  assert.deepEqual(harness.actions, []);
  assert.equal(harness.workers[0].messages.length, 2);
  assert.equal(harness.scheduled.size, 1);
  harness.controller.stop();
});

test("reset invalidates the previous worker plan and starts a fresh search", () => {
  const harness = createHarness();
  harness.controller.start();
  const oldWorker = harness.workers[0];

  harness.game.reset("new-seed");
  harness.controller.onGameReset();

  assert.equal(oldWorker.terminated, true);
  assert.equal(harness.workers.length, 2);
  assert.equal(harness.scheduled.size, 1);
  assert.deepEqual(harness.actions, []);
  harness.controller.stop();
});

test("AI pause cancels its plan and resume decides from the current state", () => {
  const harness = createHarness();
  harness.controller.start();
  assert.equal(harness.scheduled.size, 1);

  harness.game.togglePause();
  harness.controller.pause();
  assert.equal(harness.scheduled.size, 0);
  assert.equal(harness.controller.paused, true);

  harness.game.togglePause();
  harness.controller.resume();
  assert.equal(harness.controller.paused, false);
  assert.equal(harness.workers.length, 2);
  assert.equal(harness.scheduled.size, 1);
  harness.controller.stop();
});

test("AI speed is clamped and converted to action delay", () => {
  const harness = createHarness();
  harness.controller.setSpeed(100);
  assert.equal(harness.controller.getActionDelay(), 72);
  harness.controller.setSpeed(0);
  assert.equal(harness.controller.getActionDelay(), 360);
});
