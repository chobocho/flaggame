export type FlagPos = 'UP' | 'MIDDLE' | 'DOWN';
export type FlagSide = 'blue' | 'white';

export interface FlagsState {
  blue: FlagPos;
  white: FlagPos;
}

export interface Command {
  text: string;
  target: FlagsState;
}

export interface KeyBinding {
  side: FlagSide;
  pos: FlagPos;
}

export type Outcome = 'SUCCESS' | 'FAIL';

export interface DifficultyParams {
  /** Probability that any single clause is phrased as a negation. */
  negationProb: number;
  /** Probability that the command has two clauses instead of one. */
  compoundProb: number;
  /** Probability that the command targets both flags at once ("둘다 …"). */
  bothProb: number;
  /** Milliseconds the player has to settle on the target state (runs while the command is spoken). */
  timeLimitMs: number;
  /** SpeechSynthesisUtterance.rate — scales with round to accelerate command speech. */
  ttsRate: number;
}

/** Things the state machine announces; the engine maps them to sound,
 *  particles, haptics and persistence so the rules stay presentation-free. */
export type GameEvent =
  | { type: 'ready' }
  | { type: 'go' }
  | { type: 'flag'; side: FlagSide; pos: FlagPos }
  | { type: 'success'; gain: number; combo: number }
  | { type: 'fail'; livesLeft: number }
  | { type: 'levelUp'; level: number }
  | { type: 'gameOver'; score: number };
