"use client";

import { useCallback, useEffect, useMemo, useSyncExternalStore } from "react";

export const CONTROLLER_BUTTONS = [
  "a",
  "b",
  "x",
  "y",
  "lb",
  "rb",
  "lt",
  "rt",
  "select",
  "start",
  "home",
  "leftStick",
  "rightStick",
  "dpadUp",
  "dpadDown",
  "dpadLeft",
  "dpadRight",
] as const;

export type ControllerButton = (typeof CONTROLLER_BUTTONS)[number];
export type ControllerKind = "gamepad" | "keyboard" | "touch";

export type ButtonSnapshot = {
  pressed: boolean;
  value: number;
  justPressed: boolean;
  justReleased: boolean;
};

export type StickSnapshot = {
  x: number;
  y: number;
};

export type ControllerRumbleOptions = {
  durationMs?: number;
  strongMagnitude?: number;
  weakMagnitude?: number;
};

type ControllerRumbleHandler = (
  options?: ControllerRumbleOptions,
) => Promise<boolean>;

type GamepadWithHaptics = Gamepad & {
  vibrationActuator?: {
    playEffect?: (
      effect: "dual-rumble",
      params: {
        duration: number;
        startDelay?: number;
        strongMagnitude: number;
        weakMagnitude: number;
      },
    ) => Promise<unknown>;
  };
  hapticActuators?: Array<{
    pulse?: (value: number, duration: number) => Promise<unknown>;
  }>;
};

export class GameController {
  readonly id: string;
  readonly label: string;
  readonly kind: ControllerKind;
  readonly playerId?: string;
  readonly buttons: Record<ControllerButton, ButtonSnapshot>;
  readonly sticks: {
    left: StickSnapshot;
    right: StickSnapshot;
  };
  readonly dpad: StickSnapshot;
  readonly pausePressed: boolean;
  private readonly rumbleHandler?: ControllerRumbleHandler;

  constructor(input: {
    id: string;
    label: string;
    kind: ControllerKind;
    playerId?: string;
    buttons: Record<ControllerButton, ButtonSnapshot>;
    sticks: { left: StickSnapshot; right: StickSnapshot };
    dpad: StickSnapshot;
    rumble?: ControllerRumbleHandler;
  }) {
    this.id = input.id;
    this.label = input.label;
    this.kind = input.kind;
    this.playerId = input.playerId;
    this.buttons = input.buttons;
    this.sticks = input.sticks;
    this.dpad = input.dpad;
    this.pausePressed =
      this.wasPressed("start") || this.wasPressed("select");
    this.rumbleHandler = input.rumble;
  }

  wasPressed(button: ControllerButton) {
    return this.buttons[button]?.justPressed ?? false;
  }

  pressed(button: ControllerButton) {
    return this.wasPressed(button);
  }

  isPressed(button: ControllerButton) {
    return this.buttons[button]?.pressed ?? false;
  }

  down(button: ControllerButton) {
    return this.isPressed(button);
  }

  rumble(options?: ControllerRumbleOptions) {
    return this.rumbleHandler?.(options) ?? Promise.resolve(false);
  }

  hasFreshInput() {
    return (
      CONTROLLER_BUTTONS.some((button) => this.wasPressed(button)) ||
      stickMagnitude(this.sticks.left) > 0.45 ||
      stickMagnitude(this.sticks.right) > 0.45 ||
      stickMagnitude(this.dpad) > 0
    );
  }
}

type AssignmentMap = Record<string, string | undefined>;
type PressedKeys = Set<string>;
type PreviousButtonMap = Map<string, Record<ControllerButton, boolean>>;

export type VirtualControllerState = {
  id: string;
  label: string;
  buttons: Partial<Record<ControllerButton, boolean>>;
  sticks: {
    left: StickSnapshot;
    right: StickSnapshot;
  };
};

const GAMEPAD_BUTTON_INDEX: Partial<Record<ControllerButton, number>> = {
  a: 0,
  b: 1,
  x: 2,
  y: 3,
  lb: 4,
  rb: 5,
  lt: 6,
  rt: 7,
  select: 8,
  start: 9,
  leftStick: 10,
  rightStick: 11,
  dpadUp: 12,
  dpadDown: 13,
  dpadLeft: 14,
  dpadRight: 15,
  home: 16,
};

const KEYBOARD_BUTTONS: Partial<Record<ControllerButton, string[]>> = {
  a: ["Space", "KeyZ"],
  b: ["Backspace", "KeyX"],
  x: ["KeyC"],
  y: ["KeyV"],
  lb: ["KeyQ"],
  rb: ["KeyE"],
  select: ["Escape"],
  start: ["Enter"],
  dpadUp: ["ArrowUp"],
  dpadDown: ["ArrowDown"],
  dpadLeft: ["ArrowLeft"],
  dpadRight: ["ArrowRight"],
};

const GAME_CONTROL_KEY_CODES = new Set([
  "ArrowDown",
  "ArrowLeft",
  "ArrowRight",
  "ArrowUp",
  "Backspace",
  "Enter",
  "Escape",
  "KeyA",
  "KeyC",
  "KeyD",
  "KeyE",
  "KeyQ",
  "KeyS",
  "KeyV",
  "KeyW",
  "KeyX",
  "KeyZ",
  "Space",
]);

function blankPrevious() {
  return CONTROLLER_BUTTONS.reduce(
    (acc, button) => ({ ...acc, [button]: false }),
    {} as Record<ControllerButton, boolean>,
  );
}

function buttonSnapshot(
  pressed: boolean,
  value: number,
  wasPressed: boolean,
): ButtonSnapshot {
  return {
    pressed,
    value,
    justPressed: pressed && !wasPressed,
    justReleased: !pressed && wasPressed,
  };
}

function applyDeadzone(value: number, deadzone = 0.18) {
  if (Math.abs(value) < deadzone) {
    return 0;
  }

  return Math.round(value * 100) / 100;
}

function clamp01(value: number) {
  return Math.max(0, Math.min(1, value));
}

function stickMagnitude(stick: StickSnapshot) {
  return Math.hypot(stick.x, stick.y);
}

async function rumbleGamepad(
  index: number,
  options: ControllerRumbleOptions = {},
) {
  if (typeof navigator === "undefined") {
    return false;
  }

  const gamepad = navigator.getGamepads?.()[index] as
    | GamepadWithHaptics
    | null
    | undefined;

  if (!gamepad) {
    return false;
  }

  const duration = Math.max(1, options.durationMs ?? 120);
  const strongMagnitude = clamp01(options.strongMagnitude ?? 0.75);
  const weakMagnitude = clamp01(options.weakMagnitude ?? 0.35);

  try {
    if (gamepad.vibrationActuator?.playEffect) {
      await gamepad.vibrationActuator.playEffect("dual-rumble", {
        duration,
        startDelay: 0,
        strongMagnitude,
        weakMagnitude,
      });
      return true;
    }

    const pulse = gamepad.hapticActuators?.[0]?.pulse;
    if (pulse) {
      await pulse(Math.max(strongMagnitude, weakMagnitude), duration);
      return true;
    }
  } catch {
    return false;
  }

  return false;
}

function buildGamepadController(
  gamepad: Gamepad,
  assignments: AssignmentMap,
  previousButtons: PreviousButtonMap,
  touch?: VirtualControllerState,
) {
  const id = `gamepad-${gamepad.index}`;
  const previous = previousButtons.get(id) ?? blankPrevious();
  const nextPressed = blankPrevious();
  const buttons = {} as Record<ControllerButton, ButtonSnapshot>;

  for (const button of CONTROLLER_BUTTONS) {
    const index = GAMEPAD_BUTTON_INDEX[button];
    const gamepadButton = index === undefined ? undefined : gamepad.buttons[index];
    const value = Math.max(gamepadButton?.value ?? 0, touch?.buttons[button] ? 1 : 0);
    const pressed = Boolean(touch?.buttons[button]) || (gamepadButton?.pressed ?? value > 0.5);
    nextPressed[button] = pressed;
    buttons[button] = buttonSnapshot(pressed, value, previous[button]);
  }

  previousButtons.set(id, nextPressed);

  const dpadX = Number(buttons.dpadRight.pressed) - Number(buttons.dpadLeft.pressed);
  const dpadY = Number(buttons.dpadDown.pressed) - Number(buttons.dpadUp.pressed);

  return new GameController({
    id,
    label: gamepad.id || `Gamepad ${gamepad.index + 1}`,
    kind: "gamepad",
    playerId: assignments[id],
    buttons,
    sticks: {
      left: mergeStick({
        x: applyDeadzone(gamepad.axes[0] ?? 0),
        y: applyDeadzone(gamepad.axes[1] ?? 0),
      }, touch?.sticks.left),
      right: mergeStick({
        x: applyDeadzone(gamepad.axes[2] ?? 0),
        y: applyDeadzone(gamepad.axes[3] ?? 0),
      }, touch?.sticks.right),
    },
    dpad: { x: dpadX, y: dpadY },
    rumble: (options) => rumbleGamepad(gamepad.index, options),
  });
}

function anyKeyPressed(keys: PressedKeys, codes: string[] | undefined) {
  return Boolean(codes?.some((code) => keys.has(code)));
}

function mergeStick(physical: StickSnapshot, touch?: StickSnapshot) {
  return touch && stickMagnitude(touch) > 0 ? touch : physical;
}

function buildKeyboardController(
  keys: PressedKeys,
  pendingKeys: PressedKeys,
  assignments: AssignmentMap,
  previousButtons: PreviousButtonMap,
  touch?: VirtualControllerState,
) {
  const id = "keyboard-dev";
  const previous = previousButtons.get(id) ?? blankPrevious();
  const nextPressed = blankPrevious();
  const buttons = {} as Record<ControllerButton, ButtonSnapshot>;

  for (const button of CONTROLLER_BUTTONS) {
    const pressed =
      Boolean(touch?.buttons[button]) ||
      anyKeyPressed(keys, KEYBOARD_BUTTONS[button]) ||
      anyKeyPressed(pendingKeys, KEYBOARD_BUTTONS[button]);
    nextPressed[button] = pressed;
    buttons[button] = buttonSnapshot(pressed, pressed ? 1 : 0, previous[button]);
  }

  previousButtons.set(id, nextPressed);

  const leftX = Number(keys.has("KeyD")) - Number(keys.has("KeyA"));
  const leftY = Number(keys.has("KeyS")) - Number(keys.has("KeyW"));
  const dpadX = Number(buttons.dpadRight.pressed) - Number(buttons.dpadLeft.pressed);
  const dpadY = Number(buttons.dpadDown.pressed) - Number(buttons.dpadUp.pressed);

  return new GameController({
    id,
    label: "Keyboard Dev Pad",
    kind: "keyboard",
    playerId: assignments[id],
    buttons,
    sticks: {
      left: mergeStick({ x: leftX, y: leftY }, touch?.sticks.left),
      right: mergeStick({ x: 0, y: 0 }, touch?.sticks.right),
    },
    dpad: { x: dpadX, y: dpadY },
  });
}

function buildVirtualController(
  virtualController: VirtualControllerState,
  assignments: AssignmentMap,
  previousButtons: PreviousButtonMap,
) {
  const id = virtualController.id;
  const previous = previousButtons.get(id) ?? blankPrevious();
  const nextPressed = blankPrevious();
  const buttons = {} as Record<ControllerButton, ButtonSnapshot>;

  for (const button of CONTROLLER_BUTTONS) {
    const pressed = Boolean(virtualController.buttons[button]);
    nextPressed[button] = pressed;
    buttons[button] = buttonSnapshot(pressed, pressed ? 1 : 0, previous[button]);
  }

  previousButtons.set(id, nextPressed);

  const dpadX = Number(buttons.dpadRight.pressed) - Number(buttons.dpadLeft.pressed);
  const dpadY = Number(buttons.dpadDown.pressed) - Number(buttons.dpadUp.pressed);

  return new GameController({
    id,
    label: virtualController.label,
    kind: "touch",
    playerId: assignments[id],
    buttons,
    sticks: virtualController.sticks,
    dpad: { x: dpadX, y: dpadY },
  });
}

function isTypingTarget(target: EventTarget | null) {
  if (!(target instanceof HTMLElement)) {
    return false;
  }

  return (
    target.tagName === "INPUT" ||
    target.tagName === "TEXTAREA" ||
    target.tagName === "SELECT" ||
    target.isContentEditable
  );
}

function controllersEqual(
  left: GameController[],
  right: GameController[],
  { includeSticks = true }: { includeSticks?: boolean } = {},
) {
  if (left.length !== right.length) {
    return false;
  }

  return left.every((leftController, index) =>
    controllerEqual(leftController, right[index], { includeSticks }),
  );
}

function controllerEqual(
  left: GameController,
  right: GameController | undefined,
  { includeSticks = true }: { includeSticks?: boolean } = {},
) {
  if (
    !right ||
    left.id !== right.id ||
    left.kind !== right.kind ||
    left.label !== right.label ||
    left.playerId !== right.playerId ||
    left.pausePressed !== right.pausePressed
  ) {
    return false;
  }

  for (const button of CONTROLLER_BUTTONS) {
    const leftButton = left.buttons[button];
    const rightButton = right.buttons[button];
    if (
      leftButton.pressed !== rightButton.pressed ||
      leftButton.justPressed !== rightButton.justPressed ||
      leftButton.justReleased !== rightButton.justReleased ||
      leftButton.value !== rightButton.value
    ) {
      return false;
    }
  }

  if (!includeSticks) {
    return true;
  }

  return (
    left.sticks.left.x === right.sticks.left.x &&
    left.sticks.left.y === right.sticks.left.y &&
    left.sticks.right.x === right.sticks.right.x &&
    left.sticks.right.y === right.sticks.right.y &&
    left.dpad.x === right.dpad.x &&
    left.dpad.y === right.dpad.y
  );
}

export class GameControllerStore {
  private assignments: AssignmentMap = {};
  private captureKeyboard = true;
  private controllers: GameController[] = [];
  private frameId = 0;
  private notifyOnStickChange = true;
  private pendingKeys: PressedKeys = new Set();
  private pressedKeys: PressedKeys = new Set();
  private previousButtons: PreviousButtonMap = new Map();
  private reactControllers: GameController[] = [];
  private started = false;
  private subscribers = new Set<() => void>();
  private virtualControllers: VirtualControllerState[] = [];

  assignPlayer = (controllerId: string, playerId: string) => {
    this.assignments = {
      ...this.assignments,
      [controllerId]: playerId,
    };
  };

  dropPlayer = (controllerId: string) => {
    this.assignments = {
      ...this.assignments,
      [controllerId]: undefined,
    };
  };

  getAssignments = () => this.assignments;

  getControllers = () => this.controllers;

  getReactSnapshot = () => this.reactControllers;

  setCaptureKeyboard(captureKeyboard: boolean) {
    this.captureKeyboard = captureKeyboard;

    if (!captureKeyboard) {
      this.pressedKeys.clear();
      this.pendingKeys.clear();
    }
  }

  setNotifyOnStickChange(notifyOnStickChange: boolean) {
    this.notifyOnStickChange = notifyOnStickChange;
  }

  setVirtualControllers(virtualControllers: VirtualControllerState[]) {
    this.virtualControllers = virtualControllers;
  }

  start() {
    if (this.started) {
      return;
    }

    this.started = true;
    window.addEventListener("keydown", this.handleKeyDown, { capture: true });
    window.addEventListener("keyup", this.handleKeyUp, { capture: true });
    window.addEventListener("keypress", this.preventGameControlDefault, {
      capture: true,
    });
    window.addEventListener("gamepadconnected", this.handleGamepadChange);
    window.addEventListener("gamepaddisconnected", this.handleGamepadChange);
    window.addEventListener("blur", this.handleBlur);
    this.refreshControllers(true);
    this.frameId = requestAnimationFrame(this.tick);
  }

  stop() {
    if (!this.started) {
      return;
    }

    this.started = false;
    cancelAnimationFrame(this.frameId);
    window.removeEventListener("keydown", this.handleKeyDown, {
      capture: true,
    });
    window.removeEventListener("keyup", this.handleKeyUp, { capture: true });
    window.removeEventListener("keypress", this.preventGameControlDefault, {
      capture: true,
    });
    window.removeEventListener("gamepadconnected", this.handleGamepadChange);
    window.removeEventListener("gamepaddisconnected", this.handleGamepadChange);
    window.removeEventListener("blur", this.handleBlur);
  }

  subscribe = (listener: () => void) => {
    this.subscribers.add(listener);

    return () => {
      this.subscribers.delete(listener);
    };
  };

  private buildControllers() {
    const nextControllers: GameController[] = [];
    const gamepads = navigator.getGamepads?.() ?? [];
    const virtualById = new Map(this.virtualControllers.map(controller => [controller.id, controller]));

    for (const gamepad of gamepads) {
      if (gamepad?.connected) {
        nextControllers.push(
          buildGamepadController(gamepad, this.assignments, this.previousButtons, virtualById.get(`gamepad-${gamepad.index}`)),
        );
      }
    }

    nextControllers.push(
      buildKeyboardController(
        this.pressedKeys,
        this.pendingKeys,
        this.assignments,
        this.previousButtons,
        virtualById.get("keyboard-dev"),
      ),
    );

    for (const virtualController of virtualById.values()) {
      // Touch controls can mirror a physical player's input, but must never
      // create a second snapshot (which also resets that controller's edges).
      // A persisted mirror must not masquerade as a disconnected gamepad.
      if (virtualController.id === "keyboard-dev" || virtualController.id.startsWith("gamepad-")) continue;
      nextControllers.push(
        buildVirtualController(
          virtualController,
          this.assignments,
          this.previousButtons,
        ),
      );
    }

    this.pendingKeys.clear();
    return nextControllers;
  }

  private handleGamepadChange = () => {
    this.refreshControllers(true);
  };

  private handleBlur = () => {
    this.pressedKeys.clear();
    this.pendingKeys.clear();
  };

  private handleKeyDown = (event: KeyboardEvent) => {
    if (!this.captureKeyboard) {
      return;
    }
    if (!isTypingTarget(event.target)) {
      this.preventGameControlDefault(event);
      this.pressedKeys.add(event.code);
      this.pendingKeys.add(event.code);
    }
  };

  private handleKeyUp = (event: KeyboardEvent) => {
    if (!this.captureKeyboard) {
      return;
    }
    this.preventGameControlDefault(event);
    this.pressedKeys.delete(event.code);
  };

  private notify() {
    for (const subscriber of this.subscribers) {
      subscriber();
    }
  }

  private refreshControllers(includeSticks = this.notifyOnStickChange) {
    const nextControllers = this.buildControllers();
    this.controllers = nextControllers;

    if (!controllersEqual(this.reactControllers, nextControllers, {
      includeSticks,
    })) {
      this.reactControllers = nextControllers;
      this.notify();
    }
  }

  private preventGameControlDefault = (event: KeyboardEvent) => {
    if (!this.captureKeyboard) {
      return;
    }
    if (!isTypingTarget(event.target) && GAME_CONTROL_KEY_CODES.has(event.code)) {
      event.preventDefault();
    }
  };

  private tick = () => {
    this.refreshControllers();
    this.frameId = requestAnimationFrame(this.tick);
  };
}

export function useGameControllers({
  captureKeyboard = true,
  notifyOnStickChange = true,
  virtualController,
  virtualControllers,
}: {
  captureKeyboard?: boolean;
  notifyOnStickChange?: boolean;
  virtualController?: VirtualControllerState;
  virtualControllers?: VirtualControllerState[];
} = {}) {
  const controllerStore = useMemo(() => new GameControllerStore(), []);
  const nextVirtualControllers = useMemo(
    () => virtualControllers ?? (virtualController ? [virtualController] : []),
    [virtualController, virtualControllers],
  );

  useEffect(() => {
    controllerStore.start();

    return () => controllerStore.stop();
  }, [controllerStore]);

  useEffect(() => {
    controllerStore.setCaptureKeyboard(captureKeyboard);
  }, [captureKeyboard, controllerStore]);

  useEffect(() => {
    controllerStore.setNotifyOnStickChange(notifyOnStickChange);
  }, [controllerStore, notifyOnStickChange]);

  useEffect(() => {
    controllerStore.setVirtualControllers(nextVirtualControllers);
  }, [controllerStore, nextVirtualControllers]);

  const controllers = useSyncExternalStore(
    controllerStore.subscribe,
    controllerStore.getReactSnapshot,
    controllerStore.getReactSnapshot,
  );

  const assignPlayer = useCallback((controllerId: string, playerId: string) => {
    controllerStore.assignPlayer(controllerId, playerId);
  }, [controllerStore]);

  const dropPlayer = useCallback((controllerId: string) => {
    controllerStore.dropPlayer(controllerId);
  }, [controllerStore]);

  return {
    assignments: controllerStore.getAssignments(),
    assignPlayer,
    controllerStore,
    controllers,
    dropPlayer,
  };
}
