import { TETROMINO_COLORS, TETROMINO_ROTATIONS } from "../core/tetromino.js";

export class CanvasRenderer {
  constructor(gameCanvas, nextCanvas) {
    this.gameCanvas = gameCanvas;
    this.gameContext = gameCanvas.getContext("2d");
    this.nextCanvas = nextCanvas;
    this.nextContext = nextCanvas.getContext("2d");
  }

  renderGame(game) {
    const context = this.gameContext;
    const width = this.gameCanvas.width;
    const height = this.gameCanvas.height;
    const cellWidth = width / game.board.width;
    const cellHeight = height / game.board.height;

    context.clearRect(0, 0, width, height);
    context.fillStyle = "#111827";
    context.fillRect(0, 0, width, height);

    context.strokeStyle = "rgba(148, 163, 184, 0.10)";
    context.lineWidth = 1;
    for (let x = 0; x <= game.board.width; x += 1) {
      context.beginPath();
      context.moveTo(x * cellWidth, 0);
      context.lineTo(x * cellWidth, height);
      context.stroke();
    }
    for (let y = 0; y <= game.board.height; y += 1) {
      context.beginPath();
      context.moveTo(0, y * cellHeight);
      context.lineTo(width, y * cellHeight);
      context.stroke();
    }

    game.board.cells.forEach((row, y) => {
      row.forEach((type, x) => {
        if (type) {
          this.drawCell(context, x, y, type, cellWidth, cellHeight);
        }
      });
    });

    const ghost = game.getGhostPiece();
    if (ghost && game.status === "playing") {
      ghost.getCells().forEach((cell) => {
        if (cell.y >= 0) {
          this.drawGhostCell(context, cell.x, cell.y, ghost.type, cellWidth, cellHeight);
        }
      });
    }

    if (game.activePiece) {
      game.activePiece.getCells().forEach((cell) => {
        if (cell.y >= 0) {
          this.drawCell(context, cell.x, cell.y, game.activePiece.type, cellWidth, cellHeight);
        }
      });
    }

    if (game.status === "paused") {
      this.drawOverlay("暫停");
    } else if (game.status === "game-over") {
      this.drawOverlay("遊戲結束");
    }
  }

  drawOverlay(text) {
    const context = this.gameContext;
    context.fillStyle = "rgba(2, 6, 23, 0.72)";
    context.fillRect(0, 0, this.gameCanvas.width, this.gameCanvas.height);
    context.fillStyle = "#f8fafc";
    context.font = "700 28px 'Segoe UI', sans-serif";
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.fillText(text, this.gameCanvas.width / 2, this.gameCanvas.height / 2);
  }

  drawCell(context, x, y, type, cellWidth, cellHeight) {
    const padding = 1.5;
    context.fillStyle = TETROMINO_COLORS[type];
    context.fillRect(
      x * cellWidth + padding,
      y * cellHeight + padding,
      cellWidth - padding * 2,
      cellHeight - padding * 2
    );
    context.fillStyle = "rgba(255, 255, 255, 0.24)";
    context.fillRect(
      x * cellWidth + padding,
      y * cellHeight + padding,
      cellWidth - padding * 2,
      Math.max(3, cellHeight * 0.12)
    );
  }

  drawGhostCell(context, x, y, type, cellWidth, cellHeight) {
    const padding = 3;
    context.strokeStyle = TETROMINO_COLORS[type];
    context.globalAlpha = 0.58;
    context.lineWidth = 2;
    context.strokeRect(
      x * cellWidth + padding,
      y * cellHeight + padding,
      cellWidth - padding * 2,
      cellHeight - padding * 2
    );
    context.globalAlpha = 1;
  }

  renderNext(type) {
    const context = this.nextContext;
    context.clearRect(0, 0, this.nextCanvas.width, this.nextCanvas.height);
    if (!type) {
      return;
    }

    const matrix = TETROMINO_ROTATIONS[type][0];
    const cellSize = 24;
    const boardWidth = matrix[0].length * cellSize;
    const boardHeight = matrix.length * cellSize;
    const offsetX = (this.nextCanvas.width - boardWidth) / 2;
    const offsetY = (this.nextCanvas.height - boardHeight) / 2;

    matrix.forEach((row, y) => {
      row.forEach((value, x) => {
        if (value) {
          context.fillStyle = TETROMINO_COLORS[type];
          context.fillRect(
            offsetX + x * cellSize,
            offsetY + y * cellSize,
            cellSize - 2,
            cellSize - 2
          );
        }
      });
    });
  }
}
