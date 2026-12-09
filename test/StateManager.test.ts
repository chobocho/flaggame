import { describe, expect, it } from 'vitest';
import { StateManager, type Speaker } from '../src/engine/StateManager';
import type { Command, DifficultyParams, GameEvent } from '../src/types';
import {
  GAMEOVER_INPUT_LOCK_MS,
  INITIAL_LIVES,
  JUDGE_HOLD_MS,
  READY_MS,
  ROUNDS_PER_LEVEL,
  SCORE_PER_COMBO,
  SCORE_PER_ROUND,
} from '../src/constants';

const TIME_LIMIT_MS = 1000;
const PARAMS: DifficultyParams = {
  negationProb: 0,
  compoundProb: 0,
  bothProb: 0,
  timeLimitMs: TIME_LIMIT_MS,
  ttsRate: 1,
};
/** Every round asks for the same thing so tests can answer deterministically. */
const COMMAND: Command = { text: '청기 올려', target: { blue: 'UP', white: 'MIDDLE' } };

function setup() {
  const events: GameEvent[] = [];
  const spoken: string[] = [];
  const voice: Speaker = {
    speak: text => spoken.push(text),
    cancel: () => {},
    pause: () => {},
    resume: () => {},
  };
  const sm = new StateManager({
    generator: { next: () => COMMAND },
    voice,
    difficulty: () => PARAMS,
    onEvent: e => events.push(e),
  });
  const ms = (n: number) => sm.tick(n / 1000);
  /** Run READY → first WAITING. */
  const start = () => {
    sm.startRound();
    ms(READY_MS);
  };
  /** Play one full round (WAITING → JUDGING → next), answering right or wrong. */
  const playRound = (correct: boolean) => {
    if (correct) sm.setFlag('blue', 'UP');
    ms(TIME_LIMIT_MS);
    ms(JUDGE_HOLD_MS);
  };
  return { sm, events, spoken, ms, start, playRound };
}

const types = (events: GameEvent[]) => events.map(e => e.type);

describe('StateManager', () => {
  it('idles until started, then counts down READY before the first command', () => {
    const { sm, events, spoken, ms } = setup();
    ms(5000);
    expect(sm.state.phase).toBe('IDLE');

    sm.startRound();
    expect(sm.state.phase).toBe('READY');
    expect(spoken).toHaveLength(0);
    ms(READY_MS - 1);
    expect(sm.state.phase).toBe('READY');
    ms(1);
    expect(sm.state.phase).toBe('WAITING');
    expect(sm.state.command).toBe(COMMAND);
    expect(spoken).toEqual([COMMAND.text]);
    expect(types(events)).toEqual(['ready', 'go']);
  });

  it('accepts flag input only while WAITING and reports real changes once', () => {
    const { sm, events, start } = setup();
    sm.setFlag('blue', 'UP');
    expect(sm.state.flags.blue).toBe('MIDDLE');

    start();
    sm.setFlag('blue', 'UP');
    sm.setFlag('blue', 'UP'); // same pose again — no second event
    expect(sm.state.flags.blue).toBe('UP');
    expect(events.filter(e => e.type === 'flag')).toHaveLength(1);
  });

  it('scores a correct round with a growing combo bonus', () => {
    const { sm, events, start, playRound } = setup();
    start();
    playRound(true);
    expect(sm.state.score).toBe(SCORE_PER_ROUND + SCORE_PER_COMBO);
    playRound(true);
    expect(sm.state.score).toBe(2 * SCORE_PER_ROUND + 3 * SCORE_PER_COMBO);
    expect(sm.state.combo).toBe(2);
    expect(sm.state.maxCombo).toBe(2);
    expect(events).toContainEqual({ type: 'success', gain: SCORE_PER_ROUND + 2 * SCORE_PER_COMBO, combo: 2 });
  });

  it('resets flags to MIDDLE at the start of every round', () => {
    const { sm, start, playRound } = setup();
    start();
    playRound(true);
    expect(sm.state.phase).toBe('WAITING');
    expect(sm.state.flags).toEqual({ blue: 'MIDDLE', white: 'MIDDLE' });
  });

  it('a wrong round costs a life, breaks the combo but keeps maxCombo', () => {
    const { sm, start, playRound } = setup();
    start();
    playRound(true);
    playRound(false);
    expect(sm.state.lives).toBe(INITIAL_LIVES - 1);
    expect(sm.state.combo).toBe(0);
    expect(sm.state.maxCombo).toBe(1);
  });

  it('ends the game when lives run out and locks restart briefly', () => {
    const { sm, events, ms, start, playRound } = setup();
    start();
    for (let i = 0; i < INITIAL_LIVES; i++) playRound(false);
    expect(sm.state.phase).toBe('GAME_OVER');
    expect(events.at(-1)).toEqual({ type: 'gameOver', score: 0 });

    sm.restart(); // too early — still inside the input lock
    expect(sm.state.phase).toBe('GAME_OVER');
    ms(GAMEOVER_INPUT_LOCK_MS);
    sm.restart();
    expect(sm.state.phase).toBe('READY');
    expect(sm.state.lives).toBe(INITIAL_LIVES);
    expect(sm.state.score).toBe(0);
  });

  it('levels up every ROUNDS_PER_LEVEL rounds', () => {
    const { sm, events, start, playRound } = setup();
    start();
    for (let i = 0; i < ROUNDS_PER_LEVEL - 1; i++) playRound(true);
    expect(sm.state.level).toBe(1);
    playRound(true);
    expect(sm.state.level).toBe(2);
    expect(sm.state.levelUpMs).toBeGreaterThan(0);
    expect(events).toContainEqual({ type: 'levelUp', level: 2 });
  });

  it('freezes every timer while paused and ignores input', () => {
    const { sm, ms, start } = setup();
    start();
    sm.togglePause();
    expect(sm.state.paused).toBe(true);
    sm.setFlag('blue', 'UP');
    ms(TIME_LIMIT_MS * 10);
    expect(sm.state.phase).toBe('WAITING');
    expect(sm.state.timerMs).toBe(TIME_LIMIT_MS);
    expect(sm.state.flags.blue).toBe('MIDDLE');
    sm.togglePause();
    expect(sm.state.paused).toBe(false);
  });

  it('cannot be paused outside an active game', () => {
    const { sm } = setup();
    sm.togglePause();
    sm.setPaused(true);
    expect(sm.state.paused).toBe(false);
  });
});
