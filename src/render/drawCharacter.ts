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
  BODY_CORNER,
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
  EYE_WHITE,
  EYE_IRIS,
  EYE_PUPIL,
  EYE_HIGHLIGHT,
  BROW_COLOR,
  BLUSH_COLOR,
  MOUTH_COLOR,
  COLLAR_COLOR,
  TIE_COLOR,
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

function drawHead(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  mood: Mood,
  time: number,
): void {
  // Back hair silhouette (behind face)
  ctx.fillStyle = HAIR_COLOR;
  ctx.strokeStyle = CHARACTER_OUTLINE;
  ctx.lineWidth = CHARACTER_OUTLINE_W;
  ctx.beginPath();
  ctx.ellipse(cx, cy + 4, HEAD_RX + 8, HEAD_RY + 6, 0, 0, TAU);
  ctx.fill();
  ctx.stroke();

  // Twin tails (small puffs on each side)
  for (const dir of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(cx + dir * (HEAD_RX + 8), cy + 10, 10, 18, dir * 0.5, 0, TAU);
    ctx.fill();
    ctx.stroke();
  }

  // Face
  ctx.fillStyle = SKIN_COLOR;
  ctx.beginPath();
  ctx.ellipse(cx, cy, HEAD_RX, HEAD_RY, 0, 0, TAU);
  ctx.fill();

  // Front bangs — a fringe along the upper third of the face, clipped to the
  // hair silhouette so its square top corners don't poke out of the head.
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(cx, cy + 4, HEAD_RX + 8, HEAD_RY + 6, 0, 0, TAU);
  ctx.clip();
  ctx.fillStyle = HAIR_COLOR;
  ctx.beginPath();
  ctx.moveTo(cx - HEAD_RX,     cy - HEAD_RY * 0.45);
  ctx.quadraticCurveTo(cx - HEAD_RX * 0.5, cy - HEAD_RY * 1.05, cx - HEAD_RX * 0.05, cy - HEAD_RY * 0.4);
  ctx.quadraticCurveTo(cx + HEAD_RX * 0.4, cy - HEAD_RY * 0.10, cx + HEAD_RX * 0.95, cy - HEAD_RY * 0.30);
  ctx.lineTo(cx + HEAD_RX,     cy - HEAD_RY);
  ctx.lineTo(cx - HEAD_RX,     cy - HEAD_RY);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Hair highlight stroke for a glossy look
  ctx.strokeStyle = HAIR_HIGHLIGHT;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(cx - HEAD_RX * 0.55, cy - HEAD_RY * 0.55);
  ctx.quadraticCurveTo(cx - HEAD_RX * 0.1, cy - HEAD_RY * 0.85, cx + HEAD_RX * 0.55, cy - HEAD_RY * 0.55);
  ctx.stroke();

  // Eyes
  const eyeDx = HEAD_RX * 0.42;
  const eyeY = cy + HEAD_RY * 0.05;
  drawEye(ctx, cx - eyeDx, eyeY, mood, time);
  drawEye(ctx, cx + eyeDx, eyeY, mood, time);

  // Brows
  ctx.strokeStyle = BROW_COLOR;
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  const browY = eyeY - 14;
  const browDx = 8;
  const browTilt = mood === 'sad' ? 4 : (mood === 'happy' ? -2 : 0);
  ctx.beginPath();
  ctx.moveTo(cx - eyeDx - browDx, browY + browTilt);
  ctx.lineTo(cx - eyeDx + browDx, browY - browTilt);
  ctx.moveTo(cx + eyeDx - browDx, browY - browTilt);
  ctx.lineTo(cx + eyeDx + browDx, browY + browTilt);
  ctx.stroke();

  // Blush
  ctx.fillStyle = BLUSH_COLOR;
  for (const dir of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(cx + dir * HEAD_RX * 0.55, cy + HEAD_RY * 0.32, 7, 4, 0, 0, TAU);
    ctx.fill();
  }

  drawMouth(ctx, cx, cy + HEAD_RY * 0.55, mood);
}

function drawEye(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  mood: Mood,
  time: number,
): void {
  const blinking = (time % BLINK_PERIOD_S) < BLINK_DURATION_S;

  if (mood === 'happy') {
    // "^ ^" smiling eyes
    ctx.strokeStyle = EYE_PUPIL;
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx - 6, cy + 2);
    ctx.quadraticCurveTo(cx, cy - 6, cx + 6, cy + 2);
    ctx.stroke();
    return;
  }
  if (mood === 'sleep' || blinking) {
    ctx.strokeStyle = EYE_PUPIL;
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx - 6, cy);
    ctx.quadraticCurveTo(cx, cy + 4, cx + 6, cy);
    ctx.stroke();
    return;
  }

  // White
  ctx.fillStyle = EYE_WHITE;
  ctx.beginPath();
  ctx.ellipse(cx, cy, 7, 9, 0, 0, TAU);
  ctx.fill();
  // Iris
  ctx.fillStyle = EYE_IRIS;
  ctx.beginPath();
  ctx.ellipse(cx, cy + 1, 5, 7, 0, 0, TAU);
  ctx.fill();
  // Pupil
  ctx.fillStyle = EYE_PUPIL;
  ctx.beginPath();
  ctx.ellipse(cx, cy + 1, 2.4, 4, 0, 0, TAU);
  ctx.fill();
  // Highlight
  ctx.fillStyle = EYE_HIGHLIGHT;
  ctx.beginPath();
  ctx.arc(cx - 2, cy - 2, 1.7, 0, TAU);
  ctx.fill();
  // Outline (eye liner)
  ctx.strokeStyle = EYE_PUPIL;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.ellipse(cx, cy, 7, 9, 0, 0, TAU);
  ctx.stroke();
}

function drawMouth(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  mood: Mood,
): void {
  ctx.strokeStyle = MOUTH_COLOR;
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  if (mood === 'happy') {
    // open smile (filled)
    ctx.fillStyle = MOUTH_COLOR;
    ctx.moveTo(cx - 9, cy - 1);
    ctx.quadraticCurveTo(cx, cy + 13, cx + 9, cy - 1);
    ctx.closePath();
    ctx.fill();
  } else if (mood === 'sad') {
    ctx.moveTo(cx - 6, cy + 3);
    ctx.quadraticCurveTo(cx, cy - 3, cx + 6, cy + 3);
    ctx.stroke();
  } else if (mood === 'sleep') {
    ctx.moveTo(cx - 4, cy);
    ctx.lineTo(cx + 4, cy);
    ctx.stroke();
  } else {
    ctx.moveTo(cx - 5, cy);
    ctx.quadraticCurveTo(cx, cy + 4, cx + 5, cy);
    ctx.stroke();
  }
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
    ctx.fillRect(cx - LEG_W / 2, legTop + legH / 2, LEG_W, legH / 2);
    ctx.strokeRect(cx - LEG_W / 2, legTop, LEG_W, legH);
    // Shoe, toes pointing outward
    ctx.fillStyle = SHOE_COLOR;
    ctx.beginPath();
    ctx.ellipse(cx + dir * (SHOE_W - LEG_W) / 2, groundY - SHOE_H / 2, SHOE_W / 2, SHOE_H / 2, 0, 0, TAU);
    ctx.fill();
    ctx.stroke();
  }
}

function drawBody(ctx: CanvasRenderingContext2D, originX: number, originY: number): void {
  const x = originX - BODY_W / 2;
  const y = originY + BODY_TOP_DY;
  const hemY = y + BODY_H;

  // Pleated skirt (trapezoid flaring out below the shirt)
  ctx.fillStyle = SKIRT_COLOR;
  ctx.strokeStyle = CHARACTER_OUTLINE;
  ctx.lineWidth = CHARACTER_OUTLINE_W;
  ctx.beginPath();
  ctx.moveTo(x, hemY - 4);
  ctx.lineTo(x + BODY_W, hemY - 4);
  ctx.lineTo(x + BODY_W + SKIRT_FLARE, hemY + SKIRT_H);
  ctx.lineTo(x - SKIRT_FLARE, hemY + SKIRT_H);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Shirt (rounded shoulders)
  ctx.fillStyle = BODY_COLOR;
  ctx.beginPath();
  ctx.moveTo(x + BODY_CORNER, y);
  ctx.lineTo(x + BODY_W - BODY_CORNER, y);
  ctx.quadraticCurveTo(x + BODY_W, y, x + BODY_W, y + BODY_CORNER);
  ctx.lineTo(x + BODY_W, hemY);
  ctx.lineTo(x, hemY);
  ctx.lineTo(x, y + BODY_CORNER);
  ctx.quadraticCurveTo(x, y, x + BODY_CORNER, y);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // Soft shade down the right edge for a little volume
  ctx.fillStyle = BODY_SHADE;
  ctx.fillRect(x + BODY_W - 10, y + BODY_CORNER, 8, BODY_H - BODY_CORNER - 2);

  // Neck
  ctx.fillStyle = SKIN_SHADE;
  ctx.fillRect(originX - 8, y - 6, 16, 10);

  // Sailor collar V
  ctx.fillStyle = COLLAR_COLOR;
  ctx.beginPath();
  ctx.moveTo(originX - 18, y);
  ctx.lineTo(originX, y + 24);
  ctx.lineTo(originX + 18, y);
  ctx.closePath();
  ctx.fill();

  // Ribbon under the collar
  ctx.fillStyle = TIE_COLOR;
  ctx.beginPath();
  ctx.moveTo(originX - 10, y + 20);
  ctx.lineTo(originX + 10, y + 20);
  ctx.lineTo(originX + 5, y + 36);
  ctx.lineTo(originX - 5, y + 36);
  ctx.closePath();
  ctx.fill();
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
  drawLegs(ctx, originX, groundY + feetLift);

  const y = originY + lift;
  drawBody(ctx, originX, y);
  drawHead(ctx, originX, y + HEAD_DY, mood, time);
  drawArmAndFlag(ctx, originX - SHOULDER_DX, y + SHOULDER_DY, arms.blue,  'blue',  time);
  drawArmAndFlag(ctx, originX + SHOULDER_DX, y + SHOULDER_DY, arms.white, 'white', time);
}
