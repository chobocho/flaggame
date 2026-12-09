import { describe, expect, it } from 'vitest';
import { levelForRound } from '../src/engine/level';
import { duskTargetForLevel } from '../src/render/Renderer';
import { DUSK_FULL_LEVEL, ROUNDS_PER_LEVEL } from '../src/constants';

describe('levelForRound', () => {
  it('starts at level 1', () => {
    expect(levelForRound(0)).toBe(1);
    expect(levelForRound(ROUNDS_PER_LEVEL - 1)).toBe(1);
  });

  it('advances one level every ROUNDS_PER_LEVEL rounds', () => {
    expect(levelForRound(ROUNDS_PER_LEVEL)).toBe(2);
    expect(levelForRound(ROUNDS_PER_LEVEL * 3 + 1)).toBe(4);
  });

  it('clamps negative rounds to level 1', () => {
    expect(levelForRound(-5)).toBe(1);
  });
});

describe('duskTargetForLevel', () => {
  it('is full day at level 1 and full dusk from DUSK_FULL_LEVEL on', () => {
    expect(duskTargetForLevel(1)).toBe(0);
    expect(duskTargetForLevel(DUSK_FULL_LEVEL)).toBe(1);
    expect(duskTargetForLevel(DUSK_FULL_LEVEL + 10)).toBe(1);
  });

  it('rises monotonically in between', () => {
    for (let lv = 1; lv < DUSK_FULL_LEVEL; lv++) {
      expect(duskTargetForLevel(lv + 1)).toBeGreaterThan(duskTargetForLevel(lv));
    }
  });
});
