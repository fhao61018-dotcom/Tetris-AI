export class KeyboardController {
  constructor(onAction) {
    this.onAction = onAction;
    this.keyMap = new Map([
      ["ArrowLeft", "move-left"],
      ["ArrowRight", "move-right"],
      ["ArrowDown", "soft-drop"],
      ["ArrowUp", "rotate-clockwise"],
      ["KeyX", "rotate-clockwise"],
      ["KeyZ", "rotate-counterclockwise"],
      ["Space", "hard-drop"],
      ["KeyP", "toggle-pause"]
    ]);
    this.repeatDelay = 150;
    this.repeatKeyCodes = new Set(["ArrowLeft", "ArrowRight", "ArrowDown"]);
    this.pressedKeys = new Set();
    this.repeatTimers = new Map();
    this.enabled = true;
    this.handleKeyDown = this.handleKeyDown.bind(this);
    this.handleKeyUp = this.handleKeyUp.bind(this);
    this.handleWindowBlur = this.clearPressedKeys.bind(this);
    this.handleVisibilityChange = this.handleVisibilityChange.bind(this);
  }

  attach() {
    window.addEventListener("keydown", this.handleKeyDown);
    window.addEventListener("keyup", this.handleKeyUp);
    window.addEventListener("blur", this.handleWindowBlur);
    document.addEventListener("visibilitychange", this.handleVisibilityChange);
  }

  detach() {
    window.removeEventListener("keydown", this.handleKeyDown);
    window.removeEventListener("keyup", this.handleKeyUp);
    window.removeEventListener("blur", this.handleWindowBlur);
    document.removeEventListener("visibilitychange", this.handleVisibilityChange);
    this.clearPressedKeys();
  }

  setEnabled(enabled) {
    this.enabled = Boolean(enabled);
    if (!this.enabled) {
      this.clearPressedKeys();
    }
  }

  handleKeyDown(event) {
    const action = this.keyMap.get(event.code);
    if (!action) {
      return;
    }

    event.preventDefault();
    if (!this.enabled || event.repeat || document.visibilityState === "hidden" ||
        this.pressedKeys.has(event.code)) {
      return;
    }

    this.pressedKeys.add(event.code);
    this.onAction(action);

    if (this.repeatKeyCodes.has(event.code) && !this.repeatTimers.has(event.code)) {
      this.repeatTimers.set(
        event.code,
        window.setInterval(() => {
          if (this.pressedKeys.has(event.code)) {
            this.onAction(action);
          }
        }, this.repeatDelay)
      );
    }
  }

  handleKeyUp(event) {
    this.pressedKeys.delete(event.code);
    this.clearRepeatTimer(event.code);
  }

  handleVisibilityChange() {
    if (document.visibilityState === "hidden") {
      this.clearPressedKeys();
    }
  }

  clearRepeatTimer(code) {
    if (this.repeatTimers.has(code)) {
      window.clearInterval(this.repeatTimers.get(code));
      this.repeatTimers.delete(code);
    }
  }

  clearRepeatTimers() {
    for (const timer of this.repeatTimers.values()) {
      window.clearInterval(timer);
    }
    this.repeatTimers.clear();
  }

  clearPressedKeys() {
    this.pressedKeys.clear();
    this.clearRepeatTimers();
  }
}
