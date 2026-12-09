import { KEY_BINDINGS, KEY_HELP, KEY_MUTE, KEY_PAUSE } from '../constants';
import type { FlagSide, FlagPos } from '../types';

export interface InputHandlers {
  /** Called for every other keydown — used to start / restart / close help. */
  onAnyKey: (code: string) => void;
  /** Called when a Q/A/P/L binding fires. */
  onFlagKey: (side: FlagSide, pos: FlagPos) => void;
  onHelpToggle: () => void;
  onPauseToggle: () => void;
  onMuteToggle: () => void;
}

export class InputManager {
  private readonly listener: (e: KeyboardEvent) => void;

  constructor(private readonly handlers: InputHandlers) {
    this.listener = (e: KeyboardEvent) => {
      // Held keys auto-repeat; a flag only needs the initial press, and
      // repeating toggles (pause/mute/help) would flicker.
      if (e.repeat) return;
      switch (e.code) {
        case KEY_HELP:
          e.preventDefault(); // F1 would otherwise open the browser help
          this.handlers.onHelpToggle();
          return;
        case KEY_PAUSE:
          e.preventDefault();
          this.handlers.onPauseToggle();
          return;
        case KEY_MUTE:
          this.handlers.onMuteToggle();
          return;
      }
      if (e.code === 'Space') e.preventDefault(); // no page scroll
      this.handlers.onAnyKey(e.code);
      const binding = KEY_BINDINGS[e.code];
      if (binding) this.handlers.onFlagKey(binding.side, binding.pos);
    };
    window.addEventListener('keydown', this.listener);
  }

  dispose(): void {
    window.removeEventListener('keydown', this.listener);
  }
}
