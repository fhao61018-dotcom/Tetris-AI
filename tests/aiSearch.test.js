import test from "node:test";
import assert from "node:assert/strict";
import { findBestMove } from "../src/ai/search.js";
import { Board } from "../src/core/board.js";

test("search chooses a placement that clears a completed row", () => {
  const board = new Board(4, 4);
  board.cells[3][2] = "J";
  board.cells[3][3] = "J";

  const bestMove = findBestMove({ board, pieceType: "O" });

  assert.ok(bestMove);
  assert.equal(bestMove.clearedLines, 1);
  assert.ok([0, 1].includes(bestMove.x));
  assert.equal(bestMove.rotation, 0);
  assert.equal(typeof bestMove.score, "number");
});

test("search returns null when there are no legal placements", () => {
  const board = new Board(4, 4);
  board.cells.forEach((row) => row.fill("T"));

  assert.equal(findBestMove({ board, pieceType: "O" }), null);
});

test("the same input produces the same decision", () => {
  const board = new Board(10, 20);
  board.cells[19][0] = "J";
  board.cells[19][1] = "J";
  const input = { board: board.cells, pieceType: "T" };

  assert.deepEqual(findBestMove(input), findBestMove(input));
});

test("search evaluates the current piece and the next preview piece", () => {
  const board = new Board(10, 20);
  const decision = findBestMove({
    board,
    pieceType: "T",
    nextPieceTypes: ["I"]
  });

  assert.ok(decision);
  assert.equal(decision.pieceType, "T");
  assert.equal(decision.searchedPieces, 2);
  assert.ok(Array.isArray(decision.path));
});

test("search uses the actual active position when validating a route", () => {
  const board = new Board(6, 8);
  const activePiece = { type: "O", x: 2, y: 1, rotation: 0 };
  const decision = findBestMove({
    board,
    pieceType: "O",
    activePiece
  });

  assert.ok(decision);
  assert.ok(decision.path.every((step) => step.piece.y >= activePiece.y));
});
