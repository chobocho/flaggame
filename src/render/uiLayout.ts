import {
  HUD_EDGE_PAD,
  HUD_ROW2_TOP,
  ICON_BTN_SIZE,
  ICON_BTN_GAP,
  FLAG_BTN_SIZE,
  FLAG_BTN_GAP,
  FLAG_BTN_BOTTOM_OFFSET,
  FLAG_BTN_SIDE_OFFSET,
  FLAG_BTN_KEYS,
  SUBTITLE_PANEL_TOP,
  SUBTITLE_PANEL_H,
  SUBTITLE_PANEL_MAX_W,
  TIMER_BAR_TOP,
  TIMER_BAR_W,
  TIMER_BAR_H,
  TIMER_ICON_SIZE,
  CHARACTER_ORIGIN_Y_RATIO,
  CHARACTER_REACH_UP,
  CHARACTER_TOP_MARGIN,
  OUTCOME_BOTTOM_OFFSET,
} from '../constants';
import type { FlagSide, FlagPos } from '../types';

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface FlagButton {
  rect: Rect;
  side: FlagSide;
  pos: Exclude<FlagPos, 'MIDDLE'>;
  key: string;
}

/** Every anchor the renderer and the pointer hit-testing share, in
 *  virtual-viewport coordinates. */
export interface Layout {
  vw: number;
  vh: number;
  /** Top-left of the score pill (its width depends on the text). */
  scoreX: number;
  rowY: number;
  sound: Rect;
  pause: Rect;
  help: Rect;
  heartsX: number;
  heartsY: number;
  subtitle: Rect;
  /** The bar itself; the hourglass icon sits to its left. */
  timer: Rect;
  flags: ReadonlyArray<FlagButton>;
  characterX: number;
  characterY: number;
  /** Vertical center of the bottom banners (성공/실패, LEVEL UP). */
  outcomeY: number;
}

export type UiTarget =
  | { kind: 'sound' }
  | { kind: 'pause' }
  | { kind: 'help' }
  | { kind: 'flag'; side: FlagSide; pos: FlagPos }
  | { kind: 'background' };

function build(vw: number, vh: number): Layout {
  const right = vw - HUD_EDGE_PAD;
  const iconRect = (slotFromRight: number): Rect => ({
    x: right - ICON_BTN_SIZE - slotFromRight * (ICON_BTN_SIZE + ICON_BTN_GAP),
    y: HUD_EDGE_PAD,
    w: ICON_BTN_SIZE,
    h: ICON_BTN_SIZE,
  });

  const sideW = HUD_EDGE_PAD * 2;
  const subW = Math.min(SUBTITLE_PANEL_MAX_W, vw - sideW);
  // Leave room for the hourglass icon so icon + bar are centered as a unit.
  const timerW = Math.min(TIMER_BAR_W, vw - sideW - TIMER_ICON_SIZE);

  const colH = FLAG_BTN_SIZE * 2 + FLAG_BTN_GAP;
  const topY = vh - FLAG_BTN_BOTTOM_OFFSET - colH;
  const lowY = topY + FLAG_BTN_SIZE + FLAG_BTN_GAP;
  const blueX = FLAG_BTN_SIDE_OFFSET;
  const whiteX = vw - FLAG_BTN_SIDE_OFFSET - FLAG_BTN_SIZE;
  const btn = (x: number, y: number): Rect => ({ x, y, w: FLAG_BTN_SIZE, h: FLAG_BTN_SIZE });

  // The character hangs at a fixed ratio of the height on tall screens, but
  // on short ones (Fold 7 main ≈ 700 units) it is pushed down just enough
  // for a fully raised flag to clear the timer bar.
  const minY = TIMER_BAR_TOP + TIMER_BAR_H + CHARACTER_TOP_MARGIN + CHARACTER_REACH_UP;

  return {
    vw,
    vh,
    scoreX: HUD_EDGE_PAD,
    rowY: HUD_EDGE_PAD,
    help: iconRect(0),
    pause: iconRect(1),
    sound: iconRect(2),
    heartsX: HUD_EDGE_PAD,
    heartsY: HUD_ROW2_TOP,
    subtitle: { x: (vw - subW) / 2, y: SUBTITLE_PANEL_TOP, w: subW, h: SUBTITLE_PANEL_H },
    timer: { x: (vw - timerW + TIMER_ICON_SIZE) / 2, y: TIMER_BAR_TOP, w: timerW, h: TIMER_BAR_H },
    flags: [
      { rect: btn(blueX, topY),  side: 'blue',  pos: 'UP',   key: FLAG_BTN_KEYS.blue.UP },
      { rect: btn(blueX, lowY),  side: 'blue',  pos: 'DOWN', key: FLAG_BTN_KEYS.blue.DOWN },
      { rect: btn(whiteX, topY), side: 'white', pos: 'UP',   key: FLAG_BTN_KEYS.white.UP },
      { rect: btn(whiteX, lowY), side: 'white', pos: 'DOWN', key: FLAG_BTN_KEYS.white.DOWN },
    ],
    characterX: vw / 2,
    characterY: Math.max(vh * CHARACTER_ORIGIN_Y_RATIO, minY),
    outcomeY: vh - OUTCOME_BOTTOM_OFFSET,
  };
}

let cached: Layout | null = null;

/** Layout for a viewport size. Memoized on the last size because it is asked
 *  for every frame (and on every pointer event) but only changes on resize. */
export function computeLayout(vw: number, vh: number): Layout {
  if (!cached || cached.vw !== vw || cached.vh !== vh) cached = build(vw, vh);
  return cached;
}

export function hitTest(rect: Rect, x: number, y: number): boolean {
  return x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h;
}

/** Which control (if any) sits under a point. Visibility is the caller's
 *  concern — e.g. flag buttons are hidden on the title screen, where the
 *  engine treats the hit as a background tap. */
export function hitTarget(layout: Layout, x: number, y: number): UiTarget {
  if (hitTest(layout.help, x, y)) return { kind: 'help' };
  if (hitTest(layout.pause, x, y)) return { kind: 'pause' };
  if (hitTest(layout.sound, x, y)) return { kind: 'sound' };
  for (const b of layout.flags) {
    if (hitTest(b.rect, x, y)) return { kind: 'flag', side: b.side, pos: b.pos };
  }
  return { kind: 'background' };
}
