let audioCtx: AudioContext | null = null;
let muted = false;

function getCtx(): AudioContext | null {
  if (muted) return null;
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const AudioContextCtor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioContextCtor) return null;
    audioCtx = new AudioContextCtor();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => undefined);
  }
  return audioCtx;
}

export function isSoundMuted(): boolean {
  return muted;
}

export function setSoundMuted(next: boolean): void {
  muted = next;
  try {
    localStorage.setItem('risha_muted', next ? '1' : '0');
  } catch {
    // ignore storage errors
  }
}

export function loadSavedMute(): boolean {
  try {
    muted = localStorage.getItem('risha_muted') === '1';
  } catch {
    muted = false;
  }
  return muted;
}

function playTone(
  freq: number,
  duration: number,
  type: OscillatorType = 'sine',
  gainPeak = 0.08,
  delay = 0,
): void {
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + duration + 0.02);
}

export function sfxCorrectGuess(rank = 1): void {
  const base = rank === 1 ? 523.25 : 466.16;
  playTone(base, 0.14, 'triangle', 0.1, 0);
  playTone(base * 1.25, 0.14, 'triangle', 0.1, 0.09);
  playTone(base * 1.5, 0.28, 'sine', 0.11, 0.18);
}

export function sfxCloseGuess(): void {
  playTone(392, 0.11, 'sine', 0.07, 0);
  playTone(440, 0.14, 'sine', 0.07, 0.1);
}

export function sfxCoin(): void {
  playTone(880, 0.1, 'sine', 0.08, 0);
  playTone(1318.5, 0.22, 'sine', 0.08, 0.07);
}

export function sfxTick(): void {
  playTone(620, 0.05, 'triangle', 0.04, 0);
}

export function sfxRoundStart(): void {
  playTone(330, 0.14, 'triangle', 0.07, 0);
  playTone(493.88, 0.22, 'triangle', 0.08, 0.1);
}

export function sfxVictory(): void {
  playTone(523.25, 0.16, 'triangle', 0.09, 0);
  playTone(659.25, 0.16, 'triangle', 0.09, 0.12);
  playTone(783.99, 0.18, 'triangle', 0.1, 0.24);
  playTone(1046.5, 0.4, 'sine', 0.11, 0.36);
}
