import {
  TEXT_COLOR,
  TEXT_MUTED_COLOR,
  GOLD_COLOR,
  HUD_GAP,
  OVERLAY_BG,
  OVERLAY_HINT_BOTTOM_OFFSET,
  OVERLAY_HINT_SIZE,
  OVERLAY_HINT_ICON_SIZE,
  OVERLAY_PANEL_GAP,
  HELP_OVERLAY_BG,
  HELP_TITLE,
  HELP_TITLE_SIZE,
  HELP_TITLE_Y_RATIO,
  HELP_LINE_SIZE,
  HELP_LINE_GAP,
  HELP_SECTION_GAP,
  HELP_KEY_COLOR,
  HELP_KEY_GAP,
  HELP_SIDE_PAD,
  HELP_RULES,
  HELP_KEY_LINES,
  HELP_HINT,
  PAUSE_TITLE,
  PAUSE_TITLE_SIZE,
  PAUSE_TITLE_Y_RATIO,
  PAUSE_TITLE_COLOR,
  PAUSE_HINT,
  GAMEOVER_TITLE,
  GAMEOVER_TITLE_SIZE,
  GAMEOVER_TITLE_Y_RATIO,
  GAMEOVER_TITLE_COLOR,
  GAMEOVER_RECORD_TEXT,
  GAMEOVER_RECORD_SIZE,
  GAMEOVER_RECORD_DY,
  GAMEOVER_RECORD_ICON_SIZE,
  GAMEOVER_SCORE_SIZE,
  GAMEOVER_SCORE_DY,
  GAMEOVER_STATS_SIZE,
  GAMEOVER_STATS_DY,
  GAMEOVER_STATS_COMBO_LABEL,
  GAMEOVER_HINT,
  GAMEOVER_INPUT_LOCK_MS,
  HUD_LEVEL_PREFIX,
  HUD_EDGE_PAD,
  HIGHSCORE_TITLE,
  HIGHSCORE_TITLE_SIZE,
  HIGHSCORE_TITLE_GAP,
  HIGHSCORE_TITLE_ICON_SIZE,
  HIGHSCORE_LINE_SIZE,
  HIGHSCORE_LINE_GAP,
  HIGHSCORE_PANEL_W,
  HIGHSCORE_PANEL_PAD_X,
  HIGHSCORE_PANEL_PAD_Y,
  HIGHSCORE_SCORE_COL_DX,
  HIGHSCORE_RANK_COLOR,
  HIGHSCORE_SCORE_COLOR,
  HIGHSCORE_DATE_COLOR,
  HIGHSCORE_NEW_ROW_BG,
  HIGHSCORE_EMPTY_TEXT,
} from '../constants';
import type { GameState } from '../engine/StateManager';
import type { ScoreEntry } from '../highscores/HighScores';
import type { Sprites } from './sprites';
import type { Layout } from './uiLayout';
import { blinkAlpha, font, outlinedText, panel } from './draw';
import type { RenderExtras } from './Renderer';

function dim(ctx: CanvasRenderingContext2D, vw: number, vh: number, color: string = OVERLAY_BG): void {
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, vw, vh);
}

function bottomHint(ctx: CanvasRenderingContext2D, text: string, vw: number, vh: number): void {
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = TEXT_MUTED_COLOR;
  ctx.font = font(OVERLAY_HINT_SIZE, false);
  ctx.fillText(text, vw / 2, vh - OVERLAY_HINT_BOTTOM_OFFSET, vw - HUD_EDGE_PAD * 2);
}

export function drawHelpOverlay(ctx: CanvasRenderingContext2D, vw: number, vh: number): void {
  dim(ctx, vw, vh, HELP_OVERLAY_BG);
  const maxW = vw - HELP_SIDE_PAD * 2;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  let y = Math.max(vh * HELP_TITLE_Y_RATIO, HELP_TITLE_SIZE);
  ctx.fillStyle = TEXT_COLOR;
  ctx.font = font(HELP_TITLE_SIZE);
  ctx.fillText(HELP_TITLE, vw / 2, y);
  y += HELP_SECTION_GAP;

  // How to play
  ctx.font = font(HELP_LINE_SIZE, false);
  for (const line of HELP_RULES) {
    y += HELP_LINE_GAP;
    ctx.fillText(line, vw / 2, y, maxW);
  }
  y += HELP_SECTION_GAP;

  // Key table: keys right-aligned to a center gutter, descriptions left-aligned.
  const gutter = vw / 2 - HELP_KEY_GAP * 3;
  for (const [key, desc] of HELP_KEY_LINES) {
    y += HELP_LINE_GAP;
    ctx.textAlign = 'right';
    ctx.fillStyle = HELP_KEY_COLOR;
    ctx.font = font(HELP_LINE_SIZE);
    ctx.fillText(key, gutter, y);
    ctx.textAlign = 'left';
    ctx.fillStyle = TEXT_COLOR;
    ctx.font = font(HELP_LINE_SIZE, false);
    ctx.fillText(desc, gutter + HELP_KEY_GAP, y);
  }

  bottomHint(ctx, HELP_HINT, vw, vh);
}

export function drawPauseOverlay(
  ctx: CanvasRenderingContext2D,
  sprites: Sprites,
  layout: Layout,
  extras: RenderExtras,
): void {
  const { vw, vh } = layout;
  dim(ctx, vw, vh);
  const titleY = vh * PAUSE_TITLE_Y_RATIO;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  outlinedText(ctx, PAUSE_TITLE, vw / 2, titleY, PAUSE_TITLE_SIZE, PAUSE_TITLE_COLOR);
  drawHighScorePanel(ctx, sprites, vw, titleY + PAUSE_TITLE_SIZE / 2 + OVERLAY_PANEL_GAP,
    vh - OVERLAY_HINT_BOTTOM_OFFSET - OVERLAY_PANEL_GAP, extras.topScores, null);
  bottomHint(ctx, PAUSE_HINT, vw, vh);
}

export function drawGameOverOverlay(
  ctx: CanvasRenderingContext2D,
  sprites: Sprites,
  state: GameState,
  layout: Layout,
  time: number,
  extras: RenderExtras,
): void {
  const { vw, vh } = layout;
  const cx = vw / 2;
  dim(ctx, vw, vh);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  // Below the icon-button row even on the shortest screen.
  const titleY = Math.max(vh * GAMEOVER_TITLE_Y_RATIO, HUD_EDGE_PAD * 2 + GAMEOVER_TITLE_SIZE + HUD_GAP);
  outlinedText(ctx, GAMEOVER_TITLE, cx, titleY, GAMEOVER_TITLE_SIZE, GAMEOVER_TITLE_COLOR);

  if (extras.newRecord) {
    const y = titleY + GAMEOVER_RECORD_DY;
    ctx.font = font(GAMEOVER_RECORD_SIZE);
    const textW = ctx.measureText(GAMEOVER_RECORD_TEXT).width;
    const iconY = y - GAMEOVER_RECORD_ICON_SIZE / 2;
    sprites.drawIcon(ctx, 'star', cx - textW / 2 - GAMEOVER_RECORD_ICON_SIZE - HUD_GAP, iconY, GAMEOVER_RECORD_ICON_SIZE);
    sprites.drawIcon(ctx, 'star', cx + textW / 2 + HUD_GAP, iconY, GAMEOVER_RECORD_ICON_SIZE);
    outlinedText(ctx, GAMEOVER_RECORD_TEXT, cx, y, GAMEOVER_RECORD_SIZE, GOLD_COLOR);
  }

  outlinedText(ctx, state.score.toLocaleString(), cx, titleY + GAMEOVER_SCORE_DY, GAMEOVER_SCORE_SIZE, TEXT_COLOR);

  ctx.fillStyle = TEXT_MUTED_COLOR;
  ctx.font = font(GAMEOVER_STATS_SIZE, false);
  ctx.fillText(
    `${HUD_LEVEL_PREFIX}${state.level}  ·  ${GAMEOVER_STATS_COMBO_LABEL}${state.maxCombo}`,
    cx,
    titleY + GAMEOVER_STATS_DY,
  );

  drawHighScorePanel(ctx, sprites, vw, titleY + GAMEOVER_STATS_DY + OVERLAY_PANEL_GAP,
    vh - OVERLAY_HINT_BOTTOM_OFFSET - OVERLAY_PANEL_GAP, extras.topScores, extras.lastScoreDate);

  // The restart hint only appears once restart input is actually accepted.
  if (state.gameOverMs >= GAMEOVER_INPUT_LOCK_MS) {
    ctx.globalAlpha = blinkAlpha(time);
    ctx.font = font(OVERLAY_HINT_SIZE, false);
    const textW = Math.min(ctx.measureText(GAMEOVER_HINT).width, vw - HUD_EDGE_PAD * 2 - OVERLAY_HINT_ICON_SIZE - HUD_GAP);
    const y = vh - OVERLAY_HINT_BOTTOM_OFFSET;
    const startX = cx - (OVERLAY_HINT_ICON_SIZE + HUD_GAP + textW) / 2;
    sprites.drawIcon(ctx, 'restart', startX, y - OVERLAY_HINT_ICON_SIZE / 2, OVERLAY_HINT_ICON_SIZE);
    ctx.textAlign = 'left';
    ctx.fillStyle = TEXT_COLOR;
    ctx.fillText(GAMEOVER_HINT, startX + OVERLAY_HINT_ICON_SIZE + HUD_GAP, y, textW);
    ctx.globalAlpha = 1;
  }
}

/**
 * Top-N list confined to the vertical band [bandTop, bandBottom]. Rows that
 * don't fit are dropped (the Fold 7 main screen shows fewer rows than the
 * tall cover screen) so the panel can never cover the text around it.
 * `highlightDate` marks the row the player just set.
 */
function drawHighScorePanel(
  ctx: CanvasRenderingContext2D,
  sprites: Sprites,
  vw: number,
  bandTop: number,
  bandBottom: number,
  topScores: ReadonlyArray<ScoreEntry>,
  highlightDate: number | null,
): void {
  const headerH = HIGHSCORE_PANEL_PAD_Y * 2 + HIGHSCORE_TITLE_SIZE + HIGHSCORE_TITLE_GAP;
  const maxRows = Math.floor((bandBottom - bandTop - headerH) / HIGHSCORE_LINE_GAP);
  if (maxRows < 1) return;

  const rows = Math.min(topScores.length, maxRows);
  const w = Math.min(HIGHSCORE_PANEL_W, vw - HUD_EDGE_PAD * 2);
  const h = headerH + Math.max(rows, 1) * HIGHSCORE_LINE_GAP;
  const x = (vw - w) / 2;
  const y = bandTop;
  panel(ctx, x, y, w, h);

  // Title with a star icon, centered as a unit.
  ctx.font = font(HIGHSCORE_TITLE_SIZE);
  const titleW = ctx.measureText(HIGHSCORE_TITLE).width;
  const titleY = y + HIGHSCORE_PANEL_PAD_Y + HIGHSCORE_TITLE_SIZE / 2;
  const titleX = x + (w - titleW - HIGHSCORE_TITLE_ICON_SIZE - HUD_GAP) / 2;
  sprites.drawIcon(ctx, 'star', titleX, titleY - HIGHSCORE_TITLE_ICON_SIZE / 2, HIGHSCORE_TITLE_ICON_SIZE);
  ctx.fillStyle = HIGHSCORE_RANK_COLOR;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(HIGHSCORE_TITLE, titleX + HIGHSCORE_TITLE_ICON_SIZE + HUD_GAP, titleY + 1);

  const bodyTop = y + HIGHSCORE_PANEL_PAD_Y + HIGHSCORE_TITLE_SIZE + HIGHSCORE_TITLE_GAP;
  ctx.font = font(HIGHSCORE_LINE_SIZE, false);

  if (rows === 0) {
    ctx.fillStyle = HIGHSCORE_DATE_COLOR;
    ctx.textAlign = 'center';
    ctx.fillText(HIGHSCORE_EMPTY_TEXT, x + w / 2, bodyTop + HIGHSCORE_LINE_GAP / 2);
    return;
  }

  const display = displayRows(topScores);
  for (let i = 0; i < rows; i++) {
    const row = display[i]!;
    const lineY = bodyTop + i * HIGHSCORE_LINE_GAP + HIGHSCORE_LINE_GAP / 2;

    if (highlightDate !== null && topScores[i]!.date === highlightDate) {
      ctx.fillStyle = HIGHSCORE_NEW_ROW_BG;
      ctx.fillRect(x + HIGHSCORE_PANEL_PAD_X / 2, lineY - HIGHSCORE_LINE_GAP / 2, w - HIGHSCORE_PANEL_PAD_X, HIGHSCORE_LINE_GAP);
    }

    ctx.fillStyle = HIGHSCORE_RANK_COLOR;
    ctx.textAlign = 'left';
    ctx.fillText(row.rank, x + HIGHSCORE_PANEL_PAD_X, lineY);

    ctx.fillStyle = HIGHSCORE_SCORE_COLOR;
    ctx.textAlign = 'right';
    ctx.fillText(row.score, x + w / 2 + HIGHSCORE_SCORE_COL_DX, lineY);

    ctx.fillStyle = HIGHSCORE_DATE_COLOR;
    ctx.fillText(row.date, x + w - HIGHSCORE_PANEL_PAD_X, lineY);
  }
}

interface HighScoreDisplayRow {
  rank: string;
  score: string;
  date: string;
}

// The panel renders every frame while an overlay is up, but its text only
// changes when a new topScores array arrives — cache the formatted strings
// per array so the render loop does no Date/locale work.
const displayRowCache = new WeakMap<ReadonlyArray<ScoreEntry>, HighScoreDisplayRow[]>();

function displayRows(topScores: ReadonlyArray<ScoreEntry>): HighScoreDisplayRow[] {
  let rows = displayRowCache.get(topScores);
  if (!rows) {
    rows = topScores.map((entry, i) => ({
      rank: `${i + 1}.`,
      score: entry.score.toLocaleString(),
      date: formatScoreDate(entry.date),
    }));
    displayRowCache.set(topScores, rows);
  }
  return rows;
}

function formatScoreDate(ms: number): string {
  const d = new Date(ms);
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}
