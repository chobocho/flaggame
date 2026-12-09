import {
  TEXT_COLOR,
  TEXT_MUTED_COLOR,
  GOLD_COLOR,
  PANEL_RADIUS,
  HUD_GAP,
  HUD_ROW_H,
  HUD_PILL_PAD_X,
  HUD_SCORE_LABEL,
  HUD_LABEL_SIZE,
  HUD_SCORE_SIZE,
  HUD_SCORE_MIN_W,
  HUD_LEVEL_PREFIX,
  HUD_LEVEL_SIZE,
  HUD_LEVEL_COLOR,
  ICON_BTN_ICON_RATIO,
  ICON_BTN_BORDER_ACTIVE,
  HEART_SIZE,
  HEART_GAP,
  HEART_LOST_ALPHA,
  INITIAL_LIVES,
  COMBO_MIN_SHOWN,
  COMBO_SUFFIX,
  COMBO_SIZE,
  COMBO_COLOR,
  HUD_EDGE_PAD,
  SUBTITLE_FONT_SIZE,
  SUBTITLE_FONT_MIN_SIZE,
  SUBTITLE_TEXT_PAD_X,
  SUBTITLE_COLOR,
  SUBTITLE_BLUE_COLOR,
  SUBTITLE_WHITE_COLOR,
  SUBTITLE_BORDER,
  READY_TEXT,
  READY_COLOR,
  TIMER_ICON_SIZE,
  TIMER_BAR_BG,
  TIMER_BAR_RAINBOW,
  FLAG_BTN_RADIUS,
  FLAG_BTN_ARROW_SIZE,
  FLAG_BTN_LABEL_SIZE,
  FLAG_BTN_ARROW_DY,
  FLAG_BTN_LABEL_DY,
  FLAG_BTN_BLUE_BG,
  FLAG_BTN_BLUE_BG_ACTIVE,
  FLAG_BTN_WHITE_BG,
  FLAG_BTN_WHITE_BG_ACTIVE,
  FLAG_BTN_LABEL_BLUE,
  FLAG_BTN_LABEL_WHITE,
  FLAG_BTN_BORDER,
  FLAG_BTN_BORDER_ACTIVE,
  FLAG_BTN_BORDER_W,
  FLAG_BTN_ACTIVE_SCALE,
  FLAG_SIDE_LABEL,
  OUTCOME_SUCCESS_TEXT,
  OUTCOME_FAIL_TEXT,
  OUTCOME_FONT_SIZE,
  OUTCOME_SUCCESS_COLOR,
  OUTCOME_FAIL_COLOR,
  OUTCOME_POP_SCALE,
  OUTCOME_POP_MS,
  JUDGE_HOLD_MS,
  LEVELUP_TEXT_PREFIX,
  LEVELUP_FONT_SIZE,
  LEVELUP_COLOR,
  LEVELUP_BANNER_MS,
  LEVELUP_ICON_SIZE,
  TITLE_TEXT_BLUE,
  TITLE_TEXT_WHITE,
  TITLE_FONT_SIZE,
  TITLE_CENTER_Y,
  TITLE_BLUE_COLOR,
  TITLE_WHITE_COLOR,
  TITLE_TAGLINE,
  TITLE_TAGLINE_SIZE,
  TITLE_TAGLINE_DY,
  TITLE_BEST_PREFIX,
  TITLE_BEST_SIZE,
  TITLE_BEST_DY,
  TITLE_BEST_ICON_SIZE,
  START_PROMPT,
  START_PROMPT_SIZE,
  START_PROMPT_BOTTOM_OFFSET,
  START_HINT,
  START_HINT_SIZE,
  START_HINT_BOTTOM_OFFSET,
} from '../constants';
import type { GameState } from '../engine/StateManager';
import type { Command, FlagsState } from '../types';
import type { IconName, Sprites } from './sprites';
import type { Layout, Rect } from './uiLayout';
import { blinkAlpha, font, outlinedText, panel, roundRect } from './draw';
import { drawGameOverOverlay, drawHelpOverlay, drawPauseOverlay } from './drawOverlays';
import type { RenderExtras } from './Renderer';

/** Heads-up display for every phase, plus the modal overlays on top. */
export function drawHUD(
  ctx: CanvasRenderingContext2D,
  sprites: Sprites,
  state: GameState,
  layout: Layout,
  time: number,
  extras: RenderExtras,
): void {
  const { vw, vh } = layout;
  const soundIcon: IconName = extras.muted ? 'sound_off' : 'sound_on';

  if (state.phase === 'IDLE') {
    drawTitle(ctx, sprites, layout, time, extras.topScores[0]?.score ?? 0);
  } else if (state.phase !== 'GAME_OVER') {
    drawScorePill(ctx, layout, state.score, state.level);
    drawLives(ctx, sprites, layout, state.lives);
    drawCombo(ctx, layout, state.combo);

    // While paused the command, timer and buttons are hidden: the pause
    // overlay needs the space, and a paused player shouldn't get extra
    // time to study the command.
    if (!state.paused) {
      if (state.phase === 'READY') drawSubtitleBox(ctx, layout, null);
      else if (state.command) drawSubtitleBox(ctx, layout, state.command);
      if (state.phase === 'WAITING') drawTimerBar(ctx, sprites, layout, state.timerMs, state.timerTotalMs);
      drawFlagButtons(ctx, layout, state.flags);
      // Bottom banner: the outcome wins over a lingering level-up notice.
      if (state.phase === 'JUDGING' && state.outcome) drawOutcome(ctx, layout, state);
      else if (state.levelUpMs > 0) drawLevelUp(ctx, sprites, layout, state);
    }
  }

  if (state.phase === 'GAME_OVER') drawGameOverOverlay(ctx, sprites, state, layout, time, extras);
  if (state.paused) drawPauseOverlay(ctx, sprites, layout, extras);

  // Icon buttons stay above the game-over / pause dimming so they remain usable.
  drawIconButton(ctx, sprites, layout.sound, soundIcon, extras.muted);
  if (state.phase !== 'IDLE' && state.phase !== 'GAME_OVER') {
    drawIconButton(ctx, sprites, layout.pause, state.paused ? 'play' : 'pause', state.paused);
  }
  drawIconButton(ctx, sprites, layout.help, 'help', state.helpOpen);

  if (state.helpOpen) drawHelpOverlay(ctx, vw, vh);
}

function drawTitle(
  ctx: CanvasRenderingContext2D,
  sprites: Sprites,
  layout: Layout,
  time: number,
  best: number,
): void {
  const cx = layout.vw / 2;
  ctx.textBaseline = 'middle';

  // "청기" (blue) + "백기" (white), split at the center line.
  ctx.textAlign = 'right';
  outlinedText(ctx, TITLE_TEXT_BLUE, cx, TITLE_CENTER_Y, TITLE_FONT_SIZE, TITLE_BLUE_COLOR);
  ctx.textAlign = 'left';
  outlinedText(ctx, TITLE_TEXT_WHITE, cx, TITLE_CENTER_Y, TITLE_FONT_SIZE, TITLE_WHITE_COLOR);

  ctx.textAlign = 'center';
  outlinedText(ctx, TITLE_TAGLINE, cx, TITLE_CENTER_Y + TITLE_TAGLINE_DY, TITLE_TAGLINE_SIZE, TEXT_COLOR);

  if (best > 0) {
    const text = TITLE_BEST_PREFIX + formatScore(best);
    const y = TITLE_CENTER_Y + TITLE_BEST_DY;
    ctx.font = font(TITLE_BEST_SIZE);
    const textW = ctx.measureText(text).width;
    const startX = cx - (TITLE_BEST_ICON_SIZE + HUD_GAP + textW) / 2;
    sprites.drawIcon(ctx, 'star', startX, y - TITLE_BEST_ICON_SIZE / 2, TITLE_BEST_ICON_SIZE);
    ctx.textAlign = 'left';
    outlinedText(ctx, text, startX + TITLE_BEST_ICON_SIZE + HUD_GAP, y, TITLE_BEST_SIZE, GOLD_COLOR);
    ctx.textAlign = 'center';
  }

  ctx.globalAlpha = blinkAlpha(time);
  outlinedText(ctx, START_PROMPT, cx, layout.vh - START_PROMPT_BOTTOM_OFFSET, START_PROMPT_SIZE, TEXT_COLOR,
    layout.vw - HUD_EDGE_PAD * 2);
  ctx.globalAlpha = 1;
  outlinedText(ctx, START_HINT, cx, layout.vh - START_HINT_BOTTOM_OFFSET, START_HINT_SIZE, TEXT_MUTED_COLOR,
    layout.vw - HUD_EDGE_PAD * 2);
}

// Score text only changes once per round, but the HUD draws every frame —
// keep the last formatted value instead of calling toLocaleString at 60 fps.
let lastScore = -1;
let lastScoreText = '';

export function formatScore(score: number): string {
  if (score !== lastScore) {
    lastScore = score;
    lastScoreText = score.toLocaleString();
  }
  return lastScoreText;
}

function drawScorePill(ctx: CanvasRenderingContext2D, layout: Layout, score: number, level: number): void {
  const text = formatScore(score);
  const y = layout.rowY;
  ctx.font = font(HUD_SCORE_SIZE);
  const w = Math.max(HUD_SCORE_MIN_W, ctx.measureText(text).width + HUD_PILL_PAD_X * 2);
  panel(ctx, layout.scoreX, y, w, HUD_ROW_H);

  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillStyle = TEXT_MUTED_COLOR;
  ctx.font = font(HUD_LABEL_SIZE);
  ctx.fillText(HUD_SCORE_LABEL, layout.scoreX + HUD_PILL_PAD_X, y + 5);
  ctx.textBaseline = 'bottom';
  ctx.fillStyle = TEXT_COLOR;
  ctx.font = font(HUD_SCORE_SIZE);
  ctx.fillText(text, layout.scoreX + HUD_PILL_PAD_X, y + HUD_ROW_H - 3);

  // Level pill right next to the score.
  const levelText = HUD_LEVEL_PREFIX + level;
  ctx.font = font(HUD_LEVEL_SIZE);
  const lw = ctx.measureText(levelText).width + HUD_PILL_PAD_X * 2;
  const lx = layout.scoreX + w + HUD_GAP;
  panel(ctx, lx, y, lw, HUD_ROW_H);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = HUD_LEVEL_COLOR;
  ctx.fillText(levelText, lx + lw / 2, y + HUD_ROW_H / 2 + 1);
}

function drawLives(ctx: CanvasRenderingContext2D, sprites: Sprites, layout: Layout, lives: number): void {
  for (let i = 0; i < INITIAL_LIVES; i++) {
    // Lost hearts stay as faint ghosts so the player sees how many are gone.
    ctx.globalAlpha = i < lives ? 1 : HEART_LOST_ALPHA;
    sprites.drawIcon(ctx, 'heart', layout.heartsX + i * (HEART_SIZE + HEART_GAP), layout.heartsY, HEART_SIZE);
  }
  ctx.globalAlpha = 1;
}

function drawCombo(ctx: CanvasRenderingContext2D, layout: Layout, combo: number): void {
  if (combo < COMBO_MIN_SHOWN) return;
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  outlinedText(ctx, combo + COMBO_SUFFIX, layout.vw - HUD_EDGE_PAD, layout.heartsY + HEART_SIZE / 2,
    COMBO_SIZE, COMBO_COLOR);
}

interface SubtitleToken {
  text: string;
  color: string;
  width: number;
}

interface SubtitleLayout {
  maxWidth: number;
  size: number;
  width: number;
  tokens: SubtitleToken[];
}

const TOKEN_COLORS: Record<string, string> = {
  청기: SUBTITLE_BLUE_COLOR,
  백기: SUBTITLE_WHITE_COLOR,
};

// A command is shown for a few seconds but measured only once: the token
// split, per-token widths and shrink-to-fit size are cached per Command.
const subtitleCache = new WeakMap<Command, SubtitleLayout>();

function layoutSubtitle(ctx: CanvasRenderingContext2D, cmd: Command, maxWidth: number): SubtitleLayout {
  const hit = subtitleCache.get(cmd);
  if (hit && hit.maxWidth === maxWidth) return hit;

  const words = cmd.text.split(' ');
  let size = SUBTITLE_FONT_SIZE;
  let tokens: SubtitleToken[] = [];
  let width = 0;
  // Shrink until the whole sentence fits (long compound commands on the
  // 480-unit-wide cover screen), but never below the legibility floor.
  for (;;) {
    ctx.font = font(size);
    const space = ctx.measureText(' ').width;
    width = 0;
    tokens = words.map((w, i) => {
      const text = i < words.length - 1 ? w + ' ' : w;
      const tw = ctx.measureText(w).width + (i < words.length - 1 ? space : 0);
      width += tw;
      return { text, color: TOKEN_COLORS[w] ?? SUBTITLE_COLOR, width: tw };
    });
    if (width <= maxWidth || size <= SUBTITLE_FONT_MIN_SIZE) break;
    size -= 1;
  }
  const result: SubtitleLayout = { maxWidth, size, width, tokens };
  subtitleCache.set(cmd, result);
  return result;
}

/** Command box. `cmd === null` shows the "준비…" lead-in instead. */
function drawSubtitleBox(ctx: CanvasRenderingContext2D, layout: Layout, cmd: Command | null): void {
  const r = layout.subtitle;
  panel(ctx, r.x, r.y, r.w, r.h, SUBTITLE_BORDER);
  const midY = r.y + r.h / 2 + 1;
  ctx.textBaseline = 'middle';

  if (!cmd) {
    ctx.textAlign = 'center';
    ctx.fillStyle = READY_COLOR;
    ctx.font = font(SUBTITLE_FONT_SIZE);
    ctx.fillText(READY_TEXT, r.x + r.w / 2, midY);
    return;
  }

  // Colour-code the flag names so the eye can parse the command instantly.
  const sub = layoutSubtitle(ctx, cmd, r.w - SUBTITLE_TEXT_PAD_X * 2);
  ctx.font = font(sub.size);
  ctx.textAlign = 'left';
  let x = r.x + (r.w - sub.width) / 2;
  for (const t of sub.tokens) {
    ctx.fillStyle = t.color;
    ctx.fillText(t.text, x, midY);
    x += t.width;
  }
}

let rainbow: CanvasGradient | null = null;
let rainbowX = NaN;
let rainbowW = NaN;

function drawTimerBar(
  ctx: CanvasRenderingContext2D,
  sprites: Sprites,
  layout: Layout,
  remaining: number,
  total: number,
): void {
  const r = layout.timer;
  sprites.drawIcon(ctx, 'hourglass', r.x - TIMER_ICON_SIZE - 2, r.y + (r.h - TIMER_ICON_SIZE) / 2, TIMER_ICON_SIZE);

  roundRect(ctx, r.x, r.y, r.w, r.h, r.h / 2);
  ctx.fillStyle = TIMER_BAR_BG;
  ctx.fill();

  const ratio = total > 0 ? Math.max(0, Math.min(1, remaining / total)) : 0;
  if (ratio <= 0) return;

  // The gradient spans the full bar so hues stay anchored as it drains; it
  // only depends on the bar rect, so build it once per layout.
  if (!rainbow || rainbowX !== r.x || rainbowW !== r.w) {
    rainbow = ctx.createLinearGradient(r.x, 0, r.x + r.w, 0);
    const stops = TIMER_BAR_RAINBOW;
    for (let i = 0; i < stops.length; i++) rainbow.addColorStop(i / (stops.length - 1), stops[i]!);
    rainbowX = r.x;
    rainbowW = r.w;
  }
  ctx.save();
  roundRect(ctx, r.x, r.y, r.w, r.h, r.h / 2);
  ctx.clip();
  ctx.fillStyle = rainbow;
  ctx.fillRect(r.x, r.y, r.w * ratio, r.h);
  ctx.restore();
}

function drawOutcome(ctx: CanvasRenderingContext2D, layout: Layout, state: GameState): void {
  const success = state.outcome === 'SUCCESS';
  // Pop-in: starts oversized and settles to 1× within OUTCOME_POP_MS.
  const elapsed = JUDGE_HOLD_MS - state.outcomeMs;
  const t = Math.max(0, Math.min(1, elapsed / OUTCOME_POP_MS));
  const scale = OUTCOME_POP_SCALE + (1 - OUTCOME_POP_SCALE) * t;
  ctx.save();
  ctx.translate(layout.vw / 2, layout.outcomeY);
  ctx.scale(scale, scale);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  outlinedText(ctx, success ? OUTCOME_SUCCESS_TEXT : OUTCOME_FAIL_TEXT, 0, 0, OUTCOME_FONT_SIZE,
    success ? OUTCOME_SUCCESS_COLOR : OUTCOME_FAIL_COLOR);
  ctx.restore();
}

function drawLevelUp(ctx: CanvasRenderingContext2D, sprites: Sprites, layout: Layout, state: GameState): void {
  const text = LEVELUP_TEXT_PREFIX + state.level;
  // Hold at full opacity, then fade out over the last third.
  ctx.globalAlpha = Math.min(1, (state.levelUpMs / LEVELUP_BANNER_MS) * 3);
  ctx.font = font(LEVELUP_FONT_SIZE);
  const textW = ctx.measureText(text).width;
  const cx = layout.vw / 2;
  const iconY = layout.outcomeY - LEVELUP_ICON_SIZE / 2;
  sprites.drawIcon(ctx, 'star', cx - textW / 2 - LEVELUP_ICON_SIZE - HUD_GAP, iconY, LEVELUP_ICON_SIZE);
  sprites.drawIcon(ctx, 'star', cx + textW / 2 + HUD_GAP, iconY, LEVELUP_ICON_SIZE);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  outlinedText(ctx, text, cx, layout.outcomeY, LEVELUP_FONT_SIZE, LEVELUP_COLOR);
  ctx.globalAlpha = 1;
}

function drawIconButton(
  ctx: CanvasRenderingContext2D,
  sprites: Sprites,
  r: Rect,
  icon: IconName,
  active: boolean,
): void {
  panel(ctx, r.x, r.y, r.w, r.h, active ? ICON_BTN_BORDER_ACTIVE : undefined, PANEL_RADIUS);
  const size = r.w * ICON_BTN_ICON_RATIO;
  sprites.drawIcon(ctx, icon, r.x + (r.w - size) / 2, r.y + (r.h - size) / 2, size);
}

function drawFlagButtons(ctx: CanvasRenderingContext2D, layout: Layout, flags: FlagsState): void {
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const b of layout.flags) {
    const active = flags[b.side] === b.pos;
    const isBlue = b.side === 'blue';
    const cx = b.rect.x + b.rect.w / 2;
    const cy = b.rect.y + b.rect.h / 2;
    // The button matching the current flag pose looks pressed-in.
    const scale = active ? FLAG_BTN_ACTIVE_SCALE : 1;
    const w = b.rect.w * scale;
    const h = b.rect.h * scale;

    roundRect(ctx, cx - w / 2, cy - h / 2, w, h, FLAG_BTN_RADIUS);
    ctx.fillStyle = isBlue
      ? (active ? FLAG_BTN_BLUE_BG_ACTIVE : FLAG_BTN_BLUE_BG)
      : (active ? FLAG_BTN_WHITE_BG_ACTIVE : FLAG_BTN_WHITE_BG);
    ctx.fill();
    ctx.strokeStyle = active ? FLAG_BTN_BORDER_ACTIVE : FLAG_BTN_BORDER;
    ctx.lineWidth = FLAG_BTN_BORDER_W;
    ctx.stroke();

    ctx.fillStyle = isBlue ? FLAG_BTN_LABEL_BLUE : FLAG_BTN_LABEL_WHITE;
    ctx.font = font(FLAG_BTN_ARROW_SIZE);
    ctx.fillText(b.pos === 'UP' ? '▲' : '▼', cx, cy + FLAG_BTN_ARROW_DY);
    ctx.font = font(FLAG_BTN_LABEL_SIZE);
    ctx.fillText(`${FLAG_SIDE_LABEL[b.side]} ${b.key}`, cx, cy + FLAG_BTN_LABEL_DY);
  }
}
