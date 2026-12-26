// Pure Web Audio API sound effects — lightweight, zero external MP3 dependencies.

const MUTE_KEY = "quannsoft_edugame_muted_v1";

let audioCtx: AudioContext | null = null;

function getCtx(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!audioCtx) {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    audioCtx = new AudioCtx();
  }
  if (audioCtx.state === "suspended") {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function isSoundMuted(): boolean {
  if (typeof window === "undefined") return false;
  return window.localStorage.getItem(MUTE_KEY) === "1";
}

export function setSoundMuted(muted: boolean): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(MUTE_KEY, muted ? "1" : "0");
}

function playTone(
  freq: number,
  duration: number,
  type: OscillatorType = "sine",
  volume = 0.14,
  delay = 0
) {
  if (isSoundMuted()) return;
  const ctx = getCtx();
  if (!ctx) return;

  const now = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);

  gain.gain.setValueAtTime(0.001, now);
  gain.gain.exponentialRampToValueAtTime(volume, now + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start(now);
  osc.stop(now + duration + 0.02);
}

export const sound = {
  click() {
    playTone(520, 0.06, "triangle", 0.08);
  },
  correct() {
    playTone(587.33, 0.11, "sine", 0.15, 0);
    playTone(880, 0.18, "sine", 0.16, 0.09);
  },
  wrong() {
    playTone(240, 0.14, "sawtooth", 0.1, 0);
    playTone(185, 0.22, "sawtooth", 0.1, 0.11);
  },
  chest() {
    playTone(523.25, 0.1, "triangle", 0.15, 0);
    playTone(659.25, 0.1, "triangle", 0.15, 0.08);
    playTone(783.99, 0.12, "triangle", 0.16, 0.16);
    playTone(1046.5, 0.24, "sine", 0.18, 0.25);
  },
  steal() {
    playTone(740, 0.09, "square", 0.09, 0);
    playTone(587.33, 0.09, "square", 0.09, 0.09);
    playTone(987.77, 0.2, "triangle", 0.14, 0.18);
  },
  shoot() {
    playTone(680, 0.06, "square", 0.05, 0);
  },
  victory() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => playTone(n, 0.22, "triangle", 0.15, idx * 0.11));
  },
  join() {
    playTone(440, 0.08, "sine", 0.1, 0);
    playTone(660, 0.12, "sine", 0.12, 0.07);
  },
};
