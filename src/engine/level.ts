import { ROUNDS_PER_LEVEL } from '../constants';

/** 1-based level for a 0-based round index: rounds 0‥4 → Lv.1, 5‥9 → Lv.2 … */
export function levelForRound(roundIndex: number): number {
  return Math.floor(Math.max(0, roundIndex) / ROUNDS_PER_LEVEL) + 1;
}
