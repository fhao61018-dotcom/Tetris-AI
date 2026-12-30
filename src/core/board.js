import { BOARD_HEIGHT, BOARD_WIDTH } from "../config/gameConfig.js";

export class Board {
  constructor(width = BOARD_WIDTH, height = BOARD_HEIGHT) {
    this.width = width;
    this.height = height;
    this.cells = Array.from({ length: height }, () =>
      Array.from({ length: width }, () => null)
    );
  }

  clone() {
    const copy = new Board(this.width, this.height);
    copy.cells = this.cells.map((row) => [...row]);
    return copy;
  }

  isInside(x, y) {
    return x >= 0 && x < this.width && y >= 0 && y < this.height;
  }

  isOccupied(x, y) {
    return this.isInside(x, y) && this.cells[y][x] !== null;
  }

  canPlace(piece) {
    return piece.getCells().every((cell) => {
      if (cell.x < 0 || cell.x >= this.width || cell.y >= this.height) {
        return false;
      }
      return cell.y < 0 || !this.isOccupied(cell.x, cell.y);
    });
  }

  merge(piece) {
    for (const cell of piece.getCells()) {
      if (!this.isInside(cell.x, cell.y)) {
        return false;
      }
      this.cells[cell.y][cell.x] = piece.type;
    }
    return true;
  }

  clearFullLines() {
    const remaining = this.cells.filter((row) => row.some((cell) => cell === null));
    const cleared = this.height - remaining.length;
    while (remaining.length < this.height) {
      remaining.unshift(Array.from({ length: this.width }, () => null));
    }
    this.cells = remaining;
    return cleared;
  }

  isTopOccupied() {
    return this.cells[0].some((cell) => cell !== null);
  }

  reset() {
    this.cells = Array.from({ length: this.height }, () =>
      Array.from({ length: this.width }, () => null)
    );
  }
}
