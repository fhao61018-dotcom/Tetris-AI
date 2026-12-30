import { generateCandidates } from "./candidateGenerator.js";
import { evaluateBoard } from "./evaluator.js";
import { findActionPath } from "./pathfinder.js";
import { TETROMINO_ROTATIONS } from "../core/tetromino.js";

function getSpawnPiece(pieceType, boardWidth) {
  const matrix = TETROMINO_ROTATIONS[pieceType][0];
  return {
    type: pieceType,
    x: Math.floor((boardWidth - matrix[0].length) / 2),
    y: pieceType === "I" ? -1 : 0,
    rotation: 0
  };
}

function compareNodes(left, right) {
  return right.score - left.score || left.order - right.order;
}

function getBoardMatrix(board) {
  const matrix = Array.isArray(board) ? board : board?.cells;
  if (!Array.isArray(matrix) || matrix.length === 0 || !Array.isArray(matrix[0])) {
    throw new TypeError("board must be a non-empty matrix");
  }
  return matrix;
}

function createDecision(node, searchedPieces) {
  return {
    ...node.firstMove,
    score: node.score,
    evaluation: node.evaluation,
    searchedPieces
  };
}

export function findBestMove({
  board,
  pieceType,
  activePiece,
  nextPieceTypes = [],
  weights,
  beamWidth = 8
} = {}) {
  const boardMatrix = getBoardMatrix(board);
  if (!TETROMINO_ROTATIONS[pieceType]) {
    throw new Error(`Unknown tetromino type: ${pieceType}`);
  }
  if (!Number.isInteger(beamWidth) || beamWidth < 1) {
    throw new RangeError("beamWidth must be a positive integer");
  }
  if (!Array.isArray(nextPieceTypes) || nextPieceTypes.some((type) => !TETROMINO_ROTATIONS[type])) {
    throw new TypeError("nextPieceTypes must contain valid tetromino types");
  }

  const pieceSequence = [pieceType, ...nextPieceTypes];
  const width = boardMatrix[0].length;
  let beam = [{
    board: boardMatrix,
    totalLinesCleared: 0,
    firstMove: null,
    order: 0
  }];
  let order = 0;

  for (let depth = 0; depth < pieceSequence.length; depth += 1) {
    const currentType = pieceSequence[depth];
    const expanded = [];

    for (const node of beam) {
      const startPiece = depth === 0 && activePiece
        ? activePiece
        : getSpawnPiece(currentType, width);
      const candidates = generateCandidates({ board: node.board, pieceType: currentType });

      for (const candidate of candidates) {
        const path = findActionPath({
          board: node.board,
          pieceType: currentType,
          startPiece,
          target: { x: candidate.x, rotation: candidate.rotation }
        });
        if (path === null) {
          continue;
        }

        const totalLinesCleared = node.totalLinesCleared + candidate.clearedLines;
        const evaluation = evaluateBoard(candidate.board, {
          linesCleared: totalLinesCleared,
          weights
        });
        const firstMove = node.firstMove ?? {
          pieceType: candidate.pieceType,
          rotation: candidate.rotation,
          x: candidate.x,
          y: candidate.y,
          clearedLines: candidate.clearedLines,
          path
        };

        expanded.push({
          board: candidate.board,
          totalLinesCleared,
          firstMove,
          evaluation,
          score: evaluation.score,
          order: order++
        });
      }
    }

    if (expanded.length === 0) {
      if (depth === 0) {
        return null;
      }
      beam.sort(compareNodes);
      return createDecision(beam[0], depth);
    }

    expanded.sort(compareNodes);
    beam = depth === pieceSequence.length - 1
      ? expanded.slice(0, 1)
      : expanded.slice(0, beamWidth);
  }

  const best = beam[0];
  return createDecision(best, pieceSequence.length);
}
