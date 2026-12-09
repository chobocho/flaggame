// Image assets generated from the gamemaker packs (scripts/make_assets.py).
// The build inlines them as base64 so the release stays a single index.html.
import atlas from '../assets/atlas.json';
import bgDayUrl from '../assets/bg_day.png';
import bgDuskUrl from '../assets/bg_dusk.png';
import uiIconsUrl from '../assets/ui_icons.png';

/** Icons this game draws. Must be a subset of `atlas.json`'s `icons`
 *  (written by make_assets.py); test/sprites.test.ts enforces that. */
export const ICON_NAMES = [
  'pause', 'play', 'help', 'sound_on', 'sound_off', 'heart', 'star', 'restart', 'hourglass',
] as const;
export type IconName = (typeof ICON_NAMES)[number];

function loadImage(src: string): HTMLImageElement {
  const img = new Image();
  img.decoding = 'async';
  img.src = src;
  return img;
}

function isReady(img: HTMLImageElement): boolean {
  return img.complete && img.naturalWidth > 0;
}

/** Owns the decoded images; every draw call degrades to a no-op (returning
 *  false) until its image is ready so the first frames never throw. */
export class Sprites {
  private readonly bgDay = loadImage(bgDayUrl);
  private readonly bgDusk = loadImage(bgDuskUrl);
  private readonly icons = loadImage(uiIconsUrl);
  private readonly cell: number = atlas.cell;
  /** Icon name → source x in the one-row sheet. */
  private readonly iconX = new Map<string, number>(
    atlas.icons.map((name, i) => [name, i * atlas.cell]),
  );

  /** Background image for the day (false) or dusk (true) field, if decoded. */
  background(dusk: boolean): HTMLImageElement | null {
    const img = dusk ? this.bgDusk : this.bgDay;
    return isReady(img) ? img : null;
  }

  /** Draw an icon into the size×size box whose top-left is (x, y). */
  drawIcon(ctx: CanvasRenderingContext2D, name: IconName, x: number, y: number, size: number): boolean {
    const sx = this.iconX.get(name);
    if (sx === undefined || !isReady(this.icons)) return false;
    ctx.drawImage(this.icons, sx, 0, this.cell, this.cell, x, y, size, size);
    return true;
  }
}
