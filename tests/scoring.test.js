import test from "node:test";
import assert from "node:assert/strict";
import { calculateLineScore, LINE_SCORE } from "../src/core/scoring.js";

test("line score table covers single through tetris", () => {
  assert.deepEqual(LINE_SCORE, [0, 100, 300, 500, 800]);
});

test("line score includes the current level", () => {
  assert.equal(calculateLineScore(1, 1), 100);
  assert.equal(calculateLineScore(4, 3), 2400);
});
