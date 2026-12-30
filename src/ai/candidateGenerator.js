import { Board } from "../core/board.js";
import { ActivePiece, TETROMINO_ROTATIONS } from "../core/tetromino.js";

function createBoard(boardData) {
  if (boardData instanceof Board) {
    return boardData.clone();
  }

  if (!Array.isArray(boardData) || boardData.length === 0 || !Array.isArray(boardData[0])) {
    throw new TypeError("board must be a Board instance or a non-empty matrix");
  }

  const width = boardData[0].length;
  if (width === 0 || boardData.some((row) => !Array.isArray(row) || row.length !== width)) {
    throw new TypeError("board matrix must be rectangular and non-empty");
  }

  const board = new Board(width, boardData.length);
  board.cells = boardData.map((row) => [...row]);
  return board;
}

function getOccupiedCells(matrix) {
  const cells = [];
  matrix.forEach((row, y) => {
    row.forEach((value, x) => {
      if (value) {
        cells.push({ x, y });
      }
    });
  });
  return cells;
}

function getShapeKey(cells) {
  const minX = Math.min(...cells.map((cell) => cell.x));
  const minY = Math.min(...cells.map((cell) => cell.y));
  return cells
    .map((cell) => `${cell.x - minX},${cell.y - minY}`)
    .sort()
    .join(";");
}

function getUniqueRotations(pieceType) {
  const rotations = TETROMINO_ROTATIONS[pieceType];
  if (!rotations) {
    throw new Error(`Unknown tetromino type: ${pieceType}`);
  }

  const seenShapes = new Set();
  return rotations.flatMap((matrix, rotation) => {
    const cells = getOccupiedCells(matrix);
    const key = getShapeKey(cells);
    if (seenShapes.has(key)) {
      return [];
    }
    seenShapes.add(key);
    return [{ matrix, rotation, cells }];
  });
}

export function generateCandidates({ board: boardData, pieceType }) {
  const sourceBoard = createBoard(boardData);
  const candidates = [];

  for (const { matrix, rotation, cells } of getUniqueRotations(pieceType)) {
    const minX = Math.min(...cells.map((cell) => cell.x));
    const maxX = Math.max(...cells.map((cell) => cell.x));

    for (let x = -minX; x <= sourceBoard.width - 1 - maxX; x += 1) {
      const piece = new ActivePiece(pieceType, x, -matrix.length, rotation);
      if (!sourceBoard.canPlace(piece)) {
        continue;
      }

      while (sourceBoard.canPlace(new ActivePiece(pieceType, x, piece.y + 1, rotation))) {
        piece.y += 1;
      }

      const landingCells = piece.getCells();
      if (landingCells.some((cell) => cell.y < 0 || cell.y >= sourceBoard.height)) {
        continue;
      }

      const resultBoard = sourceBoard.clone();
      if (!resultBoard.merge(piece)) {
        continue;
      }

      const clearedLines = resultBoard.clearFullLines();
      candidates.push({
        pieceType,
        rotation,
        x,
        y: piece.y,
        clearedLines,
        board: resultBoard.cells
      });
    }
  }

  return candidates;
}
