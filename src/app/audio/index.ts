// The only audio entry point of the app (SPEC "Sound", ARCHITECTURE "Browser app").
// One guarded AudioContext, created inside a user gesture; every voice goes through
// one master GainNode, the last node before destination. Missing or failing Web
// Audio means "no sound" and never throws; mute still works and is remembered.
import type { GameEvent } from "../../core/index.ts";
import { createEffects, type Effects } from "./effects.ts";
import { createMusic, type Music } from "./music.ts";

export interface Sound {
  /**
   * Call synchronously inside a user gesture handler (canvas pointerup, button click).
   * Without an engine: creates a fresh context, master gain (at the current mute
   * setting), effects and music and calls resume(); the game sets no
   * navigator.audioSession type, so the iPhone silent switch mutes it like other web
   * pages. A "suspended" context younger than about 1 s gets resume() again; an
   * "interrupted" or older one is closed and replaced by a fresh one, since iOS may
   * never resume it.
   */
  unlock(): void;
  /** Master gain to 0 or 1 at once (E9); muting stops the music, unmuting restarts it. */
  setMuted(muted: boolean): void;
  /** Off: no loop plays and nothing is scheduled; on: the wanted loop starts when audible. */
  setMusicOn(on: boolean): void;
  /** Off: play() plays nothing. The master gain stays the mute only. */
  setEffectsOn(on: boolean): void;
  /**
   * One effect per event of one step; nothing while muted, with effects off or without
   * a running context.
   */
  play(events: readonly GameEvent[]): void;
  /** Music for a running game; starts as soon as the context runs and sound is on. */
  startMusic(level: number): void;
  /** The calm menu loop; plays while the context runs, sound is on and the page is visible. */
  startMenuMusic(): void;
  setLevel(level: number): void;
  /** Driving tick of the game loop while less than a third of the timer is left. */
  setUrgent(urgent: boolean): void;
  /**
   * Hidden: stop the music scheduler, close the context (notes already scheduled fall
   * silent too) and drop the engine. Visible: if sound had been started, create a fresh
   * engine (or keep a running or young one, as unlock() does) and resume it; the wanted
   * loop restarts from bar 1 once the context runs.
   */
  setVisible(visible: boolean): void;
}

interface Engine {
  ctx: AudioContext;
  master: GainNode;
  effects: Effects;
  music: Music;
  /** performance.now() at creation. */
  createdAt: number;
}

/** A "suspended" context younger than this may still be resuming and is kept. */
const FRESH_MS = 1000;

/** The page counts as hidden when the document says so (read at each call, E10). */
function documentHidden(): boolean {
  try {
    return typeof document !== "undefined" && document.visibilityState === "hidden";
  } catch {
    return false;
  }
}

export function createSound(muted: boolean): Sound {
  let isMuted = muted;
  /** The music and effects switches (AV-13); mute never changes them. */
  let musicOn = true;
  let effectsOn = true;
  let visible = true;
  /** The wanted music: the menu loop, the game loop at a level, or none. */
  let wantedMusic: { mode: "menu" } | { mode: "game"; level: number } | null = null;
  /** The loop the music engine was last started with. */
  let playingMode: "menu" | "game" | null = null;
  let urgent = false;
  let engine: Engine | null = null;
  /** Web Audio is missing or failed to start; stays silent for good. */
  let unavailable = false;
  /** An engine had been created, so becoming visible again creates a fresh one. */
  let started = false;

  /** Runs the wanted music exactly when it is wanted and can be heard. */
  function syncMusic(): void {
    if (!engine) return;
    const { ctx, music } = engine;
    const audible = musicOn && !isMuted && visible && !documentHidden() && ctx.state === "running";
    try {
      if (wantedMusic && audible) {
        if (music.playing && playingMode === wantedMusic.mode) return;
        if (wantedMusic.mode === "game") {
          music.start(wantedMusic.level);
          music.setUrgent(urgent);
        } else {
          music.startMenu();
        }
        playingMode = wantedMusic.mode;
      } else if (music.playing) {
        music.stop();
      }
    } catch {
      // No sound rather than an error in the game.
    }
  }

  function resume(ctx: AudioContext): void {
    try {
      ctx.resume().then(syncMusic, () => {});
    } catch {
      // A context that cannot resume stays silent.
    }
  }

  function create(): Engine | null {
    try {
      if (typeof AudioContext !== "function") return null;
      const ctx = new AudioContext();
      const master = ctx.createGain();
      master.gain.value = isMuted ? 0 : 1;
      master.connect(ctx.destination);
      ctx.onstatechange = syncMusic;
      return {
        ctx,
        master,
        effects: createEffects(ctx, master),
        music: createMusic(ctx, master),
        createdAt: performance.now(),
      };
    } catch {
      return null;
    }
  }

  /** Stops the music and closes the context of the current engine; errors are ignored. */
  function dropEngine(): void {
    if (!engine) return;
    const { ctx, music } = engine;
    engine = null;
    playingMode = null;
    try {
      if (music.playing) music.stop();
    } catch {
      // The context is closed below anyway.
    }
    try {
      ctx.onstatechange = null;
      ctx.close().catch(() => {});
    } catch {
      // A context that cannot close is dropped all the same.
    }
  }

  /** Creates a fresh engine and resumes it; a failure leaves the game silent for good. */
  function startEngine(): void {
    engine = create();
    if (!engine) {
      unavailable = true;
      return;
    }
    started = true;
    resume(engine.ctx);
  }

  /**
   * Makes sure a running or resuming engine exists: keeps a running one, resumes a young
   * "suspended" one again, and replaces an "interrupted", older or missing one.
   */
  function ensureEngine(): void {
    if (engine) {
      const state = engine.ctx.state as string;
      if (state === "running") {
        syncMusic();
        return;
      }
      if (state === "suspended" && performance.now() - engine.createdAt < FRESH_MS) {
        resume(engine.ctx);
        return;
      }
    }
    dropEngine();
    startEngine();
  }

  function fire(effects: Effects, event: GameEvent, events: readonly GameEvent[]): void {
    switch (event.type) {
      case "placed":
        effects.placement();
        break;
      case "mistap":
        effects.mistap();
        break;
      case "discarded":
      case "gaveUp":
        effects.discard();
        break;
      case "ringCleared":
        if (event.singleColour) effects.singleColour();
        else effects.clear(event.combo);
        break;
      case "cleaned":
        // A filled ring sounds through its own ringCleared event.
        if (!events.some((e) => e.type === "ringCleared" && e.ring === event.ring)) {
          effects.clear(1);
        }
        break;
      case "lifeLost":
        // The last life sounds through gameOver instead.
        if (event.livesLeft > 0) effects.lifeLost();
        break;
      case "gameOver":
        effects.gameOver();
        break;
      default:
        break;
    }
  }

  return {
    unlock(): void {
      if (unavailable) return;
      ensureEngine();
    },
    setMuted(muted: boolean): void {
      isMuted = muted;
      if (engine) {
        const gain = engine.master.gain;
        gain.cancelScheduledValues(engine.ctx.currentTime);
        gain.value = muted ? 0 : 1;
      }
      syncMusic();
    },
    setMusicOn(on: boolean): void {
      musicOn = on;
      syncMusic();
    },
    setEffectsOn(on: boolean): void {
      effectsOn = on;
    },
    play(events: readonly GameEvent[]): void {
      if (!engine || isMuted || !effectsOn || engine.ctx.state !== "running") return;
      const { effects } = engine;
      try {
        for (const event of events) fire(effects, event, events);
      } catch {
        // No sound rather than an error in the game.
      }
    },
    startMusic(level: number): void {
      wantedMusic = { mode: "game", level };
      urgent = false;
      if (engine?.music.playing) engine.music.stop();
      syncMusic();
    },
    startMenuMusic(): void {
      if (wantedMusic?.mode === "menu") return;
      wantedMusic = { mode: "menu" };
      syncMusic();
    },
    setLevel(level: number): void {
      if (wantedMusic?.mode !== "game") return;
      wantedMusic = { mode: "game", level };
      engine?.music.setLevel(level);
    },
    setUrgent(isUrgent: boolean): void {
      if (urgent === isUrgent) return;
      urgent = isUrgent;
      if (wantedMusic?.mode === "game") engine?.music.setUrgent(isUrgent);
    },
    setVisible(isVisible: boolean): void {
      visible = isVisible;
      if (!visible) {
        dropEngine();
        return;
      }
      if (unavailable || !started) return;
      ensureEngine();
    },
  };
}
