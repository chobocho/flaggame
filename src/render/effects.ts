import {
  PARTICLE_COUNT,
  PARTICLE_SPEED_MIN,
  PARTICLE_SPEED_MAX,
  PARTICLE_GRAVITY,
  PARTICLE_LIFE_MS,
  PARTICLE_SIZE,
  PARTICLE_SPIN_MAX,
  PARTICLE_COLORS,
  PARTICLE_ORIGIN_DY,
  POPUP_LIFE_MS,
  POPUP_RISE,
  POPUP_FONT_SIZE,
  POPUP_COLOR,
  POPUP_ORIGIN_DY,
  SHAKE_DURATION_MS,
  SHAKE_INTENSITY,
  FAIL_FLASH_MS,
  FAIL_FLASH_COLOR,
  FAIL_FLASH_ALPHA,
} from '../constants';
import { outlinedText } from './draw';

/** One confetti square. Positions are offsets from the character anchor so
 *  a burst stays attached to the character across a resize / fold. */
interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  rot: number;
  spin: number;
  ageMs: number;
  color: string;
}

interface Popup {
  text: string;
  ageMs: number;
}

const TAU = Math.PI * 2;

export class EffectsManager {
  private particles: Particle[] = [];
  private popups: Popup[] = [];
  private shakeMs = 0;
  private flashMs = 0;
  /** Reused so shakeOffset() allocates nothing per frame. */
  private readonly shake = { x: 0, y: 0 };

  successBurst(): void {
    for (let i = 0; i < PARTICLE_COUNT; i++) {
      const angle = (TAU * i) / PARTICLE_COUNT + (Math.random() - 0.5) * 0.3;
      const speed = PARTICLE_SPEED_MIN + Math.random() * (PARTICLE_SPEED_MAX - PARTICLE_SPEED_MIN);
      this.particles.push({
        x: 0,
        y: PARTICLE_ORIGIN_DY,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - PARTICLE_SPEED_MIN * 0.5,
        rot: Math.random() * TAU,
        spin: (Math.random() * 2 - 1) * PARTICLE_SPIN_MAX,
        ageMs: 0,
        color: PARTICLE_COLORS[i % PARTICLE_COLORS.length]!,
      });
    }
  }

  /** Floating "+120" above the character. */
  scorePopup(gain: number): void {
    this.popups.push({ text: `+${gain}`, ageMs: 0 });
  }

  failShake(): void {
    this.shakeMs = SHAKE_DURATION_MS;
    this.flashMs = FAIL_FLASH_MS;
  }

  tick(dt: number): void {
    const ms = dt * 1000;
    if (this.shakeMs > 0) this.shakeMs = Math.max(0, this.shakeMs - ms);
    if (this.flashMs > 0) this.flashMs = Math.max(0, this.flashMs - ms);

    // Compact both lists in place (order-preserving) instead of allocating a
    // fresh array every frame.
    let alive = 0;
    for (const p of this.particles) {
      p.ageMs += ms;
      if (p.ageMs >= PARTICLE_LIFE_MS) continue;
      p.vy += PARTICLE_GRAVITY * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rot += p.spin * dt;
      this.particles[alive++] = p;
    }
    this.particles.length = alive;

    alive = 0;
    for (const p of this.popups) {
      p.ageMs += ms;
      if (p.ageMs < POPUP_LIFE_MS) this.popups[alive++] = p;
    }
    this.popups.length = alive;
  }

  shakeOffset(): { x: number; y: number } {
    const mag = this.shakeMs > 0 ? (SHAKE_INTENSITY * this.shakeMs) / SHAKE_DURATION_MS : 0;
    this.shake.x = (Math.random() * 2 - 1) * mag;
    this.shake.y = (Math.random() * 2 - 1) * mag;
    return this.shake;
  }

  /** Confetti + score popups, relative to the character anchor. */
  drawParticles(ctx: CanvasRenderingContext2D, originX: number, originY: number): void {
    const half = PARTICLE_SIZE / 2;
    for (const p of this.particles) {
      ctx.globalAlpha = Math.max(0, 1 - p.ageMs / PARTICLE_LIFE_MS);
      ctx.fillStyle = p.color;
      // Rotated square via setTransform-free math would need 4 lineTo calls;
      // translate/rotate on a handful of particles is cheaper to read.
      ctx.save();
      ctx.translate(originX + p.x, originY + p.y);
      ctx.rotate(p.rot);
      ctx.fillRect(-half, -half, PARTICLE_SIZE, PARTICLE_SIZE);
      ctx.restore();
    }
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const p of this.popups) {
      const t = p.ageMs / POPUP_LIFE_MS;
      // Ease-out rise; fade only over the second half so it reads first.
      const rise = POPUP_RISE * (1 - (1 - t) * (1 - t));
      ctx.globalAlpha = Math.min(1, 2 * (1 - t));
      outlinedText(ctx, p.text, originX, originY + POPUP_ORIGIN_DY - rise, POPUP_FONT_SIZE, POPUP_COLOR);
    }
    ctx.globalAlpha = 1;
  }

  /** Full-screen red flash on a failed round (drawn outside the shake). */
  drawFlash(ctx: CanvasRenderingContext2D, vw: number, vh: number): void {
    if (this.flashMs <= 0) return;
    const alpha = (FAIL_FLASH_ALPHA * this.flashMs) / FAIL_FLASH_MS;
    ctx.fillStyle = `rgba(${FAIL_FLASH_COLOR}, ${alpha.toFixed(3)})`;
    ctx.fillRect(0, 0, vw, vh);
  }
}
