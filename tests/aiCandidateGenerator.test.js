import test from "node:test";
import assert from "node:assert/strict";
import { generateCandidates } from "../src/ai/candidateGenerator.js";
import { Board } from "../src/core/board.js";
import { ActivePiece } from "../src/core/tetromino.js";

test("candidate generator returns legal landing positions", () => {
  const board = new Board(6, 8);
  const candidates = generateCandidates({ board, pieceType: "O" });

  assert.equal(candidates.length, 5);
  for (const candidate of candidates) {
    const piece = new ActivePiece("O", candidate.x, candidate.y, candidate.rotation);
    assert.equal(board.canPlace(piece), true);
    assert.equal(board.canPlace(new ActivePiece("O", candidate.x, candidate.y + 1, candidate.rotation)), false);
    assert.equal(candidate.board.length, board.height);
    assert.ok(candidate.board.every((row) => row.length === board.width));
  }
});

test("equivalent rotations are returned only once", () => {
  const board = new Board(10, 20);
  const candidates = generateCandidates({ board, pieceType: "I" });
  const rotations = new Set(candidates.map((candidate) => candidate.rotation));

  assert.deepEqual([...rotations], [0, 1]);
  assert.equal(candidates.length, 17);
});

test("candidate simulation respects existing stack collisions without mutating input", () => {
  const board = new Board(4, 6);
  board.cells[5][0] = "J";
  const original = board.clone().cells;

  const candidates = generateCandidates({ board, pieceType: "O" });
  const blockedLeftCandidate = candidates.find((candidate) => candidate.x === 0);

  assert.ok(blockedLeftCandidate);
  assert.equal(blockedLeftCandidate.y, 3);
  assert.equal(blockedLeftCandidate.board[5][0], "J");
  assert.deepEqual(board.cells, original);
});

test("candidate simulation reports completed line clears", () => {
  const board = new Board(4, 4);
  board.cells[3][2] = "J";
  board.cells[3][3] = "J";

  const candidates = generateCandidates({ board, pieceType: "O" });
  const clearingCandidate = candidates.find((candidate) => candidate.x === 0);

  assert.ok(clearingCandidate);
  assert.equal(clearingCandidate.clearedLines, 1);
  assert.ok(clearingCandidate.board[0].every((cell) => cell === null));
});

test("a full board has no legal placement candidates", () => {
  const board = new Board(4, 4);
  board.cells.forEach((row) => row.fill("T"));

  assert.deepEqual(generateCandidates({ board, pieceType: "O" }), []);
});
