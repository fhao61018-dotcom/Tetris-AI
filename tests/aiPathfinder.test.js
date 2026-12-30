import test from "node:test";
import assert from "node:assert/strict";
import { findActionPath } from "../src/ai/pathfinder.js";
import { Board } from "../src/core/board.js";
import { ActivePiece } from "../src/core/tetromino.js";
import { GameState } from "../src/core/gameState.js";

test("pathfinder returns executable steps for a reachable landing", () => {
  const board = new Board(6, 8);
  const startPiece = new ActivePiece("O", 2, 0);
  const path = findActionPath({
    board,
    pieceType: "O",
    startPiece,
    target: { x: 0, rotation: 0 }
  });

  assert.deepEqual(path.map((step) => step.action), ["move-left", "move-left"]);
  assert.deepEqual(path.at(-1).piece, { type: "O", x: 0, y: 0, rotation: 0 });
});

test("pathfinder mirrors the game's collision-triggered rotation kick", () => {
  const board = new Board(6, 8);
  board.cells[0][2] = "X";
  const startPiece = new ActivePiece("J", 0, 0);
  const path = findActionPath({
    board,
    pieceType: "J",
    startPiece,
    target: { x: -1, rotation: 1 }
  });

  assert.ok(path);
  assert.equal(path[0].action, "rotate-clockwise");
  assert.equal(path[0].piece.x, -1);

  const game = new GameState({ width: 6, height: 8 });
  game.status = "playing";
  game.board.cells = board.cells.map((row) => [...row]);
  game.activePiece = startPiece.clone();

  assert.equal(game.rotate(1), true);
  assert.deepEqual(game.activePiece, new ActivePiece("J", -1, 0, 1));
  assert.deepEqual(path[0].piece, {
    type: game.activePiece.type,
    x: game.activePiece.x,
    y: game.activePiece.y,
    rotation: game.activePiece.rotation
  });
});

test("pathfinder rejects a target that cannot be reached without crossing a stack", () => {
  const board = new Board(6, 6);
  for (let y = 0; y < 5; y += 1) {
    board.cells[y][2] = "J";
  }

  const path = findActionPath({
    board,
    pieceType: "O",
    startPiece: new ActivePiece("O", 0, 0),
    target: { x: 3, rotation: 0 }
  });

  assert.equal(path, null);
});
