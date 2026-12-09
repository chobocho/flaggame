import type {
  Command,
  DifficultyParams,
  FlagPos,
  FlagSide,
  FlagsState,
  GameEvent,
  Outcome,
} from '../types';
import type { CommandGenerator } from '../command/CommandGenerator';
import {
  GAMEOVER_INPUT_LOCK_MS,
  INITIAL_LIVES,
  JUDGE_HOLD_MS,
  LEVELUP_BANNER_MS,
  READY_MS,
  SCORE_PER_COMBO,
  SCORE_PER_ROUND,
} from '../constants';
import { levelForRound } from './level';

export type Phase = 'IDLE' | 'READY' | 'WAITING' | 'JUDGING' | 'GAME_OVER';

export interface GameState {
  phase: Phase;
  flags: FlagsState;
  command: Command | null;
  /** Remaining ms of the "준비…" lead-in (READY phase). */
  readyMs: number;
  /** Remaining ms in WAITING phase (decrements each tick). */
  timerMs: number;
  timerTotalMs: number;
  /** Remaining ms holding the JUDGING outcome banner. */
  outcomeMs: number;
  outcome: Outcome | null;
  score: number;
  lives: number;
  roundIndex: number;
  /** 1-based; derived from roundIndex but stored so a change can be announced. */
  level: number;
  combo: number;
  maxCombo: number;
  /** Remaining ms of the "LEVEL n" banner (0 = hidden). */
  levelUpMs: number;
  /** Ms elapsed since GAME_OVER began (drives the restart input lock). */
  gameOverMs: number;
  /** True while the player has paused; tick(), timers and TTS all freeze. */
  paused: boolean;
  /** True while the help overlay is shown; does not stop the game loop. */
  helpOpen: boolean;
}

/** The slice of VoiceManager the rules need — lets tests pass a stub. */
export interface Speaker {
  speak(text: string, rate?: number): unknown;
  cancel(): void;
  pause(): void;
  resume(): void;
}

export interface StateManagerDeps {
  generator: Pick<CommandGenerator, 'next'>;
  voice: Speaker;
  difficulty: (roundIndex: number) => DifficultyParams;
  /** Receives every gameplay event (sound / effects / persistence hooks). */
  onEvent?: (event: GameEvent) => void;
}

/** Resting position between rounds — arms held out horizontally, neither
 *  raised nor lowered. Commands only ever ask for UP or DOWN, so MIDDLE
 *  acts as the neutral baseline the player moves away from. */
const INITIAL_FLAGS: FlagsState = { blue: 'MIDDLE', white: 'MIDDLE' };

/**
 * Game rules as a tick-driven finite state machine:
 *
 *   IDLE ─start→ READY ─timer→ WAITING ─timer→ JUDGING ─timer→ WAITING …
 *                                                  └─ no lives → GAME_OVER ─restart→ READY
 *
 * Every transition happens synchronously inside `tick()` (or an input call),
 * so there is no async loop to abort and the whole thing is unit-testable
 * without timers or requestAnimationFrame.
 */
export class StateManager {
  readonly state: GameState;
  private readonly deps: StateManagerDeps;

  constructor(deps: StateManagerDeps) {
    this.deps = deps;
    this.state = this.freshState();
  }

  private freshState(): GameState {
    return {
      phase: 'IDLE',
      flags: { ...INITIAL_FLAGS },
      command: null,
      readyMs: 0,
      timerMs: 0,
      timerTotalMs: 0,
      outcomeMs: 0,
      outcome: null,
      score: 0,
      lives: INITIAL_LIVES,
      roundIndex: 0,
      level: levelForRound(0),
      combo: 0,
      maxCombo: 0,
      levelUpMs: 0,
      gameOverMs: 0,
      paused: false,
      helpOpen: false,
    };
  }

  /** Begin a game from the title screen (first user gesture). */
  startRound(): void {
    if (this.state.phase !== 'IDLE') return;
    this.enterReady();
  }

  /** Reset and restart after GAME_OVER (ignored during the input lock). */
  restart(): void {
    if (!this.canRestart()) return;
    this.deps.voice.cancel();
    Object.assign(this.state, this.freshState());
    this.enterReady();
  }

  canRestart(): boolean {
    return this.state.phase === 'GAME_OVER' && this.state.gameOverMs >= GAMEOVER_INPUT_LOCK_MS;
  }

  /** Player flag input — only accepted while the WAITING timer is running.
   *  The timer starts at the same instant TTS playback begins, so this also
   *  covers the speech phase. */
  setFlag(side: FlagSide, pos: FlagPos): void {
    const s = this.state;
    if (s.paused || s.phase !== 'WAITING') return;
    if (s.flags[side] === pos) return;
    s.flags = { ...s.flags, [side]: pos };
    this.emit({ type: 'flag', side, pos });
  }

  /** Toggle pause. Freezes every timer and TTS playback. */
  togglePause(): void {
    if (!this.isPlaying()) return;
    this.setPaused(!this.state.paused);
  }

  setPaused(paused: boolean): void {
    if (this.state.paused === paused) return;
    if (paused && !this.isPlaying()) return;
    this.state.paused = paused;
    if (paused) this.deps.voice.pause();
    else this.deps.voice.resume();
  }

  /** True while a game is in progress (pausable phases). */
  isPlaying(): boolean {
    const p = this.state.phase;
    return p === 'READY' || p === 'WAITING' || p === 'JUDGING';
  }

  toggleHelp(): void {
    this.state.helpOpen = !this.state.helpOpen;
  }

  closeHelp(): void {
    this.state.helpOpen = false;
  }

  stop(): void {
    this.deps.voice.cancel();
  }

  /** Per-frame tick: advances whichever timer the current phase owns and
   *  performs the transition when it expires. */
  tick(dt: number): void {
    const s = this.state;
    if (s.paused) return;
    const ms = dt * 1000;
    if (s.levelUpMs > 0) s.levelUpMs = Math.max(0, s.levelUpMs - ms);

    switch (s.phase) {
      case 'READY':
        s.readyMs -= ms;
        if (s.readyMs <= 0) {
          this.emit({ type: 'go' });
          this.beginRound();
        }
        break;
      case 'WAITING':
        s.timerMs = Math.max(0, s.timerMs - ms);
        if (s.timerMs <= 0) this.judge();
        break;
      case 'JUDGING':
        s.outcomeMs -= ms;
        if (s.outcomeMs <= 0) this.afterJudging();
        break;
      case 'GAME_OVER':
        s.gameOverMs += ms;
        break;
      case 'IDLE':
        break;
    }
  }

  private emit(event: GameEvent): void {
    this.deps.onEvent?.(event);
  }

  private enterReady(): void {
    this.state.phase = 'READY';
    this.state.readyMs = READY_MS;
    this.emit({ type: 'ready' });
  }

  private beginRound(): void {
    const s = this.state;
    const params = this.deps.difficulty(s.roundIndex);
    // Reset flags to the neutral position before each round so the player
    // always starts from the same baseline; the generator then plans its
    // command relative to this fresh state.
    s.flags = { ...INITIAL_FLAGS };
    s.command = this.deps.generator.next(s.flags, params);
    s.outcome = null;
    // The timer runs concurrently with TTS playback — the round window starts
    // the moment the command begins speaking, not after it finishes.
    s.phase = 'WAITING';
    s.timerMs = params.timeLimitMs;
    s.timerTotalMs = params.timeLimitMs;
    this.deps.voice.speak(s.command.text, params.ttsRate);
  }

  private judge(): void {
    const s = this.state;
    const target = s.command?.target ?? INITIAL_FLAGS;
    // Cut off any tail of the TTS so the outcome isn't undercut by lingering
    // speech from the round we just judged.
    this.deps.voice.cancel();
    s.phase = 'JUDGING';
    s.outcomeMs = JUDGE_HOLD_MS;
    if (s.flags.blue === target.blue && s.flags.white === target.white) {
      s.outcome = 'SUCCESS';
      s.combo += 1;
      if (s.combo > s.maxCombo) s.maxCombo = s.combo;
      const gain = SCORE_PER_ROUND + s.combo * SCORE_PER_COMBO;
      s.score += gain;
      this.emit({ type: 'success', gain, combo: s.combo });
    } else {
      s.outcome = 'FAIL';
      s.combo = 0;
      s.lives -= 1;
      this.emit({ type: 'fail', livesLeft: s.lives });
    }
  }

  private afterJudging(): void {
    const s = this.state;
    if (s.lives <= 0) {
      s.phase = 'GAME_OVER';
      s.gameOverMs = 0;
      this.emit({ type: 'gameOver', score: s.score });
      return;
    }
    s.roundIndex += 1;
    const level = levelForRound(s.roundIndex);
    if (level > s.level) {
      s.level = level;
      s.levelUpMs = LEVELUP_BANNER_MS;
      this.emit({ type: 'levelUp', level });
    }
    this.beginRound();
  }
}
