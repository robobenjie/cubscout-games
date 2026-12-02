"use client";

import {
  type PointerEvent,
  useEffect,
  useRef,
  useState,
} from "react";
import {
  type ControllerButton,
  type StickSnapshot,
  type VirtualControllerState,
} from "./controllers";

export const EMPTY_STICK = { x: 0, y: 0 } satisfies StickSnapshot;

export const TOUCH_CONTROLLER_OPTIONS = [
  { color: "#22c55e", id: "touch-green", label: "Touch Green" },
  { color: "#38bdf8", id: "touch-blue", label: "Touch Blue" },
  { color: "#f97316", id: "touch-orange", label: "Touch Orange" },
  { color: "#d946ef", id: "touch-pink", label: "Touch Pink" },
] as const;

export type TouchControllerOption = {
  color: string;
  id: string;
  label: string;
};

export function createEmptyTouchControllers(): VirtualControllerState[] {
  return TOUCH_CONTROLLER_OPTIONS.map((option) => ({
    id: option.id,
    label: option.label,
    buttons: {},
    sticks: {
      left: EMPTY_STICK,
      right: EMPTY_STICK,
    },
  }));
}

export function resetVirtualController(controller: VirtualControllerState) {
  return {
    ...controller,
    buttons: {},
    sticks: {
      left: EMPTY_STICK,
      right: EMPTY_STICK,
    },
  };
}

export function JoyConRail({
  color,
  onButtonChange,
  onControllerSelect,
  onStickChange,
  selectedControllerId,
  side,
  touchControllers,
}: {
  color: string;
  onButtonChange: (button: ControllerButton, pressed: boolean) => void;
  onControllerSelect: (controllerId: string) => void;
  onStickChange: (
    stick: keyof VirtualControllerState["sticks"],
    value: StickSnapshot,
  ) => void;
  selectedControllerId: string;
  side: "left" | "right";
  touchControllers: readonly TouchControllerOption[];
}) {
  const railStyle = {
    backgroundColor: color,
    boxShadow: `inset 0 0 18px rgba(255,255,255,0.24), 0 10px 34px ${color}55`,
  };

  if (side === "left") {
    return (
      <div
        className="grid h-full w-full max-w-[116px] grid-rows-[auto_1fr_auto] gap-2 rounded-[28px] p-2 ring-1 ring-white/35"
        data-arcade-touch-rail={side}
        style={railStyle}
      >
        <div className="grid gap-1">
          <TouchButton label="ZL" onChange={onButtonChange} value="lt" />
          <TouchButton label="L" onChange={onButtonChange} value="lb" />
        </div>
        <div className="flex min-h-0 flex-col items-center justify-evenly gap-2">
          <VirtualStick
            ariaLabel="Left stick"
            onChange={(value) => onStickChange("left", value)}
          />
          <DpadCluster onButtonChange={onButtonChange} />
        </div>
        <div className="grid grid-cols-2 gap-1">
          <TouchButton label="-" onChange={onButtonChange} value="select" />
          <TouchButton label="CAP" onChange={onButtonChange} value="x" />
        </div>
      </div>
    );
  }

  return (
    <div
      className="grid h-full w-full max-w-[116px] grid-rows-[auto_1fr_auto] gap-2 rounded-[28px] p-2 ring-1 ring-white/35"
      data-arcade-touch-rail={side}
        style={railStyle}
    >
      <div className="grid gap-1">
        <TouchButton label="ZR" onChange={onButtonChange} value="rt" />
        <TouchButton label="R" onChange={onButtonChange} value="rb" />
      </div>
      <div className="flex min-h-0 flex-col items-center justify-evenly gap-2">
        <FaceButtonCluster onButtonChange={onButtonChange} />
        <VirtualStick
          ariaLabel="Right stick"
          onChange={(value) => onStickChange("right", value)}
        />
      </div>
      <div className="grid gap-1">
        <select
          aria-label="Virtual controller"
          className="h-8 rounded-md bg-slate-950/86 px-1 text-center text-[10px] font-black uppercase text-white outline-none ring-1 ring-white/25"
          onChange={(event) => onControllerSelect(event.target.value)}
          onPointerDown={(event) => event.stopPropagation()}
          value={selectedControllerId}
        >
          {touchControllers.map((controller) => (
            <option key={controller.id} value={controller.id}>
              {controller.label}
            </option>
          ))}
        </select>
        <div className="grid grid-cols-2 gap-1">
          <TouchButton label="+" onChange={onButtonChange} value="start" />
          <TouchButton label="HOME" onChange={onButtonChange} value="home" />
        </div>
      </div>
    </div>
  );
}

function DpadCluster({
  onButtonChange,
}: {
  onButtonChange: (button: ControllerButton, pressed: boolean) => void;
}) {
  return (
    <div className="grid h-[92px] w-[92px] grid-cols-3 grid-rows-3 gap-1">
      <div />
      <TouchButton label="U" onChange={onButtonChange} value="dpadUp" />
      <div />
      <TouchButton label="L" onChange={onButtonChange} value="dpadLeft" />
      <div className="rounded-full bg-slate-950/55 ring-1 ring-white/15" />
      <TouchButton label="R" onChange={onButtonChange} value="dpadRight" />
      <div />
      <TouchButton label="D" onChange={onButtonChange} value="dpadDown" />
      <div />
    </div>
  );
}

function FaceButtonCluster({
  onButtonChange,
}: {
  onButtonChange: (button: ControllerButton, pressed: boolean) => void;
}) {
  return (
    <div className="grid h-[104px] w-[104px] grid-cols-3 grid-rows-3 gap-1">
      <div />
      <TouchButton label="X" onChange={onButtonChange} value="x" />
      <div />
      <TouchButton label="Y" onChange={onButtonChange} value="y" />
      <div className="rounded-full bg-slate-950/55 ring-1 ring-white/15" />
      <TouchButton label="A" onChange={onButtonChange} value="a" />
      <div />
      <TouchButton label="B" onChange={onButtonChange} value="b" />
      <div />
    </div>
  );
}

function TouchButton({
  label,
  onChange,
  value,
}: {
  label: string;
  onChange: (button: ControllerButton, pressed: boolean) => void;
  value: ControllerButton;
}) {
  const pressedAt = useRef(0);
  const releaseTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => {
    if (releaseTimer.current !== null) clearTimeout(releaseTimer.current);
    onChange(value, false);
  }, [onChange, value]);
  const handlePointerDown = (event: PointerEvent<HTMLButtonElement>) => {
    if (releaseTimer.current !== null) clearTimeout(releaseTimer.current);
    pressedAt.current = performance.now();
    event.currentTarget.setPointerCapture(event.pointerId);
    onChange(value, true);
  };
  const release = (event: PointerEvent<HTMLButtonElement>) => {
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    // Keep a short tap visible across React's commit and the controller store's
    // animation-frame poll. A down/up pair can otherwise vanish between polls.
    if (releaseTimer.current !== null) clearTimeout(releaseTimer.current);
    releaseTimer.current = setTimeout(() => {
      releaseTimer.current = null;
      onChange(value, false);
    }, Math.max(0, 80 - (performance.now() - pressedAt.current)));
  };

  return (
    <button
      aria-label={label}
      className="grid min-h-0 touch-none place-items-center rounded-full bg-slate-950/82 text-[clamp(0.68rem,2.6vh,1rem)] font-black text-white shadow-[inset_0_-4px_0_rgba(0,0,0,0.34)] ring-1 ring-white/20 active:translate-y-0.5 active:bg-slate-800"
      onContextMenu={(event) => event.preventDefault()}
      onPointerCancel={release}
      onLostPointerCapture={release}
      onPointerDown={handlePointerDown}
      onPointerLeave={release}
      onPointerUp={release}
      type="button"
    >
      {label}
    </button>
  );
}

function VirtualStick({
  ariaLabel,
  onChange,
}: {
  ariaLabel: string;
  onChange: (value: StickSnapshot) => void;
}) {
  const [knob, setKnob] = useState(EMPTY_STICK);
  const baseRef = useRef<HTMLButtonElement | null>(null);

  const updateFromPointer = (event: PointerEvent<HTMLButtonElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    const radius = rect.width / 2;
    const rawX = event.clientX - rect.left - radius;
    const rawY = event.clientY - rect.top - radius;
    const distance = Math.hypot(rawX, rawY);
    const clamp = distance > radius ? radius / distance : 1;
    const visual = { x: rawX * clamp, y: rawY * clamp };
    const value = {
      x: Math.max(-1, Math.min(1, visual.x / radius)),
      y: Math.max(-1, Math.min(1, visual.y / radius)),
    };

    setKnob(value);
    onChange(value);
  };

  const reset = (event: PointerEvent<HTMLButtonElement>) => {
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    setKnob(EMPTY_STICK);
    onChange(EMPTY_STICK);
  };

  return (
    <button
      aria-label={ariaLabel}
      className="relative aspect-square w-[min(92px,23vh)] touch-none rounded-full bg-slate-950/82 shadow-[inset_0_0_18px_rgba(0,0,0,0.48)] ring-1 ring-white/24"
      onContextMenu={(event) => event.preventDefault()}
      onPointerCancel={reset}
      onLostPointerCapture={reset}
      onPointerDown={(event) => {
        event.currentTarget.setPointerCapture(event.pointerId);
        updateFromPointer(event);
      }}
      onPointerMove={(event) => {
        if (baseRef.current?.hasPointerCapture(event.pointerId)) {
          updateFromPointer(event);
        }
      }}
      onPointerUp={reset}
      ref={baseRef}
      type="button"
    >
      <span
        className="absolute left-1/2 top-1/2 h-[54%] w-[54%] rounded-full bg-slate-200 shadow-[inset_0_-6px_0_rgba(15,23,42,0.28),0_5px_14px_rgba(0,0,0,0.28)]"
        style={{
          transform: `translate(calc(-50% + ${knob.x * 26}px), calc(-50% + ${
            knob.y * 26
          }px))`,
        }}
      />
    </button>
  );
}
