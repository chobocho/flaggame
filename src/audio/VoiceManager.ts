import { TTS_LANG, TTS_RATE, TTS_PITCH, TTS_FEMALE_HINTS } from '../constants';

/**
 * Wraps window.speechSynthesis. Picks a Korean (ko-KR) voice, preferring
 * voices whose name suggests a female speaker. The game never waits on
 * speech (the round timer runs in parallel and the command is always shown
 * as a subtitle), so a missing voice pack or a muted game is harmless.
 */
export class VoiceManager {
  private voice: SpeechSynthesisVoice | null = null;
  private readonly synth: SpeechSynthesis | null;
  private muted = false;

  constructor() {
    this.synth = typeof window !== 'undefined' && 'speechSynthesis' in window
      ? window.speechSynthesis
      : null;
    if (this.synth) {
      this.refreshVoice();
      // voiceschanged fires asynchronously on most browsers; re-pick when it does.
      this.synth.addEventListener?.('voiceschanged', () => this.refreshVoice());
    }
  }

  private refreshVoice(): void {
    if (!this.synth) return;
    const korean = this.synth.getVoices().filter(v => v.lang?.toLowerCase().startsWith('ko'));
    const female = korean.find(v => {
      const name = v.name.toLowerCase();
      return TTS_FEMALE_HINTS.some(h => name.includes(h));
    });
    this.voice = female ?? korean[0] ?? null;
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
    if (muted) this.cancel();
  }

  /** Speak text at an optional rate (defaults to TTS_RATE). Fire-and-forget. */
  speak(text: string, rate: number = TTS_RATE): void {
    if (!this.synth || this.muted) return;
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = TTS_LANG;
    utter.rate = rate;
    utter.pitch = TTS_PITCH;
    if (this.voice) utter.voice = this.voice;
    try {
      this.synth.cancel();
      this.synth.speak(utter);
    } catch {
      // Speech is best-effort; the subtitle carries the command regardless.
    }
  }

  cancel(): void {
    this.synth?.cancel();
  }

  pause(): void {
    this.synth?.pause();
  }

  resume(): void {
    this.synth?.resume();
  }
}
