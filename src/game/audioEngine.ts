export type SoundEffectKey =
  | 'unscrew'
  | 'plate_drop'
  | 'glass_break'
  | 'chest_fill'
  | 'chest_complete'
  | 'booster_hammer'
  | 'booster_magnet'
  | 'booster_shuffle'
  | 'ice_crack'
  | 'victory'
  | 'out_of_moves'
  | 'button_click'
  | 'voice_1'
  | 'voice_2'
  | 'voice_3'
  | 'voice_4'
  | 'voice_5'
  | 'voice_6';

const AUDIO_FILE_MAP: Record<SoundEffectKey, string> = {
  unscrew: '/assets/10_audio_18/unscrew.mp3',
  plate_drop: '/assets/10_audio_18/plate_drop.mp3',
  glass_break: '/assets/10_audio_18/glass_break.mp3',
  chest_fill: '/assets/10_audio_18/chest_fill.mp3',
  chest_complete: '/assets/10_audio_18/chest_complete.mp3',
  booster_hammer: '/assets/10_audio_18/booster_hammer.mp3',
  booster_magnet: '/assets/10_audio_18/booster_magnet.mp3',
  booster_shuffle: '/assets/10_audio_18/booster_shuffle.mp3',
  ice_crack: '/assets/10_audio_18/ice_crack.mp3',
  victory: '/assets/10_audio_18/victory.mp3',
  out_of_moves: '/assets/10_audio_18/out_of_moves.mp3',
  button_click: '/assets/10_audio_18/button_click.mp3',
  voice_1: '/assets/10_audio_18/voice_1.mp3',
  voice_2: '/assets/10_audio_18/voice_2.mp3',
  voice_3: '/assets/10_audio_18/voice_3.mp3',
  voice_4: '/assets/10_audio_18/voice_4.mp3',
  voice_5: '/assets/10_audio_18/voice_5.mp3',
  voice_6: '/assets/10_audio_18/voice_6.mp3',
};

/**
 * Pooled zero-lag 18-file MP3 audio engine with rich procedural Web Audio API fallback
 * when external MP3 pack files are not present in /assets/10_audio_18/.
 */
class RoyalAudioEngine {
  private ctx: AudioContext | null = null;
  private muted = false;
  private pools = new Map<SoundEffectKey, HTMLAudioElement[]>();
  private availableMp3 = new Set<SoundEffectKey>();
  private poolCursor = new Map<SoundEffectKey, number>();
  private initialized = false;

  public init(): void {
    if (this.initialized || typeof window === 'undefined') return;
    this.initialized = true;

    // Probe MP3 pack files gently via HEAD only once (using first file as indicator)
    fetch(AUDIO_FILE_MAP.unscrew, { method: 'HEAD' })
      .then((res) => {
        if (!res.ok) return;
        const contentType = res.headers.get('content-type') ?? '';
        if (!contentType.includes('audio') && !contentType.includes('mpeg')) return;
        (Object.keys(AUDIO_FILE_MAP) as SoundEffectKey[]).forEach((key) => {
          const pool: HTMLAudioElement[] = [];
          const poolSize = key === 'unscrew' || key === 'chest_fill' ? 4 : 2;
          for (let i = 0; i < poolSize; i++) {
            const el = new Audio(AUDIO_FILE_MAP[key]);
            el.preload = 'auto';
            pool.push(el);
          }
          this.pools.set(key, pool);
          this.availableMp3.add(key);
        });
      })
      .catch(() => {
        // Fallback procedural Web Audio API active
      });
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
  }

  public isMuted(): boolean {
    return this.muted;
  }

  private ensureAudioContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!Ctx) return null;
      this.ctx = new Ctx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public play(key: SoundEffectKey): void {
    if (this.muted) return;

    if (this.availableMp3.has(key)) {
      const pool = this.pools.get(key);
      if (pool && pool.length > 0) {
        const idx = (this.poolCursor.get(key) ?? 0) % pool.length;
        this.poolCursor.set(key, idx + 1);
        const audio = pool[idx];
        audio.currentTime = 0;
        audio.play().catch(() => {});
        return;
      }
    }

    this.playSynthesized(key);
  }

  private playTone(
    freqStart: number,
    freqEnd: number,
    duration: number,
    type: OscillatorType,
    volume: number,
    delay: number = 0
  ): void {
    const ctx = this.ensureAudioContext();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    if (freqEnd !== freqStart) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(30, freqEnd), now + duration);
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  private playSynthesized(key: SoundEffectKey): void {
    const jitter = 0.96 + Math.random() * 0.08;
    switch (key) {
      case 'unscrew':
        this.playTone(540 * jitter, 880 * jitter, 0.08, 'triangle', 0.12, 0);
        this.playTone(880 * jitter, 1180 * jitter, 0.09, 'sine', 0.09, 0.045);
        break;
      case 'plate_drop':
        this.playTone(220 * jitter, 92, 0.18, 'sine', 0.16, 0);
        this.playTone(460 * jitter, 260, 0.12, 'triangle', 0.08, 0.03);
        break;
      case 'glass_break':
        this.playTone(1320, 620, 0.14, 'sine', 0.12, 0);
        this.playTone(1860, 940, 0.16, 'triangle', 0.1, 0.03);
        this.playTone(2400, 1100, 0.11, 'sine', 0.08, 0.06);
        break;
      case 'chest_fill':
        this.playTone(587 * jitter, 784 * jitter, 0.12, 'sine', 0.12, 0);
        break;
      case 'chest_complete':
        // Egyptian golden harmonic chord
        this.playTone(523.25, 523.25, 0.18, 'triangle', 0.13, 0);
        this.playTone(659.25, 659.25, 0.2, 'triangle', 0.13, 0.06);
        this.playTone(783.99, 1046.5, 0.28, 'sine', 0.15, 0.12);
        break;
      case 'booster_hammer':
        this.playTone(170, 52, 0.22, 'sawtooth', 0.14, 0);
        this.playTone(980, 420, 0.18, 'triangle', 0.11, 0.04);
        break;
      case 'booster_magnet':
        this.playTone(340, 960, 0.24, 'sine', 0.13, 0);
        this.playTone(520, 1280, 0.26, 'triangle', 0.1, 0.06);
        break;
      case 'booster_shuffle':
        this.playTone(440, 660, 0.09, 'triangle', 0.1, 0);
        this.playTone(587, 880, 0.09, 'triangle', 0.1, 0.07);
        this.playTone(740, 1100, 0.14, 'sine', 0.11, 0.14);
        break;
      case 'ice_crack':
        this.playTone(1650 * jitter, 1120 * jitter, 0.09, 'sine', 0.1, 0);
        this.playTone(2240 * jitter, 1480 * jitter, 0.08, 'triangle', 0.08, 0.025);
        break;
      case 'victory':
        [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, idx) => {
          this.playTone(f, f * 1.01, 0.28, 'triangle', 0.14, idx * 0.085);
        });
        break;
      case 'out_of_moves':
        this.playTone(349.23, 293.66, 0.24, 'triangle', 0.13, 0);
        this.playTone(293.66, 220, 0.34, 'sine', 0.14, 0.2);
        break;
      case 'button_click':
        this.playTone(620, 740, 0.045, 'sine', 0.08, 0);
        break;
      case 'voice_1':
      case 'voice_2':
      case 'voice_3':
      case 'voice_4':
      case 'voice_5':
      case 'voice_6': {
        const tier = Number(key.replace('voice_', ''));
        const baseFreq = 440 + tier * 68;
        this.playTone(baseFreq, baseFreq * 1.25, 0.14, 'triangle', 0.13, 0);
        this.playTone(baseFreq * 1.25, baseFreq * 1.5, 0.2, 'sine', 0.14, 0.07);
        if (tier >= 4) {
          this.playTone(baseFreq * 1.5, baseFreq * 2, 0.26, 'sine', 0.12, 0.14);
        }
        break;
      }
    }
  }
}

export const audioEngine = new RoyalAudioEngine();
