import { Board } from "../core/board.js";
import { ActivePiece, TETROMINO_ROTATIONS } from "../core/tetromino.js";

const ROTATION_KICKS = [0, -1, 1, -2, 2];
const ACTIONS = [
  { action: "rotate-clockwise", rotationDirection: 1 },
  { action: "rotate-counterclockwise", rotationDirection: -1 },
  { action: "move-left", deltaX: -1 },
  { action: "move-right", deltaX: 1 },
  { action: "soft-drop", deltaY: 1 }
];

function createBoard(boardData) {
  if (boardData instanceof Board) {
    return boardData;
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

function pieceKey(piece) {
  return `${piece.x},${piece.y},${piece.rotation}`;
}

function rotatePiece(board, piece, direction) {
  if (piece.type === "O") {
    return null;
  }

  const rotationCount = TETROMINO_ROTATIONS[piece.type].length;
  const rotation = (piece.rotation + direction + rotationCount) % rotationCount;
  for (const kick of ROTATION_KICKS) {
    const candidate = piece.clone();
    candidate.rotation = rotation;
    candidate.x += kick;
    if (board.canPlace(candidate)) {
      return candidate;
    }
  }
  return null;
}

function applyAction(board, piece, transition) {
  if (transition.rotationDirection) {
    const rotated = rotatePiece(board, piece, transition.rotationDirection);
    return rotated && pieceKey(rotated) !== pieceKey(piece) ? rotated : null;
  }

  const candidate = piece.clone();
  candidate.x += transition.deltaX ?? 0;
  candidate.y += transition.deltaY ?? 0;
  return board.canPlace(candidate) ? candidate : null;
}

function matchesTarget(piece, target) {
  return piece.x === target.x && piece.rotation === target.rotation;
}

export function findActionPath({ board: boardData, pieceType, startPiece, target }) {
  const board = createBoard(boardData);
  if (!TETROMINO_ROTATIONS[pieceType]) {
    throw new Error(`Unknown tetromino type: ${pieceType}`);
  }
  if (!startPiece || !Number.isInteger(startPiece.x) || !Number.isInteger(startPiece.y) ||
      !Number.isInteger(startPiece.rotation) || !Number.isInteger(target?.x) ||
      !Number.isInteger(target?.rotation)) {
    throw new TypeError("startPiece and target must include integer x, y, and rotation values");
  }

  const initialPiece = new ActivePiece(pieceType, startPiece.x, startPiece.y, startPiece.rotation);
  if (!board.canPlace(initialPiece)) {
    return null;
  }
  if (matchesTarget(initialPiece, target)) {
    return [];
  }

  const queue = [{ piece: initialPiece, path: [] }];
  const visited = new Set([pieceKey(initialPiece)]);

  for (let cursor = 0; cursor < queue.length; cursor += 1) {
    const current = queue[cursor];

    for (const transition of ACTIONS) {
      const nextPiece = applyAction(board, current.piece, transition);
      if (!nextPiece) {
        continue;
      }

      const key = pieceKey(nextPiece);
      if (visited.has(key)) {
        continue;
      }
      visited.add(key);

      const step = {
        action: transition.action,
        piece: {
          type: nextPiece.type,
          x: nextPiece.x,
          y: nextPiece.y,
          rotation: nextPiece.rotation
        }
      };
      const path = [...current.path, step];

      if (matchesTarget(nextPiece, target)) {
        return path;
      }

      queue.push({ piece: nextPiece, path });
    }
  }

  return null;
}
