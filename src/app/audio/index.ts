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
  setLevel(level: number): void;
  stopMusic(): void;
  /** Hidden: stop the music scheduler. Visible: try resume(), restart music if requested. */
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

export function createSound(muted: boolean): Sound {
  let isMuted = muted;
  let visible = true;
  /** Level of the requested music, null when no game wants music. */
  let musicLevel: number | null = null;
  let engine: Engine | null = null;
  /** Web Audio is missing or failed to start; stays silent for good. */
  let unavailable = false;

  /** Runs the music exactly when a game wants it and it can be heard. */
  function syncMusic(): void {
    if (!engine) return;
    const { ctx, music } = engine;
    const wanted = musicLevel !== null && !isMuted && visible && ctx.state === "running";
    try {
      if (wanted && musicLevel !== null && !music.playing) music.start(musicLevel);
      else if (!wanted && music.playing) music.stop();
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
      musicLevel = level;
      if (engine?.music.playing) engine.music.stop();
      syncMusic();
    },
    setLevel(level: number): void {
      if (musicLevel === null) return;
      musicLevel = level;
      engine?.music.setLevel(level);
    },
    stopMusic(): void {
      musicLevel = null;
      syncMusic();
    },
    setVisible(isVisible: boolean): void {
      visible = isVisible;
      if (visible && engine && engine.ctx.state !== "running") resume(engine.ctx);
      syncMusic();
    },
  };
}
