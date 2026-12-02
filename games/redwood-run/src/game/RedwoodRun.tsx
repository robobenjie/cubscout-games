"use client";

import { GameControllerStore } from "@tv-arcade/kit/input";
import { useEffect, useRef, useState } from "react";
import { makeDisplay } from "./display";
import { advanceFlight, newFlight, VILLAGE_SCORE } from "./flight";
import { advanceVillage, DISMOUNT_TIME, LANDING_TIME, meadow, newVillage } from "./village";

type Mode = "ready" | "flying" | "landing" | "village" | "crashed" | "unavailable";
type FirePhase = "ready" | "breathing" | "recharging";
const BEST_KEY = "redwood-run/best";
const READY_FIRE = { phase: "ready" as FirePhase, tenths: 0 };

function readBest() {
  try {
    return Math.max(0, Number(localStorage.getItem(BEST_KEY)) || 0);
  } catch {
    return 0;
  }
}

export function RedwoodRun() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const startFlight = useRef<() => void>(null);
  const touchSteering = useRef(0);
  const touchDepth = useRef(0);
  const touchStrike = useRef(false);
  const [status, setStatus] = useState<{ mode: Mode; score: number; best: number }>({ mode: "ready", score: 0, best: 0 });
  const [fireHud, setFireHud] = useState(READY_FIRE);
  const [trimmed, setTrimmed] = useState(0);

  useEffect(() => {
    if (!canvas.current) return;
    let best = readBest();
    let display: ReturnType<typeof makeDisplay>;
    try {
      display = makeDisplay(canvas.current);
    } catch {
      setStatus({ mode: "unavailable", score: 0, best });
      return;
    }

    let mode: Mode = "ready";
    let flight = newFlight();
    let village = newVillage();
    let idleTime = 0;
    let previous = performance.now();
    let frame: number;
    let previousFireHud = READY_FIRE;
    const controllers = new GameControllerStore();
    controllers.start();
    setStatus({ mode, score: 0, best });

    function start() {
      if (mode === "flying" || mode === "landing") return;
      mode = "flying";
      flight = newFlight();
      village = newVillage();
      setTrimmed(0);
      clearTouch();
      previousFireHud = READY_FIRE;
      setFireHud(READY_FIRE);
      setStatus({ mode, score: 0, best });
    }
    startFlight.current = start;

    function clearTouch() {
      touchSteering.current = 0;
      touchDepth.current = 0;
      touchStrike.current = false;
    }

    function tick(now: number) {
      // Cap the time step so returning to a tab never skips a tree.
      const dt = Math.min((now - previous) / 1000, 0.05);
      previous = now;
      let axis = 0;
      let depth = 0;
      let fireHeld = false;
      let strike = touchStrike.current;
      touchStrike.current = false;
      for (const controller of controllers.getControllers()) {
        if ((mode === "ready" || mode === "crashed") && (controller.wasPressed("a") || controller.wasPressed("start"))) start();
        fireHeld ||= controller.isPressed("dpadUp") || (controller.kind === "gamepad" && controller.isPressed("a"));
        strike ||= controller.wasPressed("dpadDown") || controller.wasPressed("a");
        const direction = controller.dpad.x || controller.sticks.left.x;
        if (Math.abs(direction) > Math.abs(axis)) axis = direction;
        const forward = controller.sticks.left.y || -Number(controller.isPressed("dpadUp"));
        if (Math.abs(forward) > Math.abs(depth)) depth = forward;
      }
      const steering = touchSteering.current || axis;
      if (mode === "flying" && !document.hidden) {
        const score = flight.score;
        advanceFlight(flight, dt, steering, fireHeld);
        const fireTime = (flight.fireEndsAt ?? flight.fireReadyAt) - flight.time;
        const phase: FirePhase = flight.fireEndsAt !== null ? "breathing" : fireTime > 0 ? "recharging" : "ready";
        const tenths = Math.max(0, Math.ceil(fireTime * 10));
        if (phase !== previousFireHud.phase || tenths !== previousFireHud.tenths) {
          previousFireHud = { phase, tenths };
          setFireHud(previousFireHud);
        }
        if (flight.score > best) {
          best = flight.score;
          try { localStorage.setItem(BEST_KEY, String(best)); } catch { /* The run stays playable without storage. */ }
        }
        if (flight.crashed) mode = "crashed";
        else if (flight.score === VILLAGE_SCORE) mode = "landing";
        if (mode === "crashed" || score !== flight.score) setStatus({ mode, score: flight.score, best });
      } else if ((mode === "landing" || mode === "village") && !document.hidden) {
        const previousTrimmed = village.trimmed;
        advanceVillage(village, dt, steering, touchDepth.current || depth, mode === "village" && strike);
        if (village.trimmed !== previousTrimmed) setTrimmed(village.trimmed);
        if (mode === "landing" && village.time >= LANDING_TIME + DISMOUNT_TIME) {
          mode = "village";
          setStatus({ mode, score: flight.score, best });
        }
      } else if (mode === "ready") {
        idleTime += dt;
      }
      const flying = mode === "flying" && !document.hidden;
      if (mode === "landing" || mode === "village") display.drawVillage(village, flight.x, flight.time);
      else display.draw(flight, mode === "ready", idleTime, flying ? steering : 0, flying && flight.fireEndsAt !== null, dt);
      frame = requestAnimationFrame(tick);
    }

    window.addEventListener("blur", clearTouch);
    frame = requestAnimationFrame(tick);
    return () => {
      startFlight.current = null;
      cancelAnimationFrame(frame);
      window.removeEventListener("blur", clearTouch);
      controllers.stop();
      display.dispose();
    };
  }, []);

  const score = String(status.score).padStart(2, "0");
  const best = String(status.best).padStart(2, "0");
  return (
    <main className="arcade">
      <header className="masthead">
        <div className="wordmark"><span className="emblem" aria-hidden="true">✦</span> REDWOOD RUN</div>
        <div className="best"><span>PERSONAL BEST</span><strong>{best}</strong></div>
      </header>

      <section className="stage" aria-label="Redwood Run game">
        <canvas ref={canvas} aria-hidden="true" />
        <div className="scanlines" aria-hidden="true" />

        {status.mode === "ready" && (
          <div className="intro">
            <div className="intro-content">
              <p className="eyebrow">THE REDWOOD FOREST</p>
              <h1>REDWOOD<br /><span>RUN</span></h1>
              <p className="summary">Dodge trees or clear a path with dragon fire. Clear 30 to reach Hearthwood Village.</p>
              <button type="button" className="play" onClick={() => startFlight.current?.()}><span aria-hidden="true">▶</span> Take flight</button>
            </div>
          </div>
        )}

        {(status.mode === "landing" || status.mode === "village") && (
          <div className="game-hud village-hud">
            <span aria-live="polite">{status.mode === "landing" ? "30 TREES CLEARED · LANDING" : "EXPLORE ON FOOT"}</span>
            <strong>Hearthwood Village</strong>
            {status.mode === "village" && <span>Grass trimmed {trimmed}/{meadow.length}</span>}
          </div>
        )}

        {status.mode === "flying" && (
          <>
            <div className="game-hud" aria-live="polite"><span>TREES CLEARED</span><strong>{score}</strong></div>
            <div className="game-hud fire-hud" data-phase={fireHud.phase}>
              <span>DRAGON FIRE</span>
              <strong>{fireHud.phase === "ready" ? "Ready" : `${fireHud.phase === "breathing" ? "Fire" : "Recharge"} ${(fireHud.tenths / 10).toFixed(1)}s`}</strong>
            </div>
          </>
        )}

        {status.mode === "crashed" && (
          <div className="results">
            <div className="results-card" aria-live="polite">
              <p className="eyebrow">FLIGHT COMPLETE</p>
              <h1>Tree ahead!</h1>
              <p>You cleared <strong>{status.score}</strong> {status.score === 1 ? "tree" : "trees"}.</p>
              <button type="button" className="play" onClick={() => startFlight.current?.()}><span aria-hidden="true">↻</span> Fly again</button>
            </div>
          </div>
        )}

        {status.mode === "unavailable" && (
          <div className="results"><div className="results-card"><h1>Forest unavailable</h1><p>Turn on WebGL in your browser to take flight.</p></div></div>
        )}

        {(status.mode === "flying" || status.mode === "village") && (
          <div className="touch-controls">
            {([-1, 1] as const).map((direction) => (
              <button
                key={direction}
                type="button"
                aria-label={direction < 0 ? "Steer left" : "Steer right"}
                onPointerDown={(event) => {
                  event.currentTarget.setPointerCapture(event.pointerId);
                  touchSteering.current = direction;
                }}
                onLostPointerCapture={() => {
                  if (touchSteering.current === direction) touchSteering.current = 0;
                }}
              >{direction < 0 ? "←" : "→"}</button>
            ))}
            {status.mode === "village" && (
              <div className="touch-village">
                {([-1, 1] as const).map((direction) => (
                  <button
                    key={direction}
                    type="button"
                    aria-label={direction < 0 ? "Walk forward" : "Walk back"}
                    onPointerDown={(event) => {
                      event.currentTarget.setPointerCapture(event.pointerId);
                      touchDepth.current = direction;
                    }}
                    onLostPointerCapture={() => {
                      if (touchDepth.current === direction) touchDepth.current = 0;
                    }}
                  >{direction < 0 ? "↑" : "↓"}</button>
                ))}
                <button type="button" aria-label="Swing sword" onClick={() => { touchStrike.current = true; }}>⚔</button>
              </div>
            )}
          </div>
        )}
      </section>

      <footer className="controls" aria-label="Controls">
        {status.mode === "village" ? (
          <>
            <div><span className="controls-label">WALK</span><kbd>←</kbd><kbd>↑</kbd><kbd>→</kbd><span>or WASD / left stick</span></div>
            <div><span className="controls-label">SWING SWORD</span><kbd>↓</kbd><kbd>Space</kbd><span>or controller <kbd>A</kbd></span></div>
            <button type="button" className="village-replay" onClick={() => startFlight.current?.()}>Fly again ↻</button>
          </>
        ) : (
          <>
        <div><span className="controls-label">STEER</span><span className="key-group"><kbd>←</kbd><kbd>→</kbd></span><span className="conjunction">or</span><span className="key-group"><kbd>A</kbd><kbd>D</kbd></span></div>
        <div><span className="controls-label">BREATHE FIRE</span><kbd>↑</kbd><span className="conjunction">or</span><span>Controller <kbd>A</kbd></span></div>
        <div><span className="controls-label">CONTROLLER</span><span>Left stick / D-pad</span><span className="control-separator">·</span><span><kbd>A</kbd> Start</span></div>
          </>
        )}
      </footer>
    </main>
  );
}
