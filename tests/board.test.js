import test from "node:test";
import assert from "node:assert/strict";
import { Board } from "../src/core/board.js";
import { ActivePiece } from "../src/core/tetromino.js";

test("board can place a piece inside an empty board", () => {
  const board = new Board(10, 20);
  assert.equal(board.canPlace(new ActivePiece("O", 4, 0)), true);
});

test("board rejects pieces outside horizontal and vertical boundaries", () => {
  const board = new Board(10, 20);
  assert.equal(board.canPlace(new ActivePiece("O", -1, 0)), false);
  assert.equal(board.canPlace(new ActivePiece("O", 9, 0)), false);
  assert.equal(board.canPlace(new ActivePiece("O", 4, 19)), false);
});

test("board rejects overlap with occupied cells", () => {
  const board = new Board(10, 20);
  board.cells[0][4] = "T";
  assert.equal(board.canPlace(new ActivePiece("O", 4, 0)), false);
});

test("board permits pieces partly above the visible top", () => {
  const board = new Board(10, 20);
  assert.equal(board.canPlace(new ActivePiece("I", 3, -1)), true);
});

test("clearFullLines removes lines and adds empty rows", () => {
  const board = new Board(10, 20);
  board.cells[18].fill("I");
  board.cells[19].fill("O");
  board.cells[17][0] = "T";

  const cleared = board.clearFullLines();

  assert.equal(cleared, 2);
  assert.equal(board.cells.length, 20);
  assert.equal(board.cells[0].every((cell) => cell === null), true);
  assert.equal(board.cells[19][0], "T");
});
