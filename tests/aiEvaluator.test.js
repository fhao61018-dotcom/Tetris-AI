import test from "node:test";
import assert from "node:assert/strict";
import { DEFAULT_WEIGHTS, evaluateBoard } from "../src/ai/evaluator.js";

test("evaluator calculates column heights, total height, maximum, holes and bumpiness", () => {
  const board = [
    [null, null, null, null],
    ["I", null, null, null],
    [null, null, null, null],
    ["I", null, "T", null]
  ];

  const result = evaluateBoard(board);

  assert.deepEqual(result.columnHeights, [3, 0, 1, 0]);
  assert.equal(result.totalHeight, 4);
  assert.equal(result.maxHeight, 3);
  assert.equal(result.holes, 1);
  assert.equal(result.bumpiness, 5);
});

test("line clears receive the configured positive weight", () => {
  const emptyBoard = Array.from({ length: 4 }, () => Array(4).fill(null));
  const withoutClear = evaluateBoard(emptyBoard, { linesCleared: 0 });
  const withClear = evaluateBoard(emptyBoard, { linesCleared: 2 });

  assert.equal(withClear.score - withoutClear.score, 2 * DEFAULT_WEIGHTS.linesCleared);
});

test("custom weights can change feature importance", () => {
  const board = [
    ["I", null],
    [null, null]
  ];
  const result = evaluateBoard(board, {
    weights: { totalHeight: 0, maxHeight: 0, holes: -10, bumpiness: 0, linesCleared: 0 }
  });

  assert.equal(result.score, -10);
  assert.equal(result.holes, 1);
});
