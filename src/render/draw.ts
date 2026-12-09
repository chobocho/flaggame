import {
  HUD_FONT,
  PANEL_BG,
  PANEL_BORDER,
  PANEL_BORDER_W,
  PANEL_RADIUS,
  PROMPT_BLINK_MIN_ALPHA,
  PROMPT_BLINK_PERIOD_S,
  TEXT_OUTLINE_COLOR,
  TEXT_OUTLINE_RATIO,
} from '../constants';

// Font shorthand strings are rebuilt for every text draw of every frame;
// memoize them so the render loop allocates no strings in steady state.
const fontCache = new Map<number, string>();

/** CSS font shorthand for the HUD family. */
export function font(size: number, bold = true): string {
  const key = bold ? size : -size;
  let f = fontCache.get(key);
  if (!f) {
    f = `${bold ? 'bold ' : ''}${size}px ${HUD_FONT}`;
    fontCache.set(key, f);
  }
  return f;
}

/** Trace a rounded rectangle path (does not fill or stroke). */
export function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

/** The shared translucent dark panel (pills, subtitle box, icon buttons). */
export function panel(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  border: string = PANEL_BORDER,
  radius: number = PANEL_RADIUS,
): void {
  roundRect(ctx, x, y, w, h, radius);
  ctx.fillStyle = PANEL_BG;
  ctx.fill();
  ctx.strokeStyle = border;
  ctx.lineWidth = PANEL_BORDER_W;
  ctx.stroke();
}

/** Text with a dark outline so it stays legible over the bright field.
 *  Uses the context's current textAlign / textBaseline. */
export function outlinedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  size: number,
  fill: string,
  maxWidth?: number,
): void {
  ctx.font = font(size);
  ctx.lineJoin = 'round';
  ctx.lineWidth = size * TEXT_OUTLINE_RATIO;
  ctx.strokeStyle = TEXT_OUTLINE_COLOR;
  ctx.strokeText(text, x, y, maxWidth);
  ctx.fillStyle = fill;
  ctx.fillText(text, x, y, maxWidth);
}

/** Alpha for "press to start" style prompts: a slow sine blink. */
export function blinkAlpha(time: number): number {
  const wave = 0.5 + 0.5 * Math.sin((time / PROMPT_BLINK_PERIOD_S) * Math.PI * 2);
  return PROMPT_BLINK_MIN_ALPHA + (1 - PROMPT_BLINK_MIN_ALPHA) * wave;
}
