import { TETROMINO_TYPES } from "./tetromino.js";
import { createSeededRandom } from "./randomSeed.js";

export class PieceBag {
  constructor(seed = "tetris-ai", randomFactory = createSeededRandom) {
    this.seed = seed;
    this.random = randomFactory(seed);
    this.queue = [];
  }

  setSeed(seed) {
    this.seed = seed;
    this.random = createSeededRandom(seed);
    this.queue = [];
  }

  refill() {
    const bag = [...TETROMINO_TYPES];
    for (let index = bag.length - 1; index > 0; index -= 1) {
      const swapIndex = Math.floor(this.random() * (index + 1));
      [bag[index], bag[swapIndex]] = [bag[swapIndex], bag[index]];
    }
    this.queue.push(...bag);
  }

  next() {
    if (this.queue.length === 0) {
      this.refill();
    }
    return this.queue.shift();
  }

  peek(count = 1) {
    while (this.queue.length < count) {
      this.refill();
    }
    return this.queue.slice(0, count);
  }
}
