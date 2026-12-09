import {
  fitCanvas,
  applyViewport,
  observeResize,
  type ViewportTransform,
} from '../util/canvas';
import { Renderer, type RenderExtras } from '../render/Renderer';
import { EffectsManager } from '../render/effects';
import type { UiTarget } from '../render/uiLayout';
import { StateManager } from './StateManager';
import { CommandGenerator } from '../command/CommandGenerator';
import { VoiceManager } from '../audio/VoiceManager';
import { SoundManager } from '../audio/SoundManager';
import { InputManager } from '../input/InputManager';
import { PointerManager } from '../input/PointerManager';
import { mulberry32 } from '../util/rng';
import { difficultyForRound } from './difficulty';
import { HighScores } from '../highscores/HighScores';
import { loadSettings, saveSettings, type Settings } from '../settings/Settings';
import { FAIL_VIBRATE_MS, HIGHSCORE_TOP_N, KEYS_START } from '../constants';
import type { GameEvent } from '../types';

/** Longest simulated step; a background-tab hiccup must not skip a round. */
const MAX_FRAME_S = 0.1;

/**
 * Wires everything together: owns the frame loop and translates between the
 * rule engine (StateManager), the inputs, and the presentation layers
 * (Renderer, EffectsManager, SoundManager, VoiceManager, HighScores).
 */
export class GameEngine {
  private readonly ctx: CanvasRenderingContext2D;
  private readonly renderer: Renderer;
  private readonly stateManager: StateManager;
  private readonly input: InputManager;
  private readonly pointer: PointerManager;
  private readonly effects = new EffectsManager();
  private readonly highScores = new HighScores();
  private readonly voice = new VoiceManager();
  private readonly sound: SoundManager;
  private readonly settings: Settings;
  private readonly extras: RenderExtras;
  private viewport: ViewportTransform;
  private lastTime = 0;
  private elapsed = 0;
  private running = false;
  private rafId = 0;
  private readonly disposeResize: () => void;
  private readonly onVisibility: () => void;

  constructor(canvas: HTMLCanvasElement) {
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('2D canvas context unavailable');
    this.ctx = ctx;
    this.renderer = new Renderer(ctx, this.effects);
    this.viewport = fitCanvas(canvas);
    this.disposeResize = observeResize(canvas, () => {
      this.viewport = fitCanvas(canvas);
    });

    this.settings = loadSettings();
    this.sound = new SoundManager(this.settings.muted);
    this.voice.setMuted(this.settings.muted);
    this.extras = { topScores: [], muted: this.settings.muted, newRecord: false, lastScoreDate: null };
    void this.refreshTopScores();

    const seed = (Date.now() ^ Math.floor(Math.random() * 0xffffffff)) >>> 0;
    this.stateManager = new StateManager({
      generator: new CommandGenerator(mulberry32(seed)),
      voice: this.voice,
      difficulty: difficultyForRound,
      onEvent: event => this.handleGameEvent(event),
    });

    this.input = new InputManager({
      onAnyKey: code => this.handleKey(code),
      onFlagKey: (side, pos) => this.stateManager.setFlag(side, pos),
      onHelpToggle: () => this.toggleHelp(),
      onPauseToggle: () => this.togglePause(),
      onMuteToggle: () => this.toggleMute(),
    });
    this.pointer = new PointerManager(canvas, () => this.viewport, target => this.handleTap(target));

    // Leaving the tab mid-round would silently burn lives — pause instead,
    // and stop the audio clock while hidden.
    this.onVisibility = () => {
      if (document.hidden) {
        this.stateManager.setPaused(true);
        this.syncBgm();
        this.sound.suspend();
      } else {
        this.sound.resume();
      }
    };
    document.addEventListener('visibilitychange', this.onVisibility);
  }

  // ── persistence ──────────────────────────────────────────────────────────

  private async refreshTopScores(): Promise<void> {
    try {
      this.extras.topScores = await this.highScores.getTop(HIGHSCORE_TOP_N);
    } catch {
      // Keep whatever list we already have; a failed read shouldn't blank the panel.
    }
  }

  private async recordScore(score: number): Promise<void> {
    if (score <= 0) return;
    const date = Date.now();
    this.extras.lastScoreDate = date;
    try {
      await this.highScores.add({ score, date });
    } catch {
      // Swallow — the rendered list will simply not include this score.
    }
    await this.refreshTopScores();
  }

  // ── game events → sound / effects / haptics ──────────────────────────────

  private handleGameEvent(event: GameEvent): void {
    switch (event.type) {
      case 'ready':
        this.extras.newRecord = false;
        this.extras.lastScoreDate = null;
        this.sound.play('tick');
        this.sound.startBgm();
        this.syncBgm();
        break;
      case 'go':
        this.sound.play('go');
        break;
      case 'flag':
        this.sound.play('flag');
        break;
      case 'success':
        this.sound.play('success');
        this.effects.successBurst();
        this.effects.scorePopup(event.gain);
        break;
      case 'fail':
        this.sound.play('fail');
        this.effects.failShake();
        // Optional chaining: vibrate is missing on iOS Safari and desktop.
        navigator.vibrate?.(FAIL_VIBRATE_MS);
        break;
      case 'levelUp':
        this.sound.play('levelup');
        break;
      case 'gameOver': {
        const best = this.extras.topScores[0]?.score ?? 0;
        this.extras.newRecord = event.score > best;
        this.sound.play(this.extras.newRecord ? 'record' : 'gameover');
        this.syncBgm();
        void this.recordScore(event.score);
        break;
      }
    }
  }

  /** BGM plays at full level only while a round is actually running. */
  private syncBgm(): void {
    const s = this.stateManager.state;
    this.sound.setBgmDucked(s.paused || s.phase === 'GAME_OVER');
  }

  // ── input ────────────────────────────────────────────────────────────────

  private toggleHelp(): void {
    this.sound.unlock();
    this.sound.play('click');
    this.stateManager.toggleHelp();
  }

  private togglePause(): void {
    this.sound.unlock();
    if (!this.stateManager.isPlaying()) return;
    this.sound.play('click');
    this.stateManager.togglePause();
    this.syncBgm();
  }

  private toggleMute(): void {
    this.sound.unlock();
    const muted = !this.settings.muted;
    this.settings.muted = muted;
    this.extras.muted = muted;
    this.sound.setMuted(muted);
    this.voice.setMuted(muted);
    saveSettings(this.settings);
    this.sound.play('click'); // audible only when un-muting
  }

  /** Start / restart / dismiss — shared by the start keys and background taps. */
  private advance(): void {
    const sm = this.stateManager;
    if (sm.state.helpOpen) {
      sm.closeHelp();
    } else if (sm.state.paused) {
      this.togglePause();
    } else if (sm.state.phase === 'IDLE') {
      sm.startRound();
    } else if (sm.state.phase === 'GAME_OVER') {
      sm.restart();
    }
  }

  private handleKey(code: string): void {
    this.sound.unlock();
    if (this.stateManager.state.helpOpen) this.stateManager.closeHelp();
    else if (KEYS_START.includes(code)) this.advance();
  }

  private handleTap(target: UiTarget): void {
    this.sound.unlock();
    const sm = this.stateManager;
    switch (target.kind) {
      case 'help':
        this.toggleHelp();
        return;
      case 'sound':
        this.toggleMute();
        return;
      case 'pause':
        // The pause button is only drawn mid-game; elsewhere the spot is background.
        if (sm.isPlaying()) this.togglePause();
        else this.advance();
        return;
      case 'flag':
        // Flag buttons only exist during an un-paused round with help closed.
        if (sm.isPlaying() && !sm.state.paused && !sm.state.helpOpen) sm.setFlag(target.side, target.pos);
        else this.advance();
        return;
      case 'background':
        this.advance();
        return;
    }
  }

  // ── frame loop ───────────────────────────────────────────────────────────

  start(): void {
    if (this.running) return;
    this.running = true;
    this.lastTime = performance.now();
    const loop = (now: number) => {
      if (!this.running) return;
      const dt = Math.min(MAX_FRAME_S, (now - this.lastTime) / 1000);
      this.lastTime = now;
      this.stateManager.tick(dt);
      if (!this.stateManager.state.paused) {
        this.effects.tick(dt);
        this.elapsed += dt;
        this.renderer.update(this.stateManager.state, this.elapsed, dt);
      }
      applyViewport(this.ctx, this.viewport);
      this.renderer.draw(this.stateManager.state, this.viewport, this.elapsed, this.extras);
      this.rafId = requestAnimationFrame(loop);
    };
    this.rafId = requestAnimationFrame(loop);
  }

  stop(): void {
    this.running = false;
    cancelAnimationFrame(this.rafId);
    document.removeEventListener('visibilitychange', this.onVisibility);
    this.disposeResize();
    this.input.dispose();
    this.pointer.dispose();
    this.stateManager.stop();
    this.sound.dispose();
  }
}
