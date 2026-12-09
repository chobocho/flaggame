import type { ViewportTransform } from '../util/canvas';
import { computeLayout, hitTarget, type UiTarget } from '../render/uiLayout';

/** Maps pointer/touch presses to UI targets in virtual viewport coordinates.
 *  Each finger fires its own pointerdown, so both flags can be pressed at
 *  once on a touch screen. */
export class PointerManager {
  private readonly onPointerDown: (e: PointerEvent) => void;

  constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly getViewport: () => ViewportTransform,
    private readonly onTap: (target: UiTarget) => void,
  ) {
    this.onPointerDown = (e: PointerEvent) => this.handlePointer(e);
    canvas.addEventListener('pointerdown', this.onPointerDown);
  }

  dispose(): void {
    this.canvas.removeEventListener('pointerdown', this.onPointerDown);
  }

  private handlePointer(e: PointerEvent): void {
    e.preventDefault();
    const rect = this.canvas.getBoundingClientRect();
    const vp = this.getViewport();
    // CSS px → backing-store px (× dpr) → virtual units (÷ scale).
    const dprX = this.canvas.width / Math.max(1, rect.width);
    const dprY = this.canvas.height / Math.max(1, rect.height);
    const vx = ((e.clientX - rect.left) * dprX) / vp.scale;
    const vy = ((e.clientY - rect.top) * dprY) / vp.scale;
    this.onTap(hitTarget(computeLayout(vp.virtualWidth, vp.virtualHeight), vx, vy));
  }
}
