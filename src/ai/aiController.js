function getBoardKey(snapshot) {
  return JSON.stringify(snapshot.board);
}

function getSnapshotKey(snapshot) {
  return JSON.stringify([
    snapshot.board,
    snapshot.activePiece,
    snapshot.nextType,
    snapshot.status
  ]);
}

function matchesPiece(actual, expected) {
  return actual !== null &&
    actual.type === expected.type &&
    actual.x === expected.x &&
    actual.y === expected.y &&
    actual.rotation === expected.rotation;
}

export class AIController {
  constructor({
    getSnapshot,
    performAction,
    onStatus = () => {},
    workerFactory = () => new Worker(new URL("./ai.worker.js", import.meta.url), { type: "module" }),
    schedule = (callback, delay) => window.setTimeout(callback, delay),
    cancelSchedule = (timerId) => window.clearTimeout(timerId),
    speed = 5,
    beamWidth = 8
  }) {
    this.getSnapshot = getSnapshot;
    this.performAction = performAction;
    this.onStatus = onStatus;
    this.workerFactory = workerFactory;
    this.schedule = schedule;
    this.cancelSchedule = cancelSchedule;
    this.speed = Math.min(10, Math.max(1, speed));
    this.beamWidth = beamWidth;
    this.worker = null;
    this.running = false;
    this.paused = false;
    this.pendingRequestId = 0;
    this.pendingSnapshotKey = null;
    this.timerId = null;
    this.decision = null;
    this.stepIndex = 0;
    this.expectedPiece = null;
    this.boardKey = null;
  }

  start() {
    if (this.running) {
      return;
    }

    const snapshot = this.getSnapshot();
    if (snapshot.status === "paused" && snapshot.activePiece) {
      this.running = true;
      this.paused = true;
      this.publishStatus("AI 已暫停");
      return;
    }
    if (snapshot.status !== "playing" || !snapshot.activePiece) {
      this.publishStatus("遊戲未在進行中，AI 無法啟動");
      return;
    }

    this.running = true;
    this.paused = false;
    this.ensureWorker();
    this.requestDecision();
    this.publishStatus("AI 分析中");
  }

  stop(message = "AI 已停止") {
    this.running = false;
    this.paused = false;
    this.pendingRequestId += 1;
    this.pendingSnapshotKey = null;
    this.clearTimer();
    this.terminateWorker();
    this.decision = null;
    this.expectedPiece = null;
    this.boardKey = null;
    this.publishStatus(message);
  }

  pause() {
    if (!this.running || this.paused) {
      return;
    }
    this.paused = true;
    this.pendingRequestId += 1;
    this.pendingSnapshotKey = null;
    this.clearTimer();
    this.terminateWorker();
    this.publishStatus("AI 已暫停");
  }

  resume() {
    if (!this.running || !this.paused) {
      return;
    }
    const snapshot = this.getSnapshot();
    if (snapshot.status !== "playing" || !snapshot.activePiece) {
      this.stop(snapshot.status === "game-over" ? "遊戲結束" : "AI 無法繼續");
      return;
    }
    this.paused = false;
    this.ensureWorker();
    this.requestDecision();
    this.publishStatus("AI 分析中");
  }

  onGameReset() {
    if (!this.running) {
      return;
    }
    this.paused = false;
    this.pendingRequestId += 1;
    this.pendingSnapshotKey = null;
    this.clearTimer();
    this.terminateWorker();
    this.ensureWorker();
    this.requestDecision();
    this.publishStatus("AI 正在分析重新開始後的棋盤");
  }

  setSpeed(speed) {
    if (!Number.isFinite(speed)) {
      throw new TypeError("AI speed must be a finite number");
    }
    this.speed = Math.min(10, Math.max(1, Math.round(speed)));
  }

  ensureWorker() {
    if (this.worker) {
      return;
    }
    this.worker = this.workerFactory();
    this.worker.addEventListener("message", (event) => this.handleWorkerMessage(event.data));
    this.worker.addEventListener("error", (event) => {
      this.stop(`AI Worker 發生錯誤：${event.message || "未知錯誤"}`);
    });
  }

  terminateWorker() {
    if (this.worker) {
      this.worker.terminate();
      this.worker = null;
    }
  }

  requestDecision() {
    if (!this.running || this.paused) {
      return;
    }

    const snapshot = this.getSnapshot();
    if (snapshot.status === "game-over") {
      this.stop("遊戲結束");
      return;
    }
    if (snapshot.status !== "playing" || !snapshot.activePiece) {
      this.pause();
      return;
    }

    this.ensureWorker();
    const requestId = ++this.pendingRequestId;
    this.pendingSnapshotKey = getSnapshotKey(snapshot);
    this.publishStatus("AI 分析中");
    this.worker.postMessage({
      requestId,
      snapshot,
      nextPieceTypes: snapshot.nextType ? [snapshot.nextType] : [],
      beamWidth: this.beamWidth
    });
  }

  handleWorkerMessage(message) {
    if (!this.running || this.paused || message.requestId !== this.pendingRequestId) {
      return;
    }
    if (message.error) {
      this.stop(`AI 搜尋失敗：${message.error}`);
      return;
    }

    const snapshot = this.getSnapshot();
    if (getSnapshotKey(snapshot) !== this.pendingSnapshotKey) {
      this.requestDecision();
      return;
    }
    if (!message.decision) {
      this.stop("AI 找不到可抵達的落點");
      return;
    }

    this.decision = message.decision;
    this.stepIndex = 0;
    this.expectedPiece = { ...snapshot.activePiece };
    this.boardKey = getBoardKey(snapshot);
    this.publishStatus("AI 正在執行決策", message.decision);
    this.scheduleNext(0);
  }

  scheduleNext(delay = this.getActionDelay()) {
    this.clearTimer();
    if (!this.running || this.paused) {
      return;
    }
    this.timerId = this.schedule(() => {
      this.timerId = null;
      this.executeNext();
    }, delay);
  }

  scheduleDecision(delay) {
    this.clearTimer();
    if (!this.running || this.paused) {
      return;
    }
    this.timerId = this.schedule(() => {
      this.timerId = null;
      this.requestDecision();
    }, delay);
  }

  executeNext() {
    if (!this.running || this.paused || !this.decision) {
      return;
    }

    const snapshot = this.getSnapshot();
    if (snapshot.status === "game-over") {
      this.stop("遊戲結束");
      return;
    }
    if (snapshot.status !== "playing") {
      this.pause();
      return;
    }
    if (getBoardKey(snapshot) !== this.boardKey || !matchesPiece(snapshot.activePiece, this.expectedPiece)) {
      this.abandonStalePlan();
      return;
    }

    const step = this.decision.path[this.stepIndex];
    if (step) {
      const succeeded = this.performAction(step.action, "ai");
      const afterAction = this.getSnapshot();
      if (succeeded === false || !matchesPiece(afterAction.activePiece, step.piece)) {
        this.abandonStalePlan();
        return;
      }
      this.expectedPiece = { ...step.piece };
      this.stepIndex += 1;
      this.scheduleNext();
      return;
    }

    if (snapshot.activePiece.x !== this.decision.x ||
        snapshot.activePiece.rotation !== this.decision.rotation) {
      this.abandonStalePlan();
      return;
    }

    this.performAction("hard-drop", "ai");
    const afterDrop = this.getSnapshot();
    if (afterDrop.status === "game-over") {
      this.stop("遊戲結束");
      return;
    }

    this.decision = null;
    this.expectedPiece = null;
    this.scheduleDecision(Math.max(100, this.getActionDelay() * 2));
  }

  abandonStalePlan() {
    this.decision = null;
    this.expectedPiece = null;
    this.requestDecision();
  }

  getActionDelay() {
    return 360 - (this.speed - 1) * 32;
  }

  clearTimer() {
    if (this.timerId !== null) {
      this.cancelSchedule(this.timerId);
      this.timerId = null;
    }
  }

  publishStatus(message, decision = this.decision) {
    this.onStatus({
      running: this.running,
      paused: this.paused,
      message,
      decision
    });
  }
}
