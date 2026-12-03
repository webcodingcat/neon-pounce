// The end of a move: life loss, game over or the spawn of the next piece.
import { drawPiece } from "./draw.ts";
import { levelFor } from "./score.ts";
import { TUNING, type Tuning } from "./tuning.ts";
import type { GameEvent, GameState } from "./types.ts";

export function levelInfo(
  level: number,
  tuning: Tuning = TUNING,
): { timerMs: number; colours: number; multiplier: number } {
  const row = tuning.levels[Math.min(Math.max(level, 1), tuning.levels.length) - 1];
  if (!row) throw new Error(`tuning has no level ${level}`);
  return { timerMs: row.timerMs, colours: row.colours, multiplier: row.multiplier };
}

export interface StepResult {
  state: GameState;
  events: GameEvent[];
}

/**
 * Finishes a move whose own events are already in `events`: takes a life
 * (and the combo) when `loseLife` is set, raises the level to the one of the
 * placement count, then ends the game on the last life or spawns the next
 * piece with the full timer and colours of the current level.
 */
export function endTurn(
  state: GameState,
  events: GameEvent[],
  loseLife: boolean,
  tuning: Tuning,
): StepResult {
  let lives = state.lives;
  let combo = state.combo;
  if (loseLife) {
    lives -= 1;
    combo = 0;
    events.push({ type: "lifeLost", livesLeft: lives });
  }

  const level = levelFor(state.placements, tuning);
  if (level > state.level) events.push({ type: "levelUp", level });

  if (lives <= 0) {
    events.push({ type: "gameOver" });
    return { state: { ...state, lives, combo, level, timerMs: null, status: "over" }, events };
  }

  const info = levelInfo(level, tuning);
  // Position weights use the rings after this move, any clear included.
  const refillColours = info.colours !== levelInfo(state.level, tuning).colours;
  const drawn = drawPiece(state, info.colours, refillColours, tuning);
  events.push({ type: "spawned", piece: drawn.piece });
  return {
    state: {
      ...state,
      lives,
      combo,
      level,
      rng: drawn.rng,
      positionBag: drawn.positionBag,
      colourBag: drawn.colourBag,
      lastWasBonus: drawn.lastWasBonus,
      current: drawn.piece,
      timerMs: info.timerMs,
      spawnAgeMs: 0,
      mistaps: 0,
    },
    events,
  };
}

/** The current piece ran out of time: it is lost and so is a life. */
export function timeout(state: GameState, events: GameEvent[], tuning: Tuning): StepResult {
  events.push({ type: "timeout" });
  return endTurn(state, events, true, tuning);
}

/** A swipe: a discard while the stock lasts, else a give-up that costs a life. */
export function swipe(state: GameState, tuning: Tuning): StepResult {
  if (state.discards > 0) {
    return endTurn(
      { ...state, discards: state.discards - 1 },
      [{ type: "discarded" }],
      false,
      tuning,
    );
  }
  return endTurn(state, [{ type: "gaveUp" }], true, tuning);
}

/** Elapsed time: the spawn age always grows, the timer runs down when there is one. */
export function tick(state: GameState, ms: number, tuning: Tuning): StepResult {
  const spawnAgeMs = state.spawnAgeMs + ms;
  if (state.timerMs === null) return { state: { ...state, spawnAgeMs }, events: [] };
  const timerMs = state.timerMs - ms;
  const next = { ...state, spawnAgeMs, timerMs };
  if (timerMs <= 0) return timeout(next, [], tuning);
  return { state: next, events: [] };
}
