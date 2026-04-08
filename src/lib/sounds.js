/**
 * Melius Sound Effects — UI feedback sounds only (no background music).
 * Respects the SoundSettings toggle.
 */
import { SoundSettings } from "@/lib/soundSettings";

let ctx = null;
function getCtx() {
  if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
  return ctx;
}

function beep({ freq = 440, type = "sine", duration = 0.12, volume = 0.15, decay = 0.08 }) {
  if (!SoundSettings.isEnabled()) return;
  try {
    const ac   = getCtx();
    const osc  = ac.createOscillator();
    const gain = ac.createGain();
    osc.connect(gain);
    gain.connect(ac.destination);
    osc.frequency.value = freq;
    osc.type = type;
    gain.gain.setValueAtTime(volume, ac.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + duration + decay);
    osc.start(ac.currentTime);
    osc.stop(ac.currentTime + duration + decay + 0.01);
  } catch {}
}

function chord(notes, delay = 60, opts = {}) {
  notes.forEach((freq, i) => setTimeout(() => beep({ freq, ...opts }), i * delay));
}

const C4=261.63, D4=293.66, E4=329.63, F4=349.23, G4=392.0, A4=440.0, B4=493.88;
const C5=523.25, E5=659.25, G5=783.99;

export const Sounds = {
  /** Generic button tap */
  tap() {
    beep({ freq: 600, type: "sine", duration: 0.05, volume: 0.08, decay: 0.04 });
  },

  /** Quest start */
  questStart() {
    chord([C4, E4, G4, C5], 75, { type: "triangle", duration: 0.1, volume: 0.14 });
  },

  /** Quest complete */
  questComplete() {
    chord([C5, E5, G5, C5 * 2], 85, { type: "triangle", duration: 0.18, volume: 0.16 });
  },

  /** Motivation ping (mid-timer) */
  motivationPing() {
    beep({ freq: 660, type: "sine", duration: 0.07, volume: 0.09 });
    setTimeout(() => beep({ freq: 880, type: "sine", duration: 0.09, volume: 0.07 }), 75);
  },

  /** Timer done */
  timerDone() {
    chord([C5, E5, G5, C5 * 2], 65, { type: "triangle", duration: 0.14, volume: 0.14 });
  },

  /** Level up */
  levelUp() {
    chord([C4, E4, G4, C5, E5, G5], 50, { type: "triangle", duration: 0.14, volume: 0.15 });
  },

  /** Tab / nav click */
  tabClick() {
    beep({ freq: 520, type: "sine", duration: 0.04, volume: 0.07, decay: 0.03 });
  },

  /** Reroll */
  reroll() {
    chord([A4, C5, E5], 45, { type: "triangle", duration: 0.08, volume: 0.09 });
  },

  /** Achievement unlocked */
  achievement() {
    chord([G4, C5, E5, G5], 75, { type: "triangle", duration: 0.16, volume: 0.14 });
  },

  /** Toggle / switch */
  toggle() {
    beep({ freq: 480, type: "sine", duration: 0.06, volume: 0.08, decay: 0.04 });
  },

  /** Error / denied */
  error() {
    beep({ freq: 220, type: "sine", duration: 0.15, volume: 0.1, decay: 0.1 });
  },

  // ── Stubs so App.jsx AmbientStarter doesn't break ────────────────────────
  ambientStart() {},
  ambientStop()  {},
  get ambientRunning() { return false; },
};