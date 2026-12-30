import test from "node:test";
import assert from "node:assert/strict";
import {
  TETROMINO_TYPES,
  TETROMINO_ROTATIONS,
  createRotations,
  rotateMatrixClockwise
} from "../src/core/tetromino.js";

test("there are exactly seven tetromino types", () => {
  assert.deepEqual(TETROMINO_TYPES, ["I", "J", "L", "O", "S", "T", "Z"]);
});

test("every tetromino has four cells in every unique rotation", () => {
  for (const type of TETROMINO_TYPES) {
    for (const matrix of TETROMINO_ROTATIONS[type]) {
      const cellCount = matrix.flat().filter(Boolean).length;
      assert.equal(cellCount, 4, `${type} should contain four cells`);
    }
  }
});

test("clockwise rotation returns a rotated matrix", () => {
  assert.deepEqual(
    rotateMatrixClockwise([
      [1, 0],
      [1, 0]
    ]),
    [
      [1, 1],
      [0, 0]
    ]
  );
});

test("O tetromino has a single unique rotation", () => {
  assert.equal(createRotations("O").length, 1);
});
