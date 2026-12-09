import { describe, expect, it } from 'vitest';
import { computeLayout, hitTarget, type Layout, type Rect } from '../src/render/uiLayout';
import {
  BASE_HEIGHT,
  BASE_WIDTH,
  CHARACTER_REACH_UP,
  FEET_DY,
  HEART_SIZE,
  HUD_ROW_H,
  TIMER_ICON_SIZE,
} from '../src/constants';

/** Virtual viewport for a CSS-pixel screen, mirroring util/canvas.fitCanvas. */
function virtualSize(cssW: number, cssH: number): { vw: number; vh: number } {
  const scale = Math.min(cssW / BASE_WIDTH, cssH / BASE_HEIGHT);
  return { vw: cssW / scale, vh: cssH / scale };
}

// Screens the game must work on (CSS px). The two Galaxy Z Fold 7 displays
// are the project requirement; the rest guard the extremes.
const SCREENS: ReadonlyArray<readonly [string, number, number]> = [
  ['Fold 7 cover (folded)', 360, 840],
  ['Fold 7 main (unfolded)', 688, 765],
  ['Fold 7 main, landscape', 765, 688],
  ['minimum aspect', BASE_WIDTH, BASE_HEIGHT],
  ['desktop 16:9', 1280, 720],
];

function overlaps(a: Rect, b: Rect): boolean {
  return a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
}

function inside(r: Rect, vw: number, vh: number): boolean {
  return r.x >= 0 && r.y >= 0 && r.x + r.w <= vw + 1e-6 && r.y + r.h <= vh + 1e-6;
}

function hudRects(l: Layout): Array<[string, Rect]> {
  return [
    ['sound', l.sound],
    ['pause', l.pause],
    ['help', l.help],
    ['hearts', { x: l.heartsX, y: l.heartsY, w: HEART_SIZE, h: HEART_SIZE }],
    ['subtitle', l.subtitle],
    ['timer', { x: l.timer.x - TIMER_ICON_SIZE, y: l.timer.y, w: l.timer.w + TIMER_ICON_SIZE, h: l.timer.h }],
    ...l.flags.map((b): [string, Rect] => [`flag ${b.side} ${b.pos}`, b.rect]),
  ];
}

describe.each(SCREENS)('layout on %s (%d×%d)', (_name, cssW, cssH) => {
  const { vw, vh } = virtualSize(cssW, cssH);
  const l = computeLayout(vw, vh);
  const rects = hudRects(l);

  it('keeps every control inside the viewport', () => {
    for (const [name, r] of rects) expect(inside(r, vw, vh), name).toBe(true);
  });

  it('has no overlapping controls', () => {
    for (let i = 0; i < rects.length; i++) {
      for (let j = i + 1; j < rects.length; j++) {
        expect(overlaps(rects[i]![1], rects[j]![1]), `${rects[i]![0]} × ${rects[j]![0]}`).toBe(false);
      }
    }
  });

  it('lets a fully raised flag clear the timer bar', () => {
    expect(l.characterY - CHARACTER_REACH_UP).toBeGreaterThan(l.timer.y + l.timer.h);
  });

  it('keeps the feet above the bottom banner line', () => {
    expect(l.characterY + FEET_DY).toBeLessThan(l.outcomeY);
  });

  it('leaves room for the score pill left of the icon buttons', () => {
    expect(l.sound.x - l.scoreX).toBeGreaterThan(HUD_ROW_H * 4);
  });

  it('routes taps to the control under the finger', () => {
    const center = (r: Rect) => [r.x + r.w / 2, r.y + r.h / 2] as const;
    expect(hitTarget(l, ...center(l.help)).kind).toBe('help');
    expect(hitTarget(l, ...center(l.pause)).kind).toBe('pause');
    expect(hitTarget(l, ...center(l.sound)).kind).toBe('sound');
    for (const b of l.flags) {
      expect(hitTarget(l, ...center(b.rect))).toEqual({ kind: 'flag', side: b.side, pos: b.pos });
    }
    expect(hitTarget(l, l.characterX, l.characterY).kind).toBe('background');
  });
});

describe('computeLayout', () => {
  it('memoizes the last viewport size', () => {
    expect(computeLayout(500, 800)).toBe(computeLayout(500, 800));
    expect(computeLayout(500, 801)).not.toBe(computeLayout(500, 800));
  });
});
