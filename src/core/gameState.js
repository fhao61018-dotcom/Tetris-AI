import { BOARD_HEIGHT, BOARD_WIDTH, SOFT_DROP_SCORE, HARD_DROP_SCORE } from "../config/gameConfig.js";
import { ActivePiece, TETROMINO_ROTATIONS } from "./tetromino.js";
import { Board } from "./board.js";
import { PieceBag } from "./pieceBag.js";
import { calculateLineScore } from "./scoring.js";

export class GameState {
  constructor({ width = BOARD_WIDTH, height = BOARD_HEIGHT, seed = "tetris-ai" } = {}) {
    this.board = new Board(width, height);
    this.bag = new PieceBag(seed);
    this.seed = seed;
    this.activePiece = null;
    this.nextType = null;
    this.score = 0;
    this.lines = 0;
    this.level = 1;
    this.status = "ready";
    this.spawn();
  }

  setSeed(seed) {
    this.seed = seed;
    this.bag.setSeed(seed);
  }

  getDropInterval() {
    return Math.max(80, 800 - (this.level - 1) * 65);
  }

  spawn() {
    if (!this.nextType) {
      this.nextType = this.bag.next();
    }

    const type = this.nextType;
    this.nextType = this.bag.next();
    const matrix = TETROMINO_ROTATIONS[type][0];
    const x = Math.floor((this.board.width - matrix[0].length) / 2);
    const y = type === "I" ? -1 : 0;

    this.activePiece = new ActivePiece(type, x, y, 0);
    if (!this.activePiece.getCells().every((cell) =>
      cell.y < 0 || (this.board.isInside(cell.x, cell.y) && !this.board.isOccupied(cell.x, cell.y))
    )) {
      this.status = "game-over";
      return false;
    }
    return true;
  }

  start() {
    if (this.status === "ready" || this.status === "game-over") {
      this.reset();
    }
    this.status = "playing";
  }

  reset(seed = this.seed) {
    this.board.reset();
    this.bag = new PieceBag(seed);
    this.seed = seed;
    this.activePiece = null;
    this.nextType = null;
    this.score = 0;
    this.lines = 0;
    this.level = 1;
    this.status = "playing";
    this.spawn();
  }

  togglePause() {
    if (this.status === "playing") {
      this.status = "paused";
    } else if (this.status === "paused") {
      this.status = "playing";
    }
  }

  move(deltaX, deltaY) {
    if (this.status !== "playing" || !this.activePiece) {
      return false;
    }

    const moved = this.activePiece.clone();
    moved.x += deltaX;
    moved.y += deltaY;
    if (this.board.canPlace(moved)) {
      this.activePiece = moved;
      return true;
    }
    return false;
  }

  rotate(direction = 1) {
    if (this.status !== "playing" || !this.activePiece) {
      return false;
    }
    if (this.activePiece.type === "O") {
      return true;
    }

    const original = this.activePiece.clone();
    const rotationCount = TETROMINO_ROTATIONS[original.type].length;
    const nextRotation = (original.rotation + direction + rotationCount) % rotationCount;
    const kicks = [0, -1, 1, -2, 2];

    for (const kick of kicks) {
      const candidate = original.clone();
      candidate.rotation = nextRotation;
      candidate.x += kick;
      if (this.board.canPlace(candidate)) {
        this.activePiece = candidate;
        return true;
      }
    }
    return false;
  }

  softDrop() {
    if (this.move(0, 1)) {
      this.score += SOFT_DROP_SCORE;
      return true;
    }
    this.lockActivePiece();
    return false;
  }

  hardDrop() {
    if (this.status !== "playing" || !this.activePiece) {
      return 0;
    }

    let distance = 0;
    while (this.move(0, 1)) {
      distance += 1;
    }
    this.score += distance * HARD_DROP_SCORE;
    this.lockActivePiece();
    return distance;
  }

  tick() {
    if (this.status !== "playing") {
      return;
    }
    if (!this.move(0, 1)) {
      this.lockActivePiece();
    }
  }

  lockActivePiece() {
    if (!this.activePiece) {
      return;
    }

    if (!this.board.merge(this.activePiece)) {
      this.status = "game-over";
      return;
    }

    const cleared = this.board.clearFullLines();
    if (cleared > 0) {
      this.lines += cleared;
      this.score += calculateLineScore(cleared, this.level);
      this.level = Math.floor(this.lines / 10) + 1;
    }

    if (!this.spawn()) {
      this.status = "game-over";
    }
  }

  getGhostPiece() {
    if (!this.activePiece) {
      return null;
    }
    const ghost = this.activePiece.clone();
    while (true) {
      const next = ghost.clone();
      next.y += 1;
      if (!this.board.canPlace(next)) {
        break;
      }
      ghost.y += 1;
    }
    return ghost;
  }

  getSnapshot() {
    return {
      board: this.board.clone().cells,
      activePiece: this.activePiece ? {
        type: this.activePiece.type,
        x: this.activePiece.x,
        y: this.activePiece.y,
        rotation: this.activePiece.rotation
      } : null,
      nextType: this.nextType,
      score: this.score,
      level: this.level,
      lines: this.lines,
      status: this.status
    };
  }
}
