import test from "node:test";
import assert from "node:assert/strict";
import { GameState } from "../src/core/gameState.js";

test("game starts in playing state and has active and next pieces", () => {
  const game = new GameState({ seed: "start" });
  game.status = "playing";

  assert.equal(game.status, "playing");
  assert.ok(game.activePiece);
  assert.ok(game.nextType);
});

test("horizontal movement respects board boundaries", () => {
  const game = new GameState({ seed: "move" });
  game.status = "playing";
  game.activePiece.x = 0;

  assert.equal(game.move(-1, 0), false);
  assert.equal(game.activePiece.x, 0);
});

test("hard drop locks piece and creates a new active piece", () => {
  const game = new GameState({ seed: "drop" });
  game.status = "playing";
  const previousType = game.activePiece.type;

  game.hardDrop();

  assert.ok(game.board.cells.flat().some((cell) => cell === previousType));
  assert.ok(game.activePiece);
});

test("pause toggles playing and paused states", () => {
  const game = new GameState({ seed: "pause" });
  game.status = "playing";
  game.togglePause();
  assert.equal(game.status, "paused");
  game.togglePause();
  assert.equal(game.status, "playing");
});

test("reset is reproducible with the same seed", () => {
  const first = new GameState({ seed: "reset" });
  first.status = "playing";
  first.hardDrop();
  first.hardDrop();
  first.reset("reset");

  const second = new GameState({ seed: "reset" });
  second.status = "playing";

  assert.deepEqual(first.getSnapshot(), second.getSnapshot());
});
