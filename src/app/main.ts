// Entry point of the browser app: owns the single GameState, the frame loop and the screens.
import "./style.css";
import { type GameState, type Input, levelInfo, newGame, step } from "../core/index.ts";
import { createSound } from "./audio/index.ts";
import { createHaptics } from "./haptics.ts";
import { attachInput, type Swipe } from "./input.ts";
import { computeLayout, type Layout } from "./layout.ts";
import { createAnimations } from "./render/animations.ts";
import { drawBoard, resizeCanvas, setPalette, setReducedEffects } from "./render/board.ts";
import type { PaletteId } from "./render/palettes.ts";
import { muteButton } from "./screens/dom.ts";
import { showGameOver } from "./screens/gameover.ts";
import { showHowToPlay } from "./screens/howtoplay.ts";
import { type Hud, mountHud } from "./screens/hud.ts";
import { showPause } from "./screens/pause.ts";
import { showSettings } from "./screens/settings.ts";
import { showStart } from "./screens/start.ts";
import {
  clearSave,
  loadBest,
  loadSave,
  loadSettings,
  saveBest,
  saveGame,
  saveSettings,
} from "./storage.ts";

/** Longest frame delta fed to the core; a longer gap (background tab, stall) is clamped. */
const MAX_FRAME_MS = 100;

function randomSeed(): number {
  return crypto.getRandomValues(new Uint32Array(1))[0] ?? 0;
}

function byId(id: string): HTMLElement {
  const node = document.getElementById(id);
  if (!node) throw new Error(`#${id} missing`);
  return node;
}

const board = byId("board");
const hudRoot = byId("hud");
const overlayRoot = byId("overlay");
const canvas = byId("board-canvas");
if (!(canvas instanceof HTMLCanvasElement)) throw new Error("#board-canvas is no canvas");
const boardCanvas: HTMLCanvasElement = canvas;

/** The running or last game; null until the first "Play". */
let state: GameState | null = null;
let hud: Hud | null = null;
let layout: Layout | null = null;
/** Timestamp of the previous frame; null makes the next frame a baseline only. */
let lastTs: number | null = null;
let removeScreen: (() => void) | null = null;
const anims = createAnimations();
/** True while the last frame drawn outside play still showed an animation. */
let animating = false;

/**
 * The settings, read once at boot and kept in step with what is saved. An unset
 * `reducedEffects` follows the device's reduced-motion setting, read once and not saved.
 */
const settings = loadSettings();
settings.reducedEffects ??= matchMedia("(prefers-reduced-motion: reduce)").matches;
setReducedEffects(settings.reducedEffects);
anims.setReduced(settings.reducedEffects);
const haptics = createHaptics(settings.vibration);
const sound = createSound(settings.muted);
sound.setMusicOn(settings.music);
sound.setEffectsOn(settings.effects);
/** One mute button, moved between the start screen and the HUD. */
const mute = muteButton(settings.muted, () => {
  settings.muted = !settings.muted;
  saveSettings({ muted: settings.muted });
  mute.set(settings.muted);
  sound.setMuted(settings.muted);
});
setPalette(settings.palette);

/** Opens "Settings"; "Back" calls `onBack` (the start or pause screen). */
function openSettings(onBack: () => void): void {
  setScreen(
    showSettings(
      overlayRoot,
      settings,
      {
        onPalette: (id: PaletteId) => {
          settings.palette = id;
          saveSettings({ palette: id });
          setPalette(id);
          redraw();
        },
        onMusic: (on) => {
          settings.music = on;
          saveSettings({ music: on });
          sound.setMusicOn(on);
        },
        onEffects: (on) => {
          settings.effects = on;
          saveSettings({ effects: on });
          sound.setEffectsOn(on);
        },
        onReducedEffects: (on) => {
          settings.reducedEffects = on;
          saveSettings({ reducedEffects: on });
          setReducedEffects(on);
          anims.setReduced(on);
          redraw();
        },
        onVibration: (on) => {
          settings.vibration = on;
          saveSettings({ vibration: on });
          haptics.setEnabled(on);
        },
        onBack,
      },
      haptics.supported,
    ),
  );
}

function redraw(now: number = performance.now()): void {
  if (layout && state) drawBoard(boardCanvas, layout, state, anims, now);
}

function setScreen(remove: (() => void) | null): void {
  removeScreen?.();
  removeScreen = remove;
}

/** Hides the board while the pause view (or "How to play" opened from it) shows. */
function setBoardHidden(hidden: boolean): void {
  board.classList.toggle("board-hidden", hidden);
}

function toStart(): void {
  hudRoot.replaceChildren();
  hud = null;
  setBoardHidden(false);
  sound.startMenuMusic();
  setScreen(
    showStart(
      overlayRoot,
      loadBest(),
      startGame,
      mute,
      () =>
        setScreen(
          showHowToPlay(overlayRoot, toStart, settings.palette, settings.reducedEffects === true),
        ),
      () => openSettings(toStart),
    ),
  );
}

function startGame(): void {
  setScreen(null);
  setBoardHidden(false);
  state = newGame(randomSeed());
  saveGame(state);
  lastTs = null;
  anims.clear();
  hud = mountHud(hudRoot, mute, pauseGame);
  hud.update(state);
  sound.startMusic(state.level);
  redraw();
}

/** The pause view over the hidden board; the state is paused already. The menu loop plays. */
function toPause(): void {
  setBoardHidden(true);
  sound.startMenuMusic();
  setScreen(
    showPause(overlayRoot, {
      onResume: resumeGame,
      onHowToPlay: () =>
        setScreen(
          showHowToPlay(overlayRoot, toPause, settings.palette, settings.reducedEffects === true),
        ),
      onSettings: () => openSettings(toPause),
      // The abandoned game is not offered as best (recorded only at game over).
      onNewGame: startGame,
      onMenu: abandonGame,
    }),
  );
}

/** "Menu" on the pause screen: the game is discarded without a game over; the best score stays. */
function abandonGame(): void {
  clearSave();
  toStart();
}

/** Pause button, background or page hide: a running game pauses and is saved. */
function pauseGame(): void {
  if (state?.status !== "playing") return;
  state = step(state, { type: "pause" }).state;
  saveGame(state);
  toPause();
}

function resumeGame(): void {
  if (state?.status !== "paused") return;
  state = step(state, { type: "resume" }).state;
  saveGame(state);
  setScreen(null);
  setBoardHidden(false);
  sound.unlock();
  sound.startMusic(state.level);
  hud?.update(state);
  redraw();
}

/** Boot: a saved running game comes back paused; otherwise the start screen. */
function restoreOrStart(): void {
  const saved = loadSave();
  if (!saved) {
    toStart();
    return;
  }
  state = saved.status === "playing" ? step(saved, { type: "pause" }).state : saved;
  saveGame(state);
  hud = mountHud(hudRoot, mute, pauseGame);
  hud.update(state);
  toPause();
}

function finishGame(s: GameState): void {
  sound.startMenuMusic();
  clearSave();
  const stored = loadBest();
  const newBest = s.score > stored;
  if (newBest) saveBest(s.score);
  setScreen(
    showGameOver(
      overlayRoot,
      {
        score: s.score,
        best: newBest ? s.score : stored,
        newBest,
        level: s.level,
        singleColourRings: s.singleColourRings,
        longestCombo: s.longestCombo,
      },
      startGame,
      toStart,
    ),
  );
}

function apply(input: Input, now: number, swipe?: Swipe): void {
  if (state?.status !== "playing") return;
  const before = state;
  const result = step(state, input);
  state = result.state;
  if (result.events.length > 0) {
    anims.push(result.events, before, now, swipe);
    sound.play(result.events);
    haptics.play(result.events);
    for (const e of result.events) if (e.type === "levelUp") sound.setLevel(e.level);
  }
  if (result.events.length > 0) hud?.update(state);
  if (result.events.some((e) => e.type === "gameOver")) finishGame(state);
}

function frame(ts: number): void {
  requestAnimationFrame(frame);
  if (state?.status !== "playing") {
    // The loop keeps its timestamp while paused, so the first frame after "Resume" counts fully.
    lastTs = state?.status === "paused" ? ts : null;
    // Finish running animations (a game over), then draw one last frame without them.
    if (animating || anims.active(ts)) redraw(ts);
    animating = anims.active(ts);
    return;
  }
  if (lastTs !== null) apply({ type: "tick", ms: Math.min(ts - lastTs, MAX_FRAME_MS) }, ts);
  lastTs = ts;
  const timer = state.status === "playing" ? state.timerMs : null;
  sound.setUrgent(timer !== null && timer < levelInfo(state.level).timerMs / 3);
  redraw(ts);
}

new ResizeObserver(() => {
  const width = board.clientWidth;
  const height = board.clientHeight;
  resizeCanvas(boardCanvas, width, height);
  layout = computeLayout(width, height);
  redraw();
}).observe(board);

// The audio context may only start or resume inside a user gesture; any tap on the page counts.
document.addEventListener("pointerup", () => sound.unlock());
// Visibility is read at each event (E10); a page that becomes visible again stays paused.
document.addEventListener("visibilitychange", () => {
  const visible = document.visibilityState === "visible";
  // Music stops before the pause view asks for the menu loop, so nothing starts while hidden.
  sound.setVisible(visible);
  if (!visible) pauseGame();
});
// On unload pagehide comes before visibilitychange; both leave the same paused save.
window.addEventListener("pagehide", () => {
  sound.setVisible(false);
  pauseGame();
});
// A page restored from the back-forward cache may get no visibilitychange; without this
// it would stay silent.
window.addEventListener("pageshow", () => {
  sound.setVisible(document.visibilityState === "visible");
});

attachInput(
  boardCanvas,
  () => layout,
  (input, swipe) => {
    const now = performance.now();
    const before = state;
    apply(input, now, swipe);
    if (state && state !== before && state.status !== "over") saveGame(state);
    redraw(now);
  },
);

restoreOrStart();
requestAnimationFrame(frame);
