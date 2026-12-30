import { DEFAULT_SEED } from "./config/gameConfig.js";
import { AIController } from "./ai/aiController.js";
import { GameState } from "./core/gameState.js";
import { KeyboardController } from "./input/keyboardController.js";
import { CanvasRenderer } from "./renderer/canvasRenderer.js";
import { UIController } from "./ui/uiController.js";

const gameCanvas = document.querySelector("#game-canvas");
const nextCanvas = document.querySelector("#next-canvas");
const seedInput = document.querySelector("#seed-input");
const speedInput = document.querySelector("#ai-speed");
const game = new GameState({ seed: DEFAULT_SEED });
game.status = "playing";

const renderer = new CanvasRenderer(gameCanvas, nextCanvas);
const ui = new UIController({
  score: document.querySelector("#score"),
  level: document.querySelector("#level"),
  lines: document.querySelector("#lines"),
  pauseButton: document.querySelector("#pause-button"),
  status: document.querySelector("#status"),
  modeValue: document.querySelector("#mode-value"),
  humanModeButton: document.querySelector("#human-mode"),
  aiModeButton: document.querySelector("#ai-mode"),
  startAIButton: document.querySelector("#start-ai-button"),
  stopAIButton: document.querySelector("#stop-ai-button"),
  aiSpeedValue: document.querySelector("#ai-speed-value"),
  aiStatus: document.querySelector("#ai-status"),
  aiDecision: document.querySelector("#ai-decision")
});

let previousTime = 0;
let gravityAccumulator = 0;
let mode = "HUMAN";
let aiController;

function performAction(action, source = "human") {
  if ((source === "human" && mode !== "HUMAN") ||
      (source === "ai" && (mode !== "AI" || !aiController?.running))) {
    return false;
  }

  let succeeded = true;
  switch (action) {
    case "move-left":
      succeeded = game.move(-1, 0);
      break;
    case "move-right":
      succeeded = game.move(1, 0);
      break;
    case "soft-drop":
      succeeded = game.softDrop();
      gravityAccumulator = 0;
      break;
    case "hard-drop":
      game.hardDrop();
      gravityAccumulator = 0;
      break;
    case "rotate-clockwise":
      succeeded = game.rotate(1);
      break;
    case "rotate-counterclockwise":
      succeeded = game.rotate(-1);
      break;
    case "toggle-pause":
      game.togglePause();
      gravityAccumulator = 0;
      break;
    default:
      return false;
  }
  render();
  if (action === "toggle-pause" && mode === "AI" && aiController?.running) {
    if (game.status === "paused") {
      aiController.pause();
    } else {
      aiController.resume();
    }
  }
  return succeeded;
}

const keyboard = new KeyboardController((action) => performAction(action, "human"));
keyboard.attach();

aiController = new AIController({
  getSnapshot: () => game.getSnapshot(),
  performAction,
  onStatus: (state) => ui.updateAI(state)
});
aiController.setSpeed(Number(speedInput.value));
ui.updateAI({
  running: false,
  paused: false,
  message: "AI 尚未啟動",
  decision: null
});

function setMode(nextMode) {
  mode = nextMode;
  const isAI = mode === "AI";
  keyboard.setEnabled(!isAI);
  ui.updateMode(mode);

  if (isAI) {
    aiController.start();
  } else {
    aiController.stop("人工模式");
  }
  render();
}

document.querySelector("#human-mode").addEventListener("click", () => setMode("HUMAN"));
document.querySelector("#ai-mode").addEventListener("click", () => setMode("AI"));
document.querySelector("#start-ai-button").addEventListener("click", () => {
  if (mode === "AI") {
    aiController.start();
  }
});
document.querySelector("#stop-ai-button").addEventListener("click", () => {
  aiController.stop();
});
speedInput.addEventListener("input", () => {
  const speed = Number(speedInput.value);
  aiController.setSpeed(speed);
  ui.updateAISpeed(speed);
});

document.querySelector("#pause-button").addEventListener("click", () => {
  performAction("toggle-pause", "ui");
});

document.querySelector("#restart-button").addEventListener("click", () => {
  const seed = seedInput.value.trim() || DEFAULT_SEED;
  seedInput.value = seed;
  game.reset(seed);
  gravityAccumulator = 0;
  previousTime = 0;
  aiController.onGameReset();
  render();
});

seedInput.addEventListener("change", () => {
  const seed = seedInput.value.trim() || DEFAULT_SEED;
  seedInput.value = seed;
  game.reset(seed);
  gravityAccumulator = 0;
  aiController.onGameReset();
  render();
});

function render() {
  renderer.renderGame(game);
  renderer.renderNext(game.nextType);
  ui.update(game);
  ui.updateMode(mode);
}

function animationLoop(timestamp) {
  if (!previousTime) {
    previousTime = timestamp;
  }

  const elapsed = Math.min(timestamp - previousTime, 100);
  previousTime = timestamp;

  if (game.status === "playing") {
    gravityAccumulator += elapsed;
    if (gravityAccumulator >= game.getDropInterval()) {
      game.tick();
      gravityAccumulator = 0;
      if (game.status === "game-over" && aiController.running) {
        aiController.stop("遊戲結束");
      }
      render();
    }
  }

  requestAnimationFrame(animationLoop);
}

render();
requestAnimationFrame(animationLoop);
