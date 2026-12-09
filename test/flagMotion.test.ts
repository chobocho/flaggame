import { describe, expect, it } from 'vitest';
import { demoFlagsAt, elevationFor, stepSpring, type Spring } from '../src/render/flagMotion';
import { ARM_ELEV_DOWN_DEG, ARM_ELEV_MIDDLE_DEG, ARM_ELEV_UP_DEG, DEMO_STEP_S } from '../src/constants';

describe('elevationFor', () => {
  it('orders the poses DOWN < MIDDLE < UP', () => {
    expect(elevationFor('DOWN')).toBe(ARM_ELEV_DOWN_DEG);
    expect(elevationFor('MIDDLE')).toBe(ARM_ELEV_MIDDLE_DEG);
    expect(elevationFor('UP')).toBe(ARM_ELEV_UP_DEG);
    expect(elevationFor('DOWN')).toBeLessThan(elevationFor('MIDDLE'));
    expect(elevationFor('MIDDLE')).toBeLessThan(elevationFor('UP'));
  });
});

describe('stepSpring', () => {
  it('settles on the target', () => {
    const s: Spring = { pos: ARM_ELEV_MIDDLE_DEG, vel: 0 };
    for (let i = 0; i < 120; i++) stepSpring(s, ARM_ELEV_UP_DEG, 1 / 60);
    expect(s.pos).toBeCloseTo(ARM_ELEV_UP_DEG, 2);
    expect(s.vel).toBeCloseTo(0, 1);
  });

  it('overshoots slightly (under-damped) but never wildly', () => {
    const s: Spring = { pos: 0, vel: 0 };
    let peak = 0;
    for (let i = 0; i < 120; i++) {
      stepSpring(s, 100, 1 / 60);
      peak = Math.max(peak, s.pos);
    }
    expect(peak).toBeGreaterThan(100);
    expect(peak).toBeLessThan(115);
  });

  it('stays stable on a very long frame (sub-stepping)', () => {
    const s: Spring = { pos: 0, vel: 0 };
    for (let i = 0; i < 30; i++) stepSpring(s, 100, 0.1);
    expect(Number.isFinite(s.pos)).toBe(true);
    expect(s.pos).toBeCloseTo(100, 1);
  });

  it('is frame-rate independent enough: 30 fps and 120 fps agree', () => {
    const a: Spring = { pos: 0, vel: 0 };
    const b: Spring = { pos: 0, vel: 0 };
    for (let i = 0; i < 15; i++) stepSpring(a, 100, 1 / 30);
    for (let i = 0; i < 60; i++) stepSpring(b, 100, 1 / 120);
    expect(a.pos).toBeCloseTo(b.pos, 0);
  });
});

describe('demoFlagsAt', () => {
  it('holds each pose for DEMO_STEP_S and loops', () => {
    const first = demoFlagsAt(0);
    expect(demoFlagsAt(DEMO_STEP_S * 0.99)).toBe(first);
    expect(demoFlagsAt(DEMO_STEP_S * 1.01)).not.toBe(first);
    let period = 1;
    while (demoFlagsAt(period * DEMO_STEP_S + 0.01) !== first) period++;
    expect(demoFlagsAt((period * 2) * DEMO_STEP_S + 0.01)).toBe(first);
  });
});
