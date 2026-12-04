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
   * First call: sets navigator.audioSession.type = "playback" if present, creates the
   * context and the master gain and calls resume(). Later calls: resume() when the state
   * is not "running"; a context left "interrupted" gets suspend() then resume().
   */
  unlock(): void;
  /** Master gain to 0 or 1 at once (E9); muting stops the music, unmuting restarts it. */
  setMuted(muted: boolean): void;
  /** One effect per event of one step; nothing while muted or without a running context. */
  play(events: readonly GameEvent[]): void;
  /** Music for a running game; starts as soon as the context runs and sound is on. */
  startMusic(level: number): void;
  /** The calm menu loop; plays while the context runs, sound is on and the page is visible. */
  startMenuMusic(): void;
  setLevel(level: number): void;
  /** Driving tick of the game loop while less than a third of the timer is left. */
  setUrgent(urgent: boolean): void;
  /**
   * Hidden: stop the music scheduler and suspend the context, so notes already scheduled
   * fall silent too. Visible: try resume(); the wanted loop restarts from bar 1 once the
   * context runs.
   */
  setVisible(visible: boolean): void;
}

interface Engine {
  ctx: AudioContext;
  master: GainNode;
  effects: Effects;
  music: Music;
}

function setPlaybackSession(): void {
  try {
    const nav = navigator as Navigator & { audioSession?: { type: string } };
    if (nav.audioSession) nav.audioSession.type = "playback";
  } catch {
    // Optional feature; the game sounds as the browser decides.
  }
}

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
  let visible = true;
  /** The wanted music: the menu loop, the game loop at a level, or none. */
  let wantedMusic: { mode: "menu" } | { mode: "game"; level: number } | null = null;
  /** The loop the music engine was last started with. */
  let playingMode: "menu" | "game" | null = null;
  let urgent = false;
  let engine: Engine | null = null;
  /** Web Audio is missing or failed to start; stays silent for good. */
  let unavailable = false;

  /** Runs the wanted music exactly when it is wanted and can be heard. */
  function syncMusic(): void {
    if (!engine) return;
    const { ctx, music } = engine;
    const audible = !isMuted && visible && !documentHidden() && ctx.state === "running";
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
    setPlaybackSession();
    try {
      if (typeof AudioContext !== "function") return null;
      const ctx = new AudioContext();
      const master = ctx.createGain();
      master.gain.value = isMuted ? 0 : 1;
      master.connect(ctx.destination);
      ctx.onstatechange = syncMusic;
      return { ctx, master, effects: createEffects(ctx, master), music: createMusic(ctx, master) };
    } catch {
      return null;
    }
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
      if (!engine) {
        engine = create();
        if (!engine) {
          unavailable = true;
          return;
        }
        resume(engine.ctx);
        return;
      }
      const { ctx } = engine;
      if (ctx.state === "running") return;
      if ((ctx.state as string) === "interrupted") {
        try {
          ctx.suspend().then(
            () => resume(ctx),
            () => resume(ctx),
          );
        } catch {
          resume(ctx);
        }
        return;
      }
      resume(ctx);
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
    play(events: readonly GameEvent[]): void {
      if (!engine || isMuted || engine.ctx.state !== "running") return;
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
      syncMusic();
      if (!engine) return;
      const { ctx } = engine;
      if (!visible) {
        try {
          // Visible again before the suspend settled: resume at once.
          ctx.suspend().then(
            () => {
              if (visible) resume(ctx);
            },
            () => {},
          );
        } catch {
          // A context that cannot suspend is silent through the stopped sequencer.
        }
        return;
      }
      if (ctx.state !== "running") resume(ctx);
    },
  };
}
