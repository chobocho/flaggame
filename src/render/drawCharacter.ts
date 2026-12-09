import type { FlagSide } from '../types';
import type { GameState } from '../engine/StateManager';
import {
  SKIN_COLOR,
  SKIN_SHADE,
  BODY_COLOR,
  BODY_SHADE,
  SKIRT_COLOR,
  SOCK_COLOR,
  SHOE_COLOR,
  POLE_COLOR,
  POLE_KNOB_COLOR,
  CHARACTER_OUTLINE,
  CHARACTER_OUTLINE_W,
  HEAD_DY,
  HEAD_RX,
  HEAD_RY,
  BODY_W,
  BODY_H,
  BODY_TOP_DY,
  BODY_TAPER,
  SKIRT_H,
  SKIRT_FLARE,
  LEG_W,
  LEG_H,
  LEG_DX,
  SHOE_W,
  SHOE_H,
  SHADOW_RX,
  SHADOW_RY,
  SHADOW_COLOR,
  FEET_DY,
  SHOULDER_DX,
  SHOULDER_DY,
  ARM_LENGTH,
  ARM_WIDTH,
  HAND_RADIUS,
  POLE_LENGTH,
  POLE_WIDTH,
  POLE_GRIP,
  POLE_KNOB_RADIUS,
  HAIR_COLOR,
  HAIR_HIGHLIGHT,
  HAIR_SHADE,
  HAIR_OUTLINE,
  EYE_IRIS_DARK,
  EYE_IRIS_GLOW,
  LASH_COLOR,
  MOUTH_INNER_COLOR,
  TEAR_COLOR,
  RIBBON_COLOR,
  RIBBON_SHADE,
  COLLAR_STRIPE_COLOR,
  SKIRT_PLEAT_COLOR,
  SKIRT_PLEATS,
  EYE_DX,
  EYE_DY,
  EYE_RX,
  EYE_RY,
  BROW_DY,
  BLUSH_DX,
  BLUSH_DY,
  MOUTH_DY,
  TAIL_LENGTH,
  TAIL_WIDTH,
  TAIL_SWAY_AMPL,
  TAIL_SWAY_SPEED,
  EYE_WHITE,
  EYE_IRIS,
  EYE_PUPIL,
  EYE_HIGHLIGHT,
  BROW_COLOR,
  BLUSH_COLOR,
  MOUTH_COLOR,
  COLLAR_COLOR,
  IDLE_BOB_AMPL,
  IDLE_BOB_PERIOD_S,
  BLINK_PERIOD_S,
  BLINK_DURATION_S,
  HAPPY_HOP_AMPL,
  JUDGE_HOLD_MS,
} from '../constants';
import { drawWavingFlag } from './drawFlag';
import type { ArmAnimator, Spring } from './flagMotion';

const DEG_TO_RAD = Math.PI / 180;
const TAU = Math.PI * 2;

type Mood = 'idle' | 'happy' | 'sad' | 'sleep';

function moodFor(state: GameState): Mood {
  if (state.phase === 'JUDGING' && state.outcome === 'SUCCESS') return 'happy';
  if (state.phase === 'JUDGING' && state.outcome === 'FAIL') return 'sad';
  if (state.phase === 'GAME_OVER') return 'sad';
  if (state.paused) return 'sleep';
  return 'idle';
}

/** Arm, pole, flag and fist for one side. `arm.pos` is the animated
 *  elevation in degrees above horizontal; blue is the character's right hand
 *  (screen left), so its x direction is mirrored. */
function drawArmAndFlag(
  ctx: CanvasRenderingContext2D,
  shoulderX: number,
  shoulderY: number,
  arm: Spring,
  side: FlagSide,
  time: number,
): void {
  const outward: -1 | 1 = side === 'blue' ? -1 : 1;
  const elev = arm.pos * DEG_TO_RAD;
  const handX = shoulderX + outward * Math.cos(elev) * ARM_LENGTH;
  const handY = shoulderY - Math.sin(elev) * ARM_LENGTH;

  // Arm: dark underlay stroke + skin stroke gives a cheap outline.
  ctx.lineCap = 'round';
  ctx.strokeStyle = CHARACTER_OUTLINE;
  ctx.lineWidth = ARM_WIDTH + CHARACTER_OUTLINE_W * 2;
  ctx.beginPath();
  ctx.moveTo(shoulderX, shoulderY);
  ctx.lineTo(handX, handY);
  ctx.stroke();
  ctx.strokeStyle = SKIN_COLOR;
  ctx.lineWidth = ARM_WIDTH;
  ctx.stroke();

  // Pole (always vertical — the wrist keeps the flag upright).
  const poleTopY = handY - POLE_LENGTH;
  ctx.strokeStyle = POLE_COLOR;
  ctx.lineWidth = POLE_WIDTH;
  ctx.lineCap = 'butt';
  ctx.beginPath();
  ctx.moveTo(handX, handY + POLE_GRIP);
  ctx.lineTo(handX, poleTopY);
  ctx.stroke();

  drawWavingFlag(ctx, handX, poleTopY, side, outward, time, arm.vel);

  ctx.fillStyle = POLE_KNOB_COLOR;
  ctx.beginPath();
  ctx.arc(handX, poleTopY, POLE_KNOB_RADIUS, 0, TAU);
  ctx.fill();

  // Fist over the pole.
  ctx.fillStyle = SKIN_COLOR;
  ctx.strokeStyle = CHARACTER_OUTLINE;
  ctx.lineWidth = CHARACTER_OUTLINE_W;
  ctx.beginPath();
  ctx.arc(handX, handY, HAND_RADIUS, 0, TAU);
  ctx.fill();
  ctx.stroke();
}

/** One twin tail behind the body, in head-local coordinates. `dir` is -1
 *  (screen left) or +1; `sway` shifts the tip so the hair drifts in the wind. */
function drawTail(ctx: CanvasRenderingContext2D, dir: number, sway: number): void {
  const rootX = dir * (HEAD_RX - 4);
  const outerX = dir * (HEAD_RX + TAIL_WIDTH);
  const tipX = dir * (HEAD_RX + TAIL_WIDTH * 0.55) + sway;
  ctx.beginPath();
  ctx.moveTo(rootX, -16);
  ctx.bezierCurveTo(outerX, -10, outerX + sway + dir * 4, TAIL_LENGTH * 0.5, tipX, TAIL_LENGTH);
  ctx.bezierCurveTo(
    dir * (HEAD_RX + 8) + sway * 0.5, TAIL_LENGTH * 0.62,
    dir * (HEAD_RX + 6), TAIL_LENGTH * 0.3,
    dir * (HEAD_RX - 8), 8,
  );
  ctx.closePath();
  ctx.fillStyle = HAIR_COLOR;
  ctx.fill();
  ctx.stroke();
  // Inner shade strand for depth
  ctx.beginPath();
  ctx.moveTo(dir * (HEAD_RX + 6), 4);
  ctx.quadraticCurveTo(dir * (HEAD_RX + TAIL_WIDTH * 0.7) + sway * 0.6, TAIL_LENGTH * 0.45, tipX, TAIL_LENGTH - 6);
  ctx.save();
  ctx.strokeStyle = HAIR_SHADE;
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.restore();
}

/** Ribbon bow tying a twin tail, centered on (x, y). */
function drawBow(ctx: CanvasRenderingContext2D, x: number, y: number, size: number): void {
  ctx.fillStyle = RIBBON_COLOR;
  ctx.strokeStyle = RIBBON_SHADE;
  ctx.lineWidth = 1.2;
  for (const dir of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + dir * size, y - size * 0.7);
    ctx.lineTo(x + dir * size, y + size * 0.7);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.arc(x, y, size * 0.28, 0, TAU);
  ctx.fill();
  ctx.stroke();
}

/** Back hair: twin tails + the cap behind the skull. Drawn before the body
 *  so the tails fall behind the shoulders. (cx, cy) is the head center. */
function drawBackHair(ctx: CanvasRenderingContext2D, cx: number, cy: number, time: number): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = HAIR_OUTLINE;
  ctx.lineWidth = CHARACTER_OUTLINE_W;
  ctx.lineJoin = 'round';
  // The two tails sway slightly out of phase so they don't move as one piece.
  drawTail(ctx, -1, Math.sin(time * TAIL_SWAY_SPEED) * TAIL_SWAY_AMPL);
  drawTail(ctx, 1, Math.sin(time * TAIL_SWAY_SPEED + 1.3) * TAIL_SWAY_AMPL);
  ctx.fillStyle = HAIR_COLOR;
  ctx.beginPath();
  ctx.ellipse(0, -5, HEAD_RX + 5, HEAD_RY + 7, 0, 0, TAU);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

// The iris gradient is defined in eye-local coordinates (the eye is drawn at
// the origin after a translate), so one gradient serves both eyes forever.
let irisGradient: CanvasGradient | null = null;

function irisFill(ctx: CanvasRenderingContext2D): CanvasGradient {
  if (!irisGradient) {
    irisGradient = ctx.createLinearGradient(0, -EYE_RY, 0, EYE_RY);
    irisGradient.addColorStop(0, EYE_IRIS_DARK);
    irisGradient.addColorStop(0.55, EYE_IRIS);
    irisGradient.addColorStop(1, EYE_HIGHLIGHT);
  }
  return irisGradient;
}

/** One eye at the origin. `dir` (-1 left / +1 right) puts the lash flick on
 *  the outer corner. */
function drawEye(ctx: CanvasRenderingContext2D, dir: number, mood: Mood, blinking: boolean): void {
  ctx.lineCap = 'round';
  ctx.strokeStyle = LASH_COLOR;

  if (mood === 'happy') {
    // "∩ ∩" smiling eyes
    ctx.lineWidth = 3.4;
    ctx.beginPath();
    ctx.moveTo(-EYE_RX + 1, 4);
    ctx.quadraticCurveTo(0, -EYE_RY + 2, EYE_RX - 1, 4);
    ctx.stroke();
    return;
  }
  if (mood === 'sleep' || blinking) {
    // Closed lid with a lash flick
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-EYE_RX + 1, 2);
    ctx.quadraticCurveTo(0, 9, EYE_RX - 1, 2);
    ctx.stroke();
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(dir * (EYE_RX - 1), 2);
    ctx.lineTo(dir * (EYE_RX + 4), 0);
    ctx.stroke();
    return;
  }

  // White
  ctx.fillStyle = EYE_WHITE;
  ctx.beginPath();
  ctx.ellipse(0, 0, EYE_RX, EYE_RY, 0, 0, TAU);
  ctx.fill();
  // Iris: dark at the top (shadow of the lid) fading to a bright bottom
  ctx.fillStyle = irisFill(ctx);
  ctx.beginPath();
  ctx.ellipse(0, 1, EYE_RX - 1.5, EYE_RY - 1.5, 0, 0, TAU);
  ctx.fill();
  // Pupil
  ctx.fillStyle = EYE_PUPIL;
  ctx.beginPath();
  ctx.ellipse(0, 1, EYE_RX * 0.36, EYE_RY * 0.42, 0, 0, TAU);
  ctx.fill();
  // Reflected glow along the lower iris
  ctx.fillStyle = EYE_IRIS_GLOW;
  ctx.beginPath();
  ctx.ellipse(0, EYE_RY * 0.58, EYE_RX * 0.5, EYE_RY * 0.2, 0, 0, TAU);
  ctx.fill();
  // Two highlights: a big one up-left, a small one down-right
  ctx.fillStyle = EYE_WHITE;
  ctx.beginPath();
  ctx.arc(-EYE_RX * 0.35, -EYE_RY * 0.38, EYE_RX * 0.33, 0, TAU);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(EYE_RX * 0.38, EYE_RY * 0.3, EYE_RX * 0.16, 0, TAU);
  ctx.fill();

  // Upper lash line hugging the top of the eye, with a small outer flick.
  // Kept thinner than the eye is wide: a heavy bar here reads as a frown.
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(-EYE_RX * 0.92, -EYE_RY * 0.55);
  ctx.quadraticCurveTo(0, -EYE_RY - 3.5, EYE_RX * 0.92, -EYE_RY * 0.55);
  ctx.stroke();
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(dir * EYE_RX * 0.92, -EYE_RY * 0.55);
  ctx.lineTo(dir * (EYE_RX + 3.5), -EYE_RY * 0.62);
  ctx.stroke();
  // Faint lower lid
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(-EYE_RX * 0.6, EYE_RY - 0.5);
  ctx.quadraticCurveTo(0, EYE_RY + 1.5, EYE_RX * 0.6, EYE_RY - 0.5);
  ctx.stroke();
}

function drawMouth(ctx: CanvasRenderingContext2D, mood: Mood): void {
  ctx.strokeStyle = MOUTH_COLOR;
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  if (mood === 'happy') {
    // Open smile with a lighter tongue
    ctx.moveTo(-8, MOUTH_DY - 3);
    ctx.quadraticCurveTo(0, MOUTH_DY + 12, 8, MOUTH_DY - 3);
    ctx.closePath();
    ctx.fillStyle = MOUTH_COLOR;
    ctx.fill();
    ctx.fillStyle = MOUTH_INNER_COLOR;
    ctx.beginPath();
    ctx.ellipse(0, MOUTH_DY + 3, 3.5, 2.2, 0, 0, TAU);
    ctx.fill();
  } else if (mood === 'sad') {
    // Wobbly frown
    ctx.moveTo(-6, MOUTH_DY + 3);
    ctx.quadraticCurveTo(-3, MOUTH_DY - 2, 0, MOUTH_DY + 1);
    ctx.quadraticCurveTo(3, MOUTH_DY - 2, 6, MOUTH_DY + 3);
    ctx.stroke();
  } else if (mood === 'sleep') {
    ctx.ellipse(0, MOUTH_DY + 1, 2.5, 3, 0, 0, TAU);
    ctx.stroke();
  } else {
    // Small soft smile
    ctx.moveTo(-5, MOUTH_DY - 1);
    ctx.quadraticCurveTo(0, MOUTH_DY + 4, 5, MOUTH_DY - 1);
    ctx.stroke();
  }
}

/** Face, fringe and ribbons, centered on (cx, cy). */
function drawHead(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  mood: Mood,
  time: number,
): void {
  const rx = HEAD_RX;
  const ry = HEAD_RY;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.lineJoin = 'round';

  // Face: round skull narrowing to a soft chin
  ctx.beginPath();
  ctx.moveTo(-rx, -4);
  ctx.bezierCurveTo(-rx, -ry * 1.08, rx, -ry * 1.08, rx, -4);
  ctx.bezierCurveTo(rx, ry * 0.62, rx * 0.5, ry, 0, ry);
  ctx.bezierCurveTo(-rx * 0.5, ry, -rx, ry * 0.62, -rx, -4);
  ctx.closePath();
  ctx.fillStyle = SKIN_COLOR;
  ctx.fill();
  ctx.strokeStyle = CHARACTER_OUTLINE;
  ctx.lineWidth = CHARACTER_OUTLINE_W;
  ctx.stroke();

  // Blush under the eyes
  ctx.fillStyle = BLUSH_COLOR;
  for (const dir of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(dir * BLUSH_DX, BLUSH_DY, 8, 4.5, 0, 0, TAU);
    ctx.fill();
  }

  // Eyes
  const blinking = (time % BLINK_PERIOD_S) < BLINK_DURATION_S;
  for (const dir of [-1, 1]) {
    ctx.save();
    ctx.translate(dir * EYE_DX, EYE_DY);
    drawEye(ctx, dir, mood, blinking);
    ctx.restore();
  }
  if (mood === 'sad') {
    // A tear at the outer corner of the right eye
    ctx.fillStyle = TEAR_COLOR;
    ctx.beginPath();
    ctx.moveTo(EYE_DX + EYE_RX, EYE_DY + EYE_RY - 2);
    ctx.quadraticCurveTo(EYE_DX + EYE_RX + 5, EYE_DY + EYE_RY + 8, EYE_DX + EYE_RX, EYE_DY + EYE_RY + 9);
    ctx.quadraticCurveTo(EYE_DX + EYE_RX - 5, EYE_DY + EYE_RY + 8, EYE_DX + EYE_RX, EYE_DY + EYE_RY - 2);
    ctx.fill();
  }

  drawMouth(ctx, mood);

  // Fringe: hair over the forehead with three scalloped locks and two side
  // locks framing the cheeks.
  ctx.beginPath();
  ctx.moveTo(-rx - 4, -6);
  ctx.bezierCurveTo(-rx - 7, -ry - 16, rx + 7, -ry - 16, rx + 4, -6);
  ctx.quadraticCurveTo(rx + 3, 20, rx - 5, 32);          // right side lock
  ctx.quadraticCurveTo(rx - 10, 6, rx - 13, -16);
  ctx.quadraticCurveTo(rx - 15, -8, 21, -11);             // right fringe lock
  ctx.quadraticCurveTo(15, -14, 13, -23);
  ctx.quadraticCurveTo(11, -9, 1, -9);                    // middle fringe lock
  ctx.quadraticCurveTo(-6, -13, -8, -23);
  ctx.quadraticCurveTo(-11, -10, -20, -11);               // left fringe lock
  ctx.quadraticCurveTo(-rx + 16, -13, -rx + 13, -16);
  ctx.quadraticCurveTo(-rx + 10, 8, -rx + 5, 32);         // left side lock
  ctx.quadraticCurveTo(-rx - 3, 20, -rx - 4, -6);
  ctx.closePath();
  ctx.fillStyle = HAIR_COLOR;
  ctx.fill();
  ctx.strokeStyle = HAIR_OUTLINE;
  ctx.stroke();

  // Glossy shine band across the crown
  ctx.strokeStyle = HAIR_HIGHLIGHT;
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-rx * 0.62, -ry * 0.72);
  ctx.quadraticCurveTo(0, -ry * 1.02, rx * 0.62, -ry * 0.72);
  ctx.stroke();

  // Ahoge — the little stray lock on top
  ctx.fillStyle = HAIR_COLOR;
  ctx.strokeStyle = HAIR_OUTLINE;
  ctx.lineWidth = CHARACTER_OUTLINE_W;
  ctx.beginPath();
  ctx.moveTo(-2, -ry - 9);
  ctx.quadraticCurveTo(8, -ry - 30, 20, -ry - 16);
  ctx.quadraticCurveTo(9, -ry - 19, 5, -ry - 8);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Brows (drawn over the fringe so they stay readable)
  ctx.strokeStyle = BROW_COLOR;
  ctx.lineWidth = 2;
  const tilt = mood === 'sad' ? 4 : mood === 'happy' ? -1 : 0;
  ctx.beginPath();
  for (const dir of [-1, 1]) {
    // Gentle arch, inner end slightly higher for a kind expression.
    ctx.moveTo(dir * (EYE_DX - 7), BROW_DY - 1 - tilt);
    ctx.quadraticCurveTo(dir * EYE_DX, BROW_DY - 3, dir * (EYE_DX + 8), BROW_DY + 1 + tilt);
  }
  ctx.stroke();

  // Ribbons where the twin tails are tied
  drawBow(ctx, -rx - 2, -18, 10);
  drawBow(ctx, rx + 2, -18, 10);
  ctx.restore();
}

/** Legs, socks and shoes. `groundY` is the sole line. */
function drawLegs(ctx: CanvasRenderingContext2D, originX: number, groundY: number): void {
  // Start a little above the hem so the idle bob never opens a gap between
  // skirt and legs (the skirt is drawn afterwards and covers the overlap).
  const overlap = IDLE_BOB_AMPL + 1;
  const legTop = groundY - SHOE_H - LEG_H - overlap;
  const legH = LEG_H + overlap;
  ctx.strokeStyle = CHARACTER_OUTLINE;
  ctx.lineWidth = CHARACTER_OUTLINE_W;
  for (const dir of [-1, 1]) {
    const cx = originX + dir * LEG_DX;
    // Leg (skin) with a sock on the lower half
    ctx.fillStyle = SKIN_COLOR;
    ctx.fillRect(cx - LEG_W / 2, legTop, LEG_W, legH);
    ctx.fillStyle = SOCK_COLOR;
    ctx.fillRect(cx - LEG_W / 2, legTop + legH * 0.55, LEG_W, legH * 0.45);
    ctx.strokeRect(cx - LEG_W / 2, legTop, LEG_W, legH);
    // Loafer, toes pointing outward
    ctx.fillStyle = SHOE_COLOR;
    ctx.beginPath();
    ctx.ellipse(cx + dir * (SHOE_W - LEG_W) / 2, groundY - SHOE_H / 2, SHOE_W / 2, SHOE_H / 2, 0, 0, TAU);
    ctx.fill();
    ctx.stroke();
  }
}

/** Sailor uniform: pleated skirt, tapered blouse, collar and ribbon bow. */
function drawBody(ctx: CanvasRenderingContext2D, originX: number, originY: number): void {
  const half = BODY_W / 2;
  const y = originY + BODY_TOP_DY;
  const hemY = y + BODY_H;
  const waist = half - BODY_TAPER;
  ctx.lineJoin = 'round';
  ctx.strokeStyle = CHARACTER_OUTLINE;
  ctx.lineWidth = CHARACTER_OUTLINE_W;

  // Pleated skirt (trapezoid flaring out below the blouse)
  const skirtTop = hemY - 4;
  const skirtBottom = hemY + SKIRT_H;
  ctx.fillStyle = SKIRT_COLOR;
  ctx.beginPath();
  ctx.moveTo(originX - waist, skirtTop);
  ctx.lineTo(originX + waist, skirtTop);
  ctx.lineTo(originX + waist + SKIRT_FLARE, skirtBottom);
  ctx.lineTo(originX - waist - SKIRT_FLARE, skirtBottom);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // Pleats fan out from the waist to the hem
  ctx.save();
  ctx.strokeStyle = SKIRT_PLEAT_COLOR;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  for (let i = 1; i < SKIRT_PLEATS; i++) {
    const t = i / SKIRT_PLEATS - 0.5; // -0.5 … 0.5 across the skirt
    ctx.moveTo(originX + t * 2 * waist, skirtTop + 3);
    ctx.lineTo(originX + t * 2 * (waist + SKIRT_FLARE), skirtBottom - 1);
  }
  ctx.stroke();
  ctx.restore();

  // Neck
  ctx.fillStyle = SKIN_SHADE;
  ctx.fillRect(originX - 6, y - 8, 12, 12);

  // Blouse: rounded shoulders tapering to the waist
  ctx.fillStyle = BODY_COLOR;
  ctx.beginPath();
  ctx.moveTo(originX - half + 8, y);
  ctx.lineTo(originX + half - 8, y);
  ctx.quadraticCurveTo(originX + half, y, originX + half, y + 8);
  ctx.lineTo(originX + waist, hemY);
  ctx.lineTo(originX - waist, hemY);
  ctx.lineTo(originX - half, y + 8);
  ctx.quadraticCurveTo(originX - half, y, originX - half + 8, y);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // Soft shade down one side for a little volume
  ctx.fillStyle = BODY_SHADE;
  ctx.beginPath();
  ctx.moveTo(originX + half - 7, y + 10);
  ctx.lineTo(originX + half - 1, y + 10);
  ctx.lineTo(originX + waist - 1, hemY - 1);
  ctx.lineTo(originX + waist - 7, hemY - 1);
  ctx.closePath();
  ctx.fill();

  // Sailor collar: a wide navy V with a white stripe
  ctx.fillStyle = COLLAR_COLOR;
  ctx.beginPath();
  ctx.moveTo(originX - half + 2, y);
  ctx.lineTo(originX + half - 2, y);
  ctx.lineTo(originX, y + 28);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.save();
  ctx.strokeStyle = COLLAR_STRIPE_COLOR;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(originX - half + 8, y + 3);
  ctx.lineTo(originX, y + 22);
  ctx.lineTo(originX + half - 8, y + 3);
  ctx.stroke();
  ctx.restore();
  // Skin in the neckline
  ctx.fillStyle = SKIN_COLOR;
  ctx.beginPath();
  ctx.moveTo(originX - 8, y);
  ctx.lineTo(originX + 8, y);
  ctx.lineTo(originX, y + 11);
  ctx.closePath();
  ctx.fill();

  // Ribbon bow at the point of the collar, with two short tails
  ctx.fillStyle = RIBBON_COLOR;
  ctx.beginPath();
  ctx.moveTo(originX, y + 28);
  ctx.lineTo(originX - 6, y + 42);
  ctx.lineTo(originX - 1, y + 40);
  ctx.lineTo(originX, y + 30);
  ctx.lineTo(originX + 1, y + 40);
  ctx.lineTo(originX + 6, y + 42);
  ctx.closePath();
  ctx.fill();
  drawBow(ctx, originX, y + 28, 9);
}

/** Puffy short sleeve capping a shoulder (drawn under the arm). */
function drawSleeve(ctx: CanvasRenderingContext2D, x: number, y: number): void {
  ctx.fillStyle = BODY_COLOR;
  ctx.strokeStyle = CHARACTER_OUTLINE;
  ctx.lineWidth = CHARACTER_OUTLINE_W;
  ctx.beginPath();
  ctx.arc(x, y, ARM_WIDTH * 0.95, 0, TAU);
  ctx.fill();
  ctx.stroke();
}

/**
 * Draw the character with its chest at (originX, originY). The shadow stays
 * on the ground while the body bobs (idle) or hops (success) above it.
 */
export function drawCharacter(
  ctx: CanvasRenderingContext2D,
  state: GameState,
  arms: ArmAnimator,
  originX: number,
  originY: number,
  time: number,
): void {
  const mood = moodFor(state);
  let lift = 0;
  if (mood === 'idle') {
    lift = Math.sin((time / IDLE_BOB_PERIOD_S) * TAU) * IDLE_BOB_AMPL;
  } else if (mood === 'happy') {
    // One hop across the outcome hold: 0 → apex → 0.
    const t = 1 - Math.max(0, state.outcomeMs) / JUDGE_HOLD_MS;
    lift = -Math.sin(Math.min(1, t * 2) * Math.PI) * HAPPY_HOP_AMPL;
  }

  // Ground shadow — shrinks slightly as the character leaves the ground.
  const groundY = originY + FEET_DY;
  const squash = 1 - Math.min(0.3, Math.abs(Math.min(0, lift)) / (HAPPY_HOP_AMPL * 3));
  ctx.fillStyle = SHADOW_COLOR;
  ctx.beginPath();
  ctx.ellipse(originX, groundY + 2, SHADOW_RX * squash, SHADOW_RY * squash, 0, 0, TAU);
  ctx.fill();

  // Only a hop lifts the feet; the idle bob is a breath of the upper body.
  const feetLift = mood === 'happy' ? lift : 0;
  const y = originY + lift;
  drawBackHair(ctx, originX, y + HEAD_DY, time);
  drawLegs(ctx, originX, groundY + feetLift);

  drawBody(ctx, originX, y);
  drawHead(ctx, originX, y + HEAD_DY, mood, time);
  for (const side of ['blue', 'white'] as const) {
    const shoulderX = originX + (side === 'blue' ? -SHOULDER_DX : SHOULDER_DX);
    drawArmAndFlag(ctx, shoulderX, y + SHOULDER_DY, arms[side], side, time);
    // The sleeve goes on last so it hides the arm's round end cap.
    drawSleeve(ctx, shoulderX, y + SHOULDER_DY);
  }
}
