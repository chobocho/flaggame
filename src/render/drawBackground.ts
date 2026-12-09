import { BG_COLOR, BG_CROP_TOP_RATIO } from '../constants';
import type { Sprites } from './sprites';

/** Draw one field image scaled to COVER the viewport (no letterbox). */
function cover(ctx: CanvasRenderingContext2D, img: HTMLImageElement, vw: number, vh: number): void {
  const scale = Math.max(vw / img.naturalWidth, vh / img.naturalHeight);
  const dw = img.naturalWidth * scale;
  const dh = img.naturalHeight * scale;
  // Horizontal overflow (tall phones) is cropped evenly; vertical overflow
  // (wide screens) mostly from the bottom so the sky/horizon stay in view.
  ctx.drawImage(img, (vw - dw) / 2, (vh - dh) * BG_CROP_TOP_RATIO, dw, dh);
}

/**
 * Paint the gamemaker daisy field. `duskT` (0‥1) cross-fades the day field
 * into the dusk one as the player climbs levels.
 */
export function drawBackground(
  ctx: CanvasRenderingContext2D,
  sprites: Sprites,
  vw: number,
  vh: number,
  duskT: number,
): void {
  const day = sprites.background(false);
  const dusk = sprites.background(true);
  if (!day) {
    ctx.fillStyle = BG_COLOR;
    ctx.fillRect(0, 0, vw, vh);
  } else if (duskT < 1 || !dusk) {
    cover(ctx, day, vw, vh);
  }
  if (dusk && duskT > 0) {
    ctx.globalAlpha = Math.min(1, duskT);
    cover(ctx, dusk, vw, vh);
    ctx.globalAlpha = 1;
  }
}
