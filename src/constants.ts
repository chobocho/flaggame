import type { KeyBinding } from './types';

// ───────────────────────────────────────────────────────────────────────────
// Virtual coordinate system
// ───────────────────────────────────────────────────────────────────────────
// The canvas guarantees at least BASE_WIDTH × BASE_HEIGHT logical units of
// playable area, then stretches the longer axis to match the actual screen
// aspect. Content positions itself with anchor offsets from the edges, so the
// Galaxy Fold 7 cover (tall portrait → ~480×1120) and main (near-square →
// ~630×700) screens both fill the display without letterbox bars.
export const BASE_WIDTH = 480;
export const BASE_HEIGHT = 700;

// ───────────────────────────────────────────────────────────────────────────
// Palette / typography
// ───────────────────────────────────────────────────────────────────────────
/** Fallback fill while the background image is still decoding. */
export const BG_COLOR = '#58b7f2';
export const LETTERBOX_COLOR = '#000';
export const TEXT_COLOR = '#f8fafc';
export const TEXT_MUTED_COLOR = '#cbd5e1';
/** Dark outline painted behind HUD text so it reads on the bright field. */
export const TEXT_OUTLINE_COLOR = 'rgba(15, 23, 42, 0.9)';
export const TEXT_OUTLINE_RATIO = 0.16;
export const ACCENT_COLOR = '#38bdf8';
export const GOLD_COLOR = '#fde047';
export const HUD_FONT = 'system-ui, -apple-system, "Segoe UI", "Noto Sans KR", sans-serif';

/** Shared translucent panel look (score pill, subtitle, icon buttons …). */
export const PANEL_BG = 'rgba(15, 23, 42, 0.78)';
export const PANEL_BORDER = 'rgba(148, 163, 184, 0.55)';
export const PANEL_BORDER_W = 2;
export const PANEL_RADIUS = 12;

// ───────────────────────────────────────────────────────────────────────────
// Background (gamemaker daisy field: day → dusk)
// ───────────────────────────────────────────────────────────────────────────
/** When the image is taller than the viewport (wide screens) this fraction of
 *  the overflow is cropped from the top; the rest from the bottom. Keeps the
 *  horizon behind the character instead of hidden under the HUD. */
export const BG_CROP_TOP_RATIO = 0.3;
/** Level at which the field has fully turned to dusk. */
export const DUSK_FULL_LEVEL = 4;
/** Seconds for a full day↔dusk cross-fade. */
export const DUSK_FADE_S = 2.5;

// ───────────────────────────────────────────────────────────────────────────
// HUD layout (all in virtual units)
// ───────────────────────────────────────────────────────────────────────────
export const HUD_EDGE_PAD = 16;
export const HUD_GAP = 8;

// Row 1 — score pill / level pill (left), icon buttons (right)
export const HUD_ROW_H = 44;
export const HUD_PILL_PAD_X = 14;
export const HUD_SCORE_LABEL = 'SCORE';
export const HUD_LABEL_SIZE = 11;
export const HUD_SCORE_SIZE = 22;
export const HUD_SCORE_MIN_W = 96;
export const HUD_LEVEL_PREFIX = 'Lv.';
export const HUD_LEVEL_SIZE = 18;
export const HUD_LEVEL_COLOR = GOLD_COLOR;

export const ICON_BTN_SIZE = HUD_ROW_H;
export const ICON_BTN_GAP = HUD_GAP;
export const ICON_BTN_ICON_RATIO = 0.72;
export const ICON_BTN_BORDER_ACTIVE = ACCENT_COLOR;

// Row 2 — hearts (left), combo (right)
export const HUD_ROW2_TOP = HUD_EDGE_PAD + HUD_ROW_H + HUD_GAP;
export const HEART_SIZE = 28;
export const HEART_GAP = 2;
export const HEART_LOST_ALPHA = 0.25;
export const COMBO_MIN_SHOWN = 2;
export const COMBO_SUFFIX = ' COMBO';
export const COMBO_SIZE = 20;
export const COMBO_COLOR = '#fb923c';

// Subtitle panel (spoken command as text)
export const SUBTITLE_PANEL_TOP = HUD_ROW2_TOP + HEART_SIZE + HUD_GAP;
export const SUBTITLE_PANEL_H = 60;
export const SUBTITLE_PANEL_MAX_W = 560;
export const SUBTITLE_FONT_SIZE = 26;
/** Shrink-to-fit floor for long compound commands on narrow screens. */
export const SUBTITLE_FONT_MIN_SIZE = 16;
export const SUBTITLE_TEXT_PAD_X = 16;
export const SUBTITLE_COLOR = '#f8fafc';
export const SUBTITLE_BLUE_COLOR = '#60a5fa';
export const SUBTITLE_WHITE_COLOR = '#ffffff';
export const SUBTITLE_BORDER = ACCENT_COLOR;
export const READY_TEXT = '준비…';
export const READY_COLOR = GOLD_COLOR;

// Timer bar
export const TIMER_BAR_TOP = SUBTITLE_PANEL_TOP + SUBTITLE_PANEL_H + HUD_GAP;
export const TIMER_BAR_W = 320;
export const TIMER_BAR_H = 12;
export const TIMER_ICON_SIZE = 22;
export const TIMER_BAR_BG = 'rgba(15, 23, 42, 0.7)';
/** Rainbow stops (red→violet) painted across the FULL bar width so the
 *  hue under each position stays fixed as the bar shrinks from the right. */
export const TIMER_BAR_RAINBOW: ReadonlyArray<string> = [
  '#ef4444', // red
  '#f97316', // orange
  '#facc15', // yellow
  '#22c55e', // green
  '#06b6d4', // cyan
  '#3b82f6', // blue
  '#8b5cf6', // violet
];

// On-screen flag control buttons (mobile / touch)
export const FLAG_BTN_SIZE = 84;
export const FLAG_BTN_RADIUS = 16;
export const FLAG_BTN_GAP = 12;
export const FLAG_BTN_BOTTOM_OFFSET = 104;
export const FLAG_BTN_SIDE_OFFSET = 20;
export const FLAG_BTN_ARROW_SIZE = 26;
export const FLAG_BTN_LABEL_SIZE = 15;
export const FLAG_BTN_ARROW_DY = -10;
export const FLAG_BTN_LABEL_DY = 20;
export const FLAG_BTN_BLUE_BG = 'rgba(37, 99, 235, 0.86)';
export const FLAG_BTN_BLUE_BG_ACTIVE = '#60a5fa';
export const FLAG_BTN_WHITE_BG = 'rgba(241, 245, 249, 0.9)';
export const FLAG_BTN_WHITE_BG_ACTIVE = '#ffffff';
export const FLAG_BTN_LABEL_BLUE = '#f8fafc';
export const FLAG_BTN_LABEL_WHITE = '#0f172a';
export const FLAG_BTN_BORDER = 'rgba(15, 23, 42, 0.55)';
export const FLAG_BTN_BORDER_ACTIVE = GOLD_COLOR;
export const FLAG_BTN_BORDER_W = 3;
/** Scale applied to a button whose flag is currently in that position. */
export const FLAG_BTN_ACTIVE_SCALE = 0.94;
export const FLAG_SIDE_LABEL = { blue: '청기', white: '백기' } as const;
export const FLAG_BTN_KEYS = {
  blue: { UP: 'Q', DOWN: 'A' },
  white: { UP: 'P', DOWN: 'L' },
} as const;

// Bottom banners
export const OUTCOME_SUCCESS_TEXT = '성공!';
export const OUTCOME_FAIL_TEXT = '실패!';
export const OUTCOME_FONT_SIZE = 56;
export const OUTCOME_SUCCESS_COLOR = '#4ade80';
export const OUTCOME_FAIL_COLOR = '#f87171';
export const OUTCOME_BOTTOM_OFFSET = 56;
/** The banner pops in from this scale down to 1 over OUTCOME_POP_MS. */
export const OUTCOME_POP_SCALE = 1.6;
export const OUTCOME_POP_MS = 160;
export const LEVELUP_TEXT_PREFIX = 'LEVEL ';
export const LEVELUP_FONT_SIZE = 40;
export const LEVELUP_COLOR = GOLD_COLOR;
export const LEVELUP_BANNER_MS = 1400;
export const LEVELUP_ICON_SIZE = 36;

// ───────────────────────────────────────────────────────────────────────────
// Title screen
// ───────────────────────────────────────────────────────────────────────────
export const TITLE_TEXT_BLUE = '청기';
export const TITLE_TEXT_WHITE = '백기';
export const TITLE_FONT_SIZE = 64;
export const TITLE_CENTER_Y = 108;
export const TITLE_BLUE_COLOR = '#3b82f6';
export const TITLE_WHITE_COLOR = '#ffffff';
export const TITLE_TAGLINE = '명령을 잘 듣고 깃발을 들어라!';
export const TITLE_TAGLINE_SIZE = 18;
export const TITLE_TAGLINE_DY = 52;
export const TITLE_BEST_PREFIX = 'BEST ';
export const TITLE_BEST_SIZE = 18;
export const TITLE_BEST_DY = 82;
export const TITLE_BEST_ICON_SIZE = 22;
export const START_PROMPT = '화면을 누르거나 SPACE 로 시작';
export const START_PROMPT_SIZE = 22;
export const START_PROMPT_BOTTOM_OFFSET = 64;
export const START_HINT = '청기 Q·A  /  백기 P·L  /  도움말 F1';
export const START_HINT_SIZE = 14;
export const START_HINT_BOTTOM_OFFSET = 34;
/** Blink period of the "press to start" prompts. */
export const PROMPT_BLINK_PERIOD_S = 1.2;
export const PROMPT_BLINK_MIN_ALPHA = 0.45;
/** Title-screen demo: seconds each flag pose is held. */
export const DEMO_STEP_S = 0.75;

// ───────────────────────────────────────────────────────────────────────────
// Overlays
// ───────────────────────────────────────────────────────────────────────────
export const OVERLAY_BG = 'rgba(2, 6, 23, 0.78)';
export const OVERLAY_HINT_BOTTOM_OFFSET = 44;
export const OVERLAY_HINT_SIZE = 18;
export const OVERLAY_HINT_ICON_SIZE = 24;
/** Gap kept between an overlay's text block / bottom hint and the score panel. */
export const OVERLAY_PANEL_GAP = 28;

// Help — nearly opaque: it is pure text and must not fight the scene behind it.
export const HELP_OVERLAY_BG = 'rgba(2, 6, 23, 0.94)';
export const HELP_TITLE = '도움말';
export const HELP_TITLE_SIZE = 32;
export const HELP_TITLE_Y_RATIO = 0.12;
export const HELP_LINE_SIZE = 18;
export const HELP_LINE_GAP = 30;
export const HELP_SECTION_GAP = 20;
export const HELP_KEY_COLOR = ACCENT_COLOR;
export const HELP_KEY_GAP = 14;
export const HELP_SIDE_PAD = 24;
export const HELP_RULES: ReadonlyArray<string> = [
  '음성과 자막의 명령대로 깃발을 움직이세요.',
  '시간이 끝나는 순간의 깃발 자세로 판정합니다.',
  '"~하지 마" 는 그 깃발을 그대로 두라는 뜻!',
  '연속 성공(콤보)할수록 점수가 더 붙습니다.',
];
export const HELP_KEY_LINES: ReadonlyArray<readonly [string, string]> = [
  ['Q / A', '청기 올림 / 내림'],
  ['P / L', '백기 올림 / 내림'],
  ['SPACE', '시작 / 다시 시작'],
  ['ESC', '일시 정지'],
  ['M', '소리 켜기 / 끄기'],
  ['F1', '도움말'],
];
export const HELP_HINT = '아무 곳이나 누르면 닫힙니다';

// Pause
export const PAUSE_TITLE = '일시 정지';
export const PAUSE_TITLE_SIZE = 44;
export const PAUSE_TITLE_Y_RATIO = 0.2;
export const PAUSE_TITLE_COLOR = GOLD_COLOR;
export const PAUSE_HINT = '화면을 누르거나 ESC 로 이어하기';

// Game over
export const GAMEOVER_TITLE = 'GAME OVER';
export const GAMEOVER_TITLE_SIZE = 52;
export const GAMEOVER_TITLE_Y_RATIO = 0.13;
export const GAMEOVER_TITLE_COLOR = '#f87171';
export const GAMEOVER_RECORD_TEXT = '최고 기록 갱신!';
export const GAMEOVER_RECORD_SIZE = 22;
export const GAMEOVER_RECORD_DY = 46;
export const GAMEOVER_RECORD_ICON_SIZE = 26;
export const GAMEOVER_SCORE_SIZE = 44;
export const GAMEOVER_SCORE_DY = 92;
export const GAMEOVER_STATS_SIZE = 17;
export const GAMEOVER_STATS_DY = 132;
export const GAMEOVER_STATS_COMBO_LABEL = '최대 콤보 ';
export const GAMEOVER_HINT = '화면을 누르거나 SPACE 로 다시 시작';
/** Restart input is ignored for this long after game over so a frantic last
 *  tap on a flag button doesn't instantly skip the result screen. */
export const GAMEOVER_INPUT_LOCK_MS = 900;

// High scores
export const HIGHSCORE_TOP_N = 10;
export const HIGHSCORE_TITLE = '최고 점수';
export const HIGHSCORE_TITLE_SIZE = 20;
export const HIGHSCORE_TITLE_GAP = 10;
export const HIGHSCORE_TITLE_ICON_SIZE = 22;
export const HIGHSCORE_LINE_SIZE = 16;
export const HIGHSCORE_LINE_GAP = 22;
export const HIGHSCORE_PANEL_W = 320;
export const HIGHSCORE_PANEL_PAD_X = 16;
export const HIGHSCORE_PANEL_PAD_Y = 14;
/** Right edge of the score column, offset from the panel center line. */
export const HIGHSCORE_SCORE_COL_DX = 30;
export const HIGHSCORE_RANK_COLOR = GOLD_COLOR;
export const HIGHSCORE_SCORE_COLOR = '#f8fafc';
export const HIGHSCORE_DATE_COLOR = '#94a3b8';
/** Background stripe for the row the player just set. */
export const HIGHSCORE_NEW_ROW_BG = 'rgba(253, 224, 71, 0.22)';
export const HIGHSCORE_EMPTY_TEXT = '아직 기록이 없습니다';

// ───────────────────────────────────────────────────────────────────────────
// Gameplay tuning
// ───────────────────────────────────────────────────────────────────────────
export const INITIAL_LIVES = 3;
export const SCORE_PER_ROUND = 100;
export const SCORE_PER_COMBO = 20;
export const JUDGE_HOLD_MS = 700;
/** "준비…" lead-in before the first command of a game. */
export const READY_MS = 1000;
/** A new level starts every this many rounds. */
export const ROUNDS_PER_LEVEL = 5;

// Difficulty curve — the timer runs concurrently with TTS, so the budget
// has to cover both the speech and the player's reaction window.
export const INITIAL_TIME_LIMIT_MS = 3200;
export const FINAL_TIME_LIMIT_MS = 1600;
export const INITIAL_NEGATION_PROB = 0.0;
export const FINAL_NEGATION_PROB = 0.4;
export const INITIAL_COMPOUND_PROB = 0.0;
export const FINAL_COMPOUND_PROB = 0.6;
export const INITIAL_BOTH_PROB = 0.1;
export const FINAL_BOTH_PROB = 0.25;
export const ROUNDS_TO_MAX = 15;

// Key bindings (KeyboardEvent.code → flag mutation)
export const KEY_BINDINGS: Record<string, KeyBinding> = {
  KeyQ: { side: 'blue',  pos: 'UP'   },
  KeyA: { side: 'blue',  pos: 'DOWN' },
  KeyP: { side: 'white', pos: 'UP'   },
  KeyL: { side: 'white', pos: 'DOWN' },
};
export const KEY_HELP = 'F1';
export const KEY_PAUSE = 'Escape';
export const KEY_MUTE = 'KeyM';
export const KEYS_START: ReadonlyArray<string> = ['Space', 'Enter'];

// ───────────────────────────────────────────────────────────────────────────
// Audio
// ───────────────────────────────────────────────────────────────────────────
// TTS
export const TTS_LANG = 'ko-KR';
export const TTS_RATE = 1.05;
export const TTS_RATE_MIN = 1.0;
export const TTS_RATE_MAX = 1.8;
export const TTS_PITCH = 1.1;
export const TTS_FEMALE_HINTS = ['female', 'yuna', 'sora', 'heami', 'sun-hi', '여성'];

// Web Audio mix levels (0‥1). The BGM sits well under the spoken command.
export const SFX_VOLUME = 0.7;
export const BGM_VOLUME = 0.2;
/** BGM level while paused / on the result screen. */
export const BGM_DUCKED_VOLUME = 0.07;
/** Seconds for BGM volume changes to glide (avoids zipper clicks). */
export const BGM_FADE_S = 0.25;
/** Haptic pulse on a failed round (ms); ignored where unsupported. */
export const FAIL_VIBRATE_MS = 120;

export const SETTINGS_STORAGE_KEY = 'flaggame.settings';

// ───────────────────────────────────────────────────────────────────────────
// Effects
// ───────────────────────────────────────────────────────────────────────────
// Confetti burst (success)
export const PARTICLE_COUNT = 36;
export const PARTICLE_SPEED_MIN = 120;
export const PARTICLE_SPEED_MAX = 340;
export const PARTICLE_GRAVITY = 600;
export const PARTICLE_LIFE_MS = 800;
export const PARTICLE_SIZE = 7;
export const PARTICLE_SPIN_MAX = 12;
export const PARTICLE_COLORS = ['#3b82f6', '#f8fafc', '#fde047', '#4ade80', '#fb7185'];
/** Burst origin offset from the character anchor (chest area). */
export const PARTICLE_ORIGIN_DY = -30;

// Floating "+score" popup
export const POPUP_LIFE_MS = 900;
export const POPUP_RISE = 70;
export const POPUP_FONT_SIZE = 30;
export const POPUP_COLOR = GOLD_COLOR;
export const POPUP_ORIGIN_DY = -150;

// Screen shake + red flash (fail)
export const SHAKE_DURATION_MS = 260;
export const SHAKE_INTENSITY = 9;
export const FAIL_FLASH_MS = 320;
export const FAIL_FLASH_COLOR = '239, 68, 68';
export const FAIL_FLASH_ALPHA = 0.35;

// ───────────────────────────────────────────────────────────────────────────
// Character geometry — coordinates are RELATIVE to the character origin
// (roughly the chest). The layout places the origin so raised flags clear
// the HUD and the feet stay above the bottom banner.
// ───────────────────────────────────────────────────────────────────────────
export const CHARACTER_ORIGIN_Y_RATIO = 0.62;
/** Clearance kept between the timer bar and the top of a raised flag. */
export const CHARACTER_TOP_MARGIN = 14;

export const SKIN_COLOR = '#ffe4d2';
export const SKIN_SHADE = '#f6c4a6';
export const BODY_COLOR = '#f8fafc';
export const BODY_SHADE = '#dbe4f0';
export const SKIRT_COLOR = '#1e3a8a';
export const SOCK_COLOR = '#ffffff';
export const SHOE_COLOR = '#6b3a2a';
export const POLE_COLOR = '#a16207';
export const POLE_KNOB_COLOR = GOLD_COLOR;
export const BLUE_FLAG_COLOR = '#2563eb';
export const WHITE_FLAG_COLOR = '#f8fafc';
export const FLAG_OUTLINE = '#1e293b';
export const CHARACTER_OUTLINE = '#4a3040';
export const CHARACTER_OUTLINE_W = 1.6;

export const HEAD_DY = -74;
export const HEAD_RX = 44;
export const HEAD_RY = 42;
export const BODY_W = 46;
export const BODY_H = 56;
export const BODY_TOP_DY = -34;
/** How much narrower the waist is than the shoulders (each side). */
export const BODY_TAPER = 5;
export const SKIRT_H = 30;
export const SKIRT_FLARE = 15;
export const LEG_W = 10;
export const LEG_H = 30;
export const LEG_DX = 10;
export const SHOE_W = 18;
export const SHOE_H = 9;
export const SHADOW_RX = 58;
export const SHADOW_RY = 11;
export const SHADOW_COLOR = 'rgba(15, 23, 42, 0.28)';
/** Distance from the origin down to the soles (shadow center). */
export const FEET_DY = BODY_TOP_DY + BODY_H + SKIRT_H + LEG_H + SHOE_H;

export const SHOULDER_DX = 23;
export const SHOULDER_DY = -24;
export const ARM_LENGTH = 88;
export const ARM_WIDTH = 9;
export const HAND_RADIUS = 7;
export const POLE_LENGTH = 150;
export const POLE_WIDTH = 5;
/** Portion of the pole that sticks out below the fist. */
export const POLE_GRIP = 14;
export const POLE_KNOB_RADIUS = 4.5;
export const FLAG_W = 78;
export const FLAG_H = 52;

// Arm elevation in degrees above horizontal (negative = below).
export const ARM_ELEV_UP_DEG = 62;
export const ARM_ELEV_MIDDLE_DEG = -4;
export const ARM_ELEV_DOWN_DEG = -28;
/** Highest point a flag can reach above the origin (arm fully up). */
export const CHARACTER_REACH_UP =
  -SHOULDER_DY + ARM_LENGTH * Math.sin((ARM_ELEV_UP_DEG * Math.PI) / 180) + POLE_LENGTH;

// Arm spring (slightly under-damped so the flag overshoots and settles).
export const ARM_SPRING_STIFFNESS = 520;
export const ARM_SPRING_DAMPING = 30;
/** Integration sub-step ceiling; keeps the spring stable on long frames. */
export const ARM_SPRING_MAX_STEP_S = 1 / 120;
/** Extra flag-wave amplitude per deg/s of arm speed (cloth reacts to motion). */
export const FLAG_WAVE_SPEED_GAIN = 0.02;
export const FLAG_WAVE_AMPL_MAX = 14;

// Face / hair
export const HAIR_COLOR = '#ff9ec4';
export const HAIR_HIGHLIGHT = '#ffd3e4';
export const EYE_WHITE = '#ffffff';
export const EYE_IRIS = '#3b82f6';
export const EYE_PUPIL = '#1e2a5a';
export const EYE_HIGHLIGHT = '#f0f9ff';
export const BROW_COLOR = '#c2557f';
export const BLUSH_COLOR = 'rgba(255, 120, 150, 0.45)';
export const MOUTH_COLOR = '#e0526e';
export const COLLAR_COLOR = '#1e3a8a';
export const HAIR_SHADE = '#f06a9b';
export const HAIR_OUTLINE = '#b8436f';
export const EYE_IRIS_DARK = '#1e3a8a';
export const EYE_IRIS_GLOW = 'rgba(165, 243, 252, 0.75)';
export const LASH_COLOR = '#3b2434';
export const MOUTH_INNER_COLOR = '#ff9aa8';
export const TEAR_COLOR = '#7dd3fc';
export const RIBBON_COLOR = '#ef4444';
export const RIBBON_SHADE = '#b91c1c';
export const COLLAR_STRIPE_COLOR = '#f8fafc';
export const SKIRT_PLEAT_COLOR = '#172554';
export const SKIRT_PLEATS = 5;

// Face layout, relative to the head center. Chibi rules of thumb: features
// sit low on the face and the eyes are about a third of the head height.
export const EYE_DX = 18;
export const EYE_DY = 11;
export const EYE_RX = 10;
export const EYE_RY = 13;
export const BROW_DY = -14;
export const BLUSH_DX = 28;
export const BLUSH_DY = 22;
export const MOUTH_DY = 27;

// Twin tails
export const TAIL_LENGTH = 100;
export const TAIL_WIDTH = 34;
export const TAIL_SWAY_AMPL = 5;
export const TAIL_SWAY_SPEED = 1.7;

// Idle animation (breath/bob)
export const IDLE_BOB_AMPL = 3;
export const IDLE_BOB_PERIOD_S = 1.8;
export const BLINK_PERIOD_S = 4.0;
export const BLINK_DURATION_S = 0.14;
/** Happy hop height on a successful round. */
export const HAPPY_HOP_AMPL = 14;

// Flag wave
export const FLAG_WAVE_SEGMENTS = 8;
export const FLAG_WAVE_AMPL = 4.5;
export const FLAG_WAVE_FREQ = 2.6;
export const FLAG_WAVE_SPEED = 5.4;
export const FLAG_FOLD_LINES = 3;
export const FLAG_FOLD_COLOR = 'rgba(15, 23, 42, 0.18)';
export const FLAG_WHITE_SHADE = 'rgba(15, 23, 42, 0.08)';
