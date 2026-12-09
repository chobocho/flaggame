import type { FlagPos, FlagsState } from '../types';
import {
  ARM_ELEV_DOWN_DEG,
  ARM_ELEV_MIDDLE_DEG,
  ARM_ELEV_UP_DEG,
  ARM_SPRING_DAMPING,
  ARM_SPRING_MAX_STEP_S,
  ARM_SPRING_STIFFNESS,
  DEMO_STEP_S,
} from '../constants';

/** Damped spring state: position (deg of arm elevation) and velocity (deg/s). */
export interface Spring {
  pos: number;
  vel: number;
}

/** Arm elevation (degrees above horizontal) for a logical flag position. */
export function elevationFor(pos: FlagPos): number {
  return pos === 'UP' ? ARM_ELEV_UP_DEG : pos === 'DOWN' ? ARM_ELEV_DOWN_DEG : ARM_ELEV_MIDDLE_DEG;
}

/**
 * Advance a damped spring toward `target` by `dt` seconds (mutates `s`).
 *
 * Semi-implicit Euler is only stable while k·h² stays small, so a long frame
 * is split into sub-steps of at most ARM_SPRING_MAX_STEP_S. With the default
 * constants the damping ratio ζ = c / (2√k) ≈ 0.66 — a small overshoot that
 * makes the flag snap up and settle rather than glide.
 */
export function stepSpring(s: Spring, target: number, dt: number): void {
  const steps = Math.max(1, Math.ceil(dt / ARM_SPRING_MAX_STEP_S));
  const h = dt / steps;
  for (let i = 0; i < steps; i++) {
    const accel = ARM_SPRING_STIFFNESS * (target - s.pos) - ARM_SPRING_DAMPING * s.vel;
    s.vel += accel * h;
    s.pos += s.vel * h;
  }
}

/** Title-screen attract loop: the character cycles through these poses. */
const DEMO_POSES: ReadonlyArray<FlagsState> = [
  { blue: 'UP', white: 'MIDDLE' },
  { blue: 'UP', white: 'UP' },
  { blue: 'DOWN', white: 'UP' },
  { blue: 'DOWN', white: 'DOWN' },
  { blue: 'MIDDLE', white: 'DOWN' },
  { blue: 'MIDDLE', white: 'MIDDLE' },
];

export function demoFlagsAt(time: number): FlagsState {
  const i = Math.floor(Math.max(0, time) / DEMO_STEP_S) % DEMO_POSES.length;
  return DEMO_POSES[i]!;
}

/** Smooths the two arms toward whatever the game state says they should be. */
export class ArmAnimator {
  readonly blue: Spring = { pos: ARM_ELEV_MIDDLE_DEG, vel: 0 };
  readonly white: Spring = { pos: ARM_ELEV_MIDDLE_DEG, vel: 0 };

  update(flags: FlagsState, dt: number): void {
    stepSpring(this.blue, elevationFor(flags.blue), dt);
    stepSpring(this.white, elevationFor(flags.white), dt);
  }
}
