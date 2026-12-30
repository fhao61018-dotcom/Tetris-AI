import test from "node:test";
import assert from "node:assert/strict";
import { KeyboardController } from "../src/input/keyboardController.js";

class FakeEventTarget {
  constructor() {
    this.listeners = new Map();
  }

  addEventListener(type, listener) {
    if (!this.listeners.has(type)) {
      this.listeners.set(type, new Set());
    }
    this.listeners.get(type).add(listener);
  }

  removeEventListener(type, listener) {
    this.listeners.get(type)?.delete(listener);
  }

  dispatch(type, event = {}) {
    for (const listener of this.listeners.get(type) ?? []) {
      listener({ type, preventDefault() {}, ...event });
    }
  }
}

function createHarness() {
  const fakeWindow = new FakeEventTarget();
  const fakeDocument = new FakeEventTarget();
  const timers = new Map();
  let nextTimerId = 0;

  fakeWindow.setInterval = (callback, delay) => {
    const id = ++nextTimerId;
    timers.set(id, { callback, delay });
    return id;
  };
  fakeWindow.clearInterval = (id) => timers.delete(id);
  fakeDocument.visibilityState = "visible";

  const previousWindow = globalThis.window;
  const previousDocument = globalThis.document;
  globalThis.window = fakeWindow;
  globalThis.document = fakeDocument;

  const actions = [];
  const controller = new KeyboardController((action) => actions.push(action));
  controller.attach();

  return {
    actions,
    controller,
    document: fakeDocument,
    timers,
    window: fakeWindow,
    cleanup() {
      controller.detach();
      if (previousWindow === undefined) {
        delete globalThis.window;
      } else {
        globalThis.window = previousWindow;
      }
      if (previousDocument === undefined) {
        delete globalThis.document;
      } else {
        globalThis.document = previousDocument;
      }
    },
    keyDown(code, repeat = false) {
      fakeWindow.dispatch("keydown", { code, repeat });
    },
    keyUp(code) {
      fakeWindow.dispatch("keyup", { code });
    },
    runTimers() {
      for (const timer of [...timers.values()]) {
        timer.callback();
      }
    }
  };
}

function withHarness(run) {
  const harness = createHarness();
  try {
    run(harness);
  } finally {
    harness.cleanup();
  }
}

test("a first keydown immediately performs exactly one action", () => {
  withHarness(({ actions, keyDown }) => {
    keyDown("ArrowLeft");

    assert.deepEqual(actions, ["move-left"]);
  });
});

test("native keydown repeat events do not perform extra actions", () => {
  withHarness(({ actions, keyDown, timers }) => {
    keyDown("ArrowLeft");
    keyDown("ArrowLeft", true);

    assert.deepEqual(actions, ["move-left"]);
    assert.equal(timers.size, 1);
  });
});

test("held movement and soft drop repeat only at the configured interval", () => {
  withHarness(({ actions, keyDown, runTimers, timers }) => {
    keyDown("ArrowRight");
    keyDown("ArrowDown");

    assert.equal(timers.size, 2);
    assert.ok([...timers.values()].every((timer) => timer.delay === 150));
    assert.deepEqual(actions, ["move-right", "soft-drop"]);

    runTimers();
    assert.deepEqual(actions, [
      "move-right",
      "soft-drop",
      "move-right",
      "soft-drop"
    ]);
  });
});

test("releasing a key immediately stops its repeat timer", () => {
  withHarness(({ actions, keyDown, keyUp, runTimers, timers }) => {
    keyDown("ArrowLeft");
    keyUp("ArrowLeft");
    runTimers();

    assert.equal(timers.size, 0);
    assert.deepEqual(actions, ["move-left"]);
  });
});

test("a key cannot create duplicate timers or repeated initial actions", () => {
  withHarness(({ actions, keyDown, timers }) => {
    keyDown("ArrowLeft");
    keyDown("ArrowLeft");
    keyDown("ArrowLeft", true);

    assert.equal(timers.size, 1);
    assert.deepEqual(actions, ["move-left"]);
  });
});

test("window blur clears all pressed keys and repeat timers", () => {
  withHarness(({ actions, controller, keyDown, timers, window }) => {
    keyDown("ArrowLeft");
    keyDown("ArrowRight");
    keyDown("ArrowDown");

    window.dispatch("blur");

    assert.equal(controller.pressedKeys.size, 0);
    assert.equal(timers.size, 0);
    assert.deepEqual(actions, ["move-left", "move-right", "soft-drop"]);
  });
});

test("visibility becoming hidden clears timers and does not restore keys", () => {
  withHarness(({ actions, document, keyDown, runTimers, timers, window }) => {
    keyDown("ArrowDown");
    document.visibilityState = "hidden";
    document.dispatch("visibilitychange");
    keyDown("ArrowRight");
    document.visibilityState = "visible";
    window.dispatch("focus");
    runTimers();
    keyDown("ArrowDown", true);

    assert.equal(timers.size, 0);
    assert.deepEqual(actions, ["soft-drop"]);
  });
});

test("alternating direction keys keep independent repeat timers", () => {
  withHarness(({ actions, keyDown, keyUp, runTimers, timers }) => {
    keyDown("ArrowLeft");
    keyDown("ArrowRight");
    keyDown("ArrowLeft", true);
    keyUp("ArrowLeft");
    runTimers();

    assert.equal(timers.size, 1);
    assert.deepEqual(actions, [
      "move-left",
      "move-right",
      "move-right"
    ]);
  });
});

test("disabling keyboard control clears held keys and ignores further input", () => {
  withHarness(({ actions, controller, keyDown, timers }) => {
    keyDown("ArrowLeft");
    controller.setEnabled(false);
    keyDown("ArrowRight");

    assert.equal(controller.pressedKeys.size, 0);
    assert.equal(timers.size, 0);
    assert.deepEqual(actions, ["move-left"]);
  });
});
