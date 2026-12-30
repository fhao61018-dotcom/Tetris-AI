export class UIController {
  constructor(elements) {
    this.elements = elements;
  }

  update(game) {
    this.elements.score.textContent = String(game.score);
    this.elements.level.textContent = String(game.level);
    this.elements.lines.textContent = String(game.lines);
    this.elements.pauseButton.textContent =
      game.status === "paused" ? "繼續" : "暫停";

    const statusText = {
      ready: "準備開始",
      playing: "遊戲進行中",
      paused: "遊戲已暫停",
      "game-over": "遊戲結束"
    };
    this.elements.status.textContent = statusText[game.status] ?? "";
  }

  updateMode(mode) {
    this.mode = mode;
    this.elements.modeValue.textContent = mode;
    this.elements.humanModeButton.classList.toggle("active", mode === "HUMAN");
    this.elements.aiModeButton.classList.toggle("active", mode === "AI");
    this.elements.humanModeButton.setAttribute("aria-pressed", String(mode === "HUMAN"));
    this.elements.aiModeButton.setAttribute("aria-pressed", String(mode === "AI"));
    this.elements.startAIButton.disabled = mode !== "AI" || this.aiRunning === true;
    this.elements.stopAIButton.disabled = mode !== "AI" || this.aiRunning !== true;
  }

  updateAI(state) {
    this.aiRunning = state.running;
    this.elements.aiStatus.textContent = state.message;
    this.elements.startAIButton.disabled = this.mode !== "AI" || state.running;
    this.elements.stopAIButton.disabled = this.mode !== "AI" || !state.running;

    if (!state.decision) {
      this.elements.aiDecision.textContent = "尚無決策";
      return;
    }

    const decision = state.decision;
    this.elements.aiDecision.textContent =
      `方塊 ${decision.pieceType}｜旋轉 ${decision.rotation}｜欄位 ${decision.x + 1}` +
      `｜預計消行 ${decision.clearedLines}｜評分 ${decision.score.toFixed(1)}`;
  }

  updateAISpeed(speed) {
    this.elements.aiSpeedValue.textContent = `${speed}/10`;
  }
}
