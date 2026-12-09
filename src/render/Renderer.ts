import { DUSK_FADE_S, DUSK_FULL_LEVEL } from '../constants';
import { drawBackground } from './drawBackground';
import { drawCharacter } from './drawCharacter';
import { drawHUD } from './drawHUD';
import { ArmAnimator, demoFlagsAt } from './flagMotion';
import { Sprites } from './sprites';
import { computeLayout } from './uiLayout';
import type { GameState } from '../engine/StateManager';
import type { EffectsManager } from './effects';
import type { ViewportTransform } from '../util/canvas';
import type { ScoreEntry } from '../highscores/HighScores';

/** Presentation-only data the engine owns (not part of the game rules). */
export interface RenderExtras {
  topScores: ReadonlyArray<ScoreEntry>;
  muted: boolean;
  /** The score of the game that just ended beat the previous best. */
  newRecord: boolean;
  /** `date` of the entry recorded for the game that just ended (row highlight). */
  lastScoreDate: number | null;
}

/** How dusky the field should be for a level: Lv.1 = day … DUSK_FULL_LEVEL = dusk. */
export function duskTargetForLevel(level: number): number {
  return Math.max(0, Math.min(1, (level - 1) / (DUSK_FULL_LEVEL - 1)));
}

export class Renderer {
  private readonly sprites = new Sprites();
  private readonly arms = new ArmAnimator();
  private duskT = 0;

  constructor(
    private readonly ctx: CanvasRenderingContext2D,
    private readonly effects: EffectsManager,
  ) {}

  /** Advance presentation animations (arm springs, day→dusk fade). */
  update(state: GameState, time: number, dt: number): void {
    // On the title screen the character demonstrates the moves by itself.
    this.arms.update(state.phase === 'IDLE' ? demoFlagsAt(time) : state.flags, dt);

    const target = state.phase === 'IDLE' ? 0 : duskTargetForLevel(state.level);
    const step = dt / DUSK_FADE_S;
    this.duskT += Math.max(-step, Math.min(step, target - this.duskT));
  }

  draw(state: GameState, vp: ViewportTransform, time: number, extras: RenderExtras): void {
    const ctx = this.ctx;
    const layout = computeLayout(vp.virtualWidth, vp.virtualHeight);

    drawBackground(ctx, this.sprites, layout.vw, layout.vh, this.duskT);

    const shake = this.effects.shakeOffset();
    ctx.save();
    ctx.translate(shake.x, shake.y);
    drawCharacter(ctx, state, this.arms, layout.characterX, layout.characterY, time);
    this.effects.drawParticles(ctx, layout.characterX, layout.characterY);
    ctx.restore();

    this.effects.drawFlash(ctx, layout.vw, layout.vh);
    drawHUD(ctx, this.sprites, state, layout, time, extras);
  }
}
