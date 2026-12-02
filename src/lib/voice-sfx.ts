const SFX_STORAGE_KEY = 'gametrust_voice_sfx_enabled';

let sharedAudioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctor =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  if (!sharedAudioCtx || sharedAudioCtx.state === 'closed') {
    sharedAudioCtx = new Ctor();
  }
  if (sharedAudioCtx.state === 'suspended') {
    void sharedAudioCtx.resume().catch(() => {});
  }
  return sharedAudioCtx;
}

export function getVoiceSfxEnabled(): boolean {
  if (typeof window === 'undefined') return true;
  try {
    const raw = window.localStorage.getItem(SFX_STORAGE_KEY);
    return raw === null ? true : raw === 'true';
  } catch {
    return true;
  }
}

export function setVoiceSfxEnabled(enabled: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(SFX_STORAGE_KEY, String(enabled));
  } catch {
    // ignore storage quota errors
  }
}

interface SynthNote {
  freq: number;
  start: number;
  duration: number;
  gain: number;
  type?: OscillatorType;
}

function playSequence(notes: SynthNote[]): void {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    const baseTime = ctx.currentTime + 0.01;
    for (const note of notes) {
      const osc = ctx.createOscillator();
      const gainNode = ctx.createGain();
      osc.type = note.type ?? 'sine';
      osc.frequency.setValueAtTime(note.freq, baseTime + note.start);

      gainNode.gain.setValueAtTime(0.0001, baseTime + note.start);
      gainNode.gain.exponentialRampToValueAtTime(note.gain, baseTime + note.start + 0.015);
      gainNode.gain.exponentialRampToValueAtTime(
        0.0001,
        baseTime + note.start + note.duration
      );

      osc.connect(gainNode);
      gainNode.connect(ctx.destination);
      osc.start(baseTime + note.start);
      osc.stop(baseTime + note.start + note.duration + 0.02);
    }
  } catch {
    // Web Audio API unavailable or blocked by autoplay policy
  }
}

/** Local user joined a voice channel */
export function playJoinSelfSfx(): void {
  playSequence([
    { freq: 523.25, start: 0, duration: 0.11, gain: 0.09, type: 'triangle' },
    { freq: 659.25, start: 0.085, duration: 0.16, gain: 0.1, type: 'triangle' },
  ]);
}

/** Local user left a voice channel */
export function playLeaveSelfSfx(): void {
  playSequence([
    { freq: 440, start: 0, duration: 0.1, gain: 0.085, type: 'triangle' },
    { freq: 329.63, start: 0.08, duration: 0.16, gain: 0.075, type: 'triangle' },
  ]);
}

/** Remote participant entered the active voice channel */
export function playPeerJoinedSfx(): void {
  playSequence([
    { freq: 587.33, start: 0, duration: 0.08, gain: 0.06, type: 'sine' },
    { freq: 783.99, start: 0.07, duration: 0.12, gain: 0.065, type: 'sine' },
  ]);
}

/** Remote participant left the active voice channel */
export function playPeerLeftSfx(): void {
  playSequence([
    { freq: 493.88, start: 0, duration: 0.08, gain: 0.055, type: 'sine' },
    { freq: 392.0, start: 0.07, duration: 0.12, gain: 0.05, type: 'sine' },
  ]);
}
