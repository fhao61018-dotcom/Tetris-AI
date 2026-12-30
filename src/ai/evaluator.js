export const DEFAULT_WEIGHTS = Object.freeze({
  totalHeight: -0.5,
  maxHeight: -0.2,
  holes: -4,
  bumpiness: -0.8,
  linesCleared: 3
});

function getBoardCells(board) {
  const cells = Array.isArray(board) ? board : board?.cells;
  if (!Array.isArray(cells) || cells.length === 0 || !Array.isArray(cells[0])) {
    throw new TypeError("board must be a non-empty rectangular matrix");
  }

  const width = cells[0].length;
  if (width === 0 || cells.some((row) => !Array.isArray(row) || row.length !== width)) {
    throw new TypeError("board matrix must be rectangular and non-empty");
  }
  return cells;
}

export function evaluateBoard(board, { linesCleared = 0, weights = {} } = {}) {
  const cells = getBoardCells(board);
  const height = cells.length;
  const width = cells[0].length;
  const columnHeights = Array.from({ length: width }, (_, x) => {
    const firstFilledRow = cells.findIndex((row) => row[x] !== null);
    return firstFilledRow === -1 ? 0 : height - firstFilledRow;
  });

  let holes = 0;
  for (let x = 0; x < width; x += 1) {
    let foundBlock = false;
    for (let y = 0; y < height; y += 1) {
      if (cells[y][x] !== null) {
        foundBlock = true;
      } else if (foundBlock) {
        holes += 1;
      }
    }
  }

  const totalHeight = columnHeights.reduce((total, columnHeight) => total + columnHeight, 0);
  const maxHeight = Math.max(...columnHeights);
  const bumpiness = columnHeights
    .slice(1)
    .reduce((total, columnHeight, index) => total + Math.abs(columnHeight - columnHeights[index]), 0);

  const features = { totalHeight, maxHeight, holes, bumpiness, linesCleared };
  const score = Object.entries(DEFAULT_WEIGHTS).reduce((total, [feature, defaultWeight]) => {
    const weight = weights[feature] ?? defaultWeight;
    if (!Number.isFinite(weight)) {
      throw new TypeError(`weight for ${feature} must be a finite number`);
    }
    return total + features[feature] * weight;
  }, 0);

  return { ...features, columnHeights, score };
}
