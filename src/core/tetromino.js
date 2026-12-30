export const TETROMINO_TYPES = ["I", "J", "L", "O", "S", "T", "Z"];

export const TETROMINO_COLORS = {
  I: "#22d3ee",
  J: "#3b82f6",
  L: "#f97316",
  O: "#facc15",
  S: "#22c55e",
  T: "#a855f7",
  Z: "#ef4444"
};

const BASE_SHAPES = {
  I: [
    [0, 0, 0, 0],
    [1, 1, 1, 1],
    [0, 0, 0, 0],
    [0, 0, 0, 0]
  ],
  J: [
    [1, 0, 0],
    [1, 1, 1],
    [0, 0, 0]
  ],
  L: [
    [0, 0, 1],
    [1, 1, 1],
    [0, 0, 0]
  ],
  O: [
    [1, 1],
    [1, 1]
  ],
  S: [
    [0, 1, 1],
    [1, 1, 0],
    [0, 0, 0]
  ],
  T: [
    [0, 1, 0],
    [1, 1, 1],
    [0, 0, 0]
  ],
  Z: [
    [1, 1, 0],
    [0, 1, 1],
    [0, 0, 0]
  ]
};

export function rotateMatrixClockwise(matrix) {
  const height = matrix.length;
  const width = matrix[0].length;
  return Array.from({ length: width }, (_, y) =>
    Array.from({ length: height }, (_, x) => matrix[height - 1 - x][y])
  );
}

export function createRotations(type) {
  if (!BASE_SHAPES[type]) {
    throw new Error(`Unknown tetromino type: ${type}`);
  }

  let matrix = BASE_SHAPES[type].map((row) => [...row]);
  const rotations = [matrix];

  for (let index = 1; index < 4; index += 1) {
    matrix = rotateMatrixClockwise(matrix);
    const key = matrix.map((row) => row.join("")).join("/");
    if (!rotations.some((rotation) => rotation.map((row) => row.join("")).join("/") === key)) {
      rotations.push(matrix);
    }
  }

  return rotations;
}

export const TETROMINO_ROTATIONS = Object.fromEntries(
  TETROMINO_TYPES.map((type) => [type, createRotations(type)])
);

export class ActivePiece {
  constructor(type, x, y, rotation = 0) {
    this.type = type;
    this.x = x;
    this.y = y;
    this.rotation = rotation;
  }

  clone() {
    return new ActivePiece(this.type, this.x, this.y, this.rotation);
  }

  get matrix() {
    return TETROMINO_ROTATIONS[this.type][this.rotation];
  }

  getCells() {
    const cells = [];
    this.matrix.forEach((row, y) => {
      row.forEach((value, x) => {
        if (value) {
          cells.push({ x: this.x + x, y: this.y + y });
        }
      });
    });
    return cells;
  }
}
