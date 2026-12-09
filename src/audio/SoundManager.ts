import { BGM_DUCKED_VOLUME, BGM_FADE_S, BGM_VOLUME, SFX_VOLUME } from '../constants';
// All audio comes from the gamemaker synth (see scripts/make_assets.py). The
// build inlines it as base64 so the release stays a single index.html.
import bgmFieldUrl from '../assets/bgm_field.wav';
import sfxClickUrl from '../assets/sfx_click.wav';
import sfxFailUrl from '../assets/sfx_fail.wav';
import sfxFlagUrl from '../assets/sfx_flag.wav';
import sfxGameoverUrl from '../assets/sfx_gameover.wav';
import sfxGoUrl from '../assets/sfx_go.wav';
import sfxLevelupUrl from '../assets/sfx_levelup.wav';
import sfxRecordUrl from '../assets/sfx_record.wav';
import sfxSuccessUrl from '../assets/sfx_success.wav';
import sfxTickUrl from '../assets/sfx_tick.wav';

const SFX_URLS = {
  click: sfxClickUrl,
  flag: sfxFlagUrl,
  success: sfxSuccessUrl,
  fail: sfxFailUrl,
  tick: sfxTickUrl,
  go: sfxGoUrl,
  levelup: sfxLevelupUrl,
  gameover: sfxGameoverUrl,
  record: sfxRecordUrl,
} as const;

export type SfxName = keyof typeof SFX_URLS;

/** Decode a `data:*;base64,…` URI into raw bytes without fetch(), so the
 *  single-file release also works from file:// and under restrictive CSPs. */
export function dataUriToBuffer(uri: string): ArrayBuffer {
  const comma = uri.indexOf(',');
  const binary = atob(uri.slice(comma + 1));
  const len = binary.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) bytes[i] = binary.charCodeAt(i);
  return bytes.buffer;
}

/** Bytes of an imported asset: a data URI in the production build (every
 *  asset is inlined, see vite.config.ts) or a served URL under `vite dev`. */
async function loadBytes(url: string): Promise<ArrayBuffer> {
  if (url.startsWith('data:')) return dataUriToBuffer(url);
  return (await fetch(url)).arrayBuffer();
}

type AudioContextCtor = typeof AudioContext;

function audioContextCtor(): AudioContextCtor | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as { AudioContext?: AudioContextCtor; webkitAudioContext?: AudioContextCtor };
  return w.AudioContext ?? w.webkitAudioContext ?? null;
}

/**
 * Web Audio mixer: one-shot sound effects plus a seamlessly looping BGM.
 *
 *   sfx sources ─→ sfxGain ─┐
 *                           ├─→ master (mute) ─→ destination
 *   bgm source  ─→ bgmGain ─┘
 *
 * Browsers only allow audio after a user gesture, so nothing is created
 * until `unlock()` — call it from the first key/pointer handler. Buffers are
 * decoded once and reused; `play()` before decoding finishes is a no-op.
 */
export class SoundManager {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private bgmGain: GainNode | null = null;
  private readonly sfx = new Map<SfxName, AudioBuffer>();
  private bgmBuffer: AudioBuffer | null = null;
  private bgmSource: AudioBufferSourceNode | null = null;
  private bgmWanted = false;
  private bgmDucked = false;

  constructor(private muted: boolean) {}

  /** Create/resume the AudioContext. Must run inside a user gesture. */
  unlock(): void {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') void this.ctx.resume();
      return;
    }
    const Ctor = audioContextCtor();
    if (!Ctor) return;
    let ctx: AudioContext;
    try {
      ctx = new Ctor();
    } catch {
      return; // audio hardware unavailable — the game stays silent
    }
    this.ctx = ctx;
    this.master = ctx.createGain();
    this.master.gain.value = this.muted ? 0 : 1;
    this.master.connect(ctx.destination);
    this.sfxGain = ctx.createGain();
    this.sfxGain.gain.value = SFX_VOLUME;
    this.sfxGain.connect(this.master);
    this.bgmGain = ctx.createGain();
    this.bgmGain.gain.value = this.bgmLevel();
    this.bgmGain.connect(this.master);
    if (ctx.state === 'suspended') void ctx.resume();
    this.decodeAll(ctx);
  }

  private decodeAll(ctx: AudioContext): void {
    for (const name of Object.keys(SFX_URLS) as SfxName[]) {
      void this.decode(ctx, SFX_URLS[name]).then(buf => {
        if (buf) this.sfx.set(name, buf);
      });
    }
    void this.decode(ctx, bgmFieldUrl).then(buf => {
      this.bgmBuffer = buf;
      if (this.bgmWanted) this.startBgm();
    });
  }

  /** Resolves null on any failure — a missing sound must never break the game.
   *  Uses the callback form of decodeAudioData (the only one older Safari has). */
  private async decode(ctx: AudioContext, url: string): Promise<AudioBuffer | null> {
    try {
      const bytes = await loadBytes(url);
      return await new Promise<AudioBuffer | null>(resolve => {
        void ctx.decodeAudioData(bytes, buf => resolve(buf), () => resolve(null));
      });
    } catch {
      return null;
    }
  }

  play(name: SfxName): void {
    const buf = this.sfx.get(name);
    if (!this.ctx || !this.sfxGain || !buf || this.muted) return;
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    src.connect(this.sfxGain);
    src.start();
  }

  /** Start the looping BGM (idempotent; deferred until decoded/unlocked). */
  startBgm(): void {
    this.bgmWanted = true;
    if (!this.ctx || !this.bgmGain || !this.bgmBuffer || this.bgmSource) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.bgmBuffer;
    src.loop = true; // the gamemaker loop is 8 exact bars with no echo tail
    src.connect(this.bgmGain);
    src.start();
    this.bgmSource = src;
  }

  /** Lower the BGM (pause / result screen) or bring it back. */
  setBgmDucked(ducked: boolean): void {
    if (this.bgmDucked === ducked) return;
    this.bgmDucked = ducked;
    if (!this.ctx || !this.bgmGain) return;
    this.bgmGain.gain.setTargetAtTime(this.bgmLevel(), this.ctx.currentTime, BGM_FADE_S / 3);
  }

  private bgmLevel(): number {
    return this.bgmDucked ? BGM_DUCKED_VOLUME : BGM_VOLUME;
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
    if (!this.ctx || !this.master) return;
    this.master.gain.setTargetAtTime(muted ? 0 : 1, this.ctx.currentTime, BGM_FADE_S / 3);
  }

  /** Tab hidden → stop the audio clock entirely (saves battery on mobile). */
  suspend(): void {
    if (this.ctx?.state === 'running') void this.ctx.suspend();
  }

  resume(): void {
    if (this.ctx?.state === 'suspended') void this.ctx.resume();
  }

  dispose(): void {
    this.bgmSource?.stop();
    this.bgmSource = null;
    void this.ctx?.close();
    this.ctx = null;
  }
}
