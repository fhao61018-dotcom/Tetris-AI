import test from "node:test";
import assert from "node:assert/strict";
import { PieceBag } from "../src/core/pieceBag.js";
import { TETROMINO_TYPES } from "../src/core/tetromino.js";

test("piece bags contain each tetromino exactly once", () => {
  const bag = new PieceBag("test-seed");
  const pieces = Array.from({ length: 7 }, () => bag.next());

  assert.deepEqual([...pieces].sort(), [...TETROMINO_TYPES].sort());
});

test("the same seed produces the same sequence", () => {
  const first = new PieceBag("reproducible");
  const second = new PieceBag("reproducible");

  const firstSequence = Array.from({ length: 21 }, () => first.next());
  const secondSequence = Array.from({ length: 21 }, () => second.next());

  assert.deepEqual(firstSequence, secondSequence);
});

test("changing seed produces a reset bag", () => {
  const bag = new PieceBag("seed-a");
  const sequenceA = Array.from({ length: 7 }, () => bag.next());
  bag.setSeed("seed-b");
  const sequenceB = Array.from({ length: 7 }, () => bag.next());

  assert.notDeepEqual(sequenceA, sequenceB);
});
