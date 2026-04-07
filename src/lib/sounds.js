/**
 * Lightweight sound engine using Web Audio API
 * No external dependencies needed
 */

let ctx = null;

function getCtx() {
  if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
  return ctx;
}

// ── Ambient Pulse Loop ──────────────────────────────────────────────────────
// A soft, pulsing drone that runs throughout the app.
// Call Sounds.ambientStart() once on app load, Sounds.ambientStop() to stop.

let ambientNodes = null;

function startAmbient() {
  try {
    const ac = getCtx();

    // Base drone — low sine
    const drone = ac.createOscillator();
    const droneGain = ac.createGain();
    drone.type = "sine";
    drone.frequency.value = 80;
    droneGain.gain.value = 0.04;
    drone.connect(droneGain);
    droneGain.connect(ac.destination);
    drone.start();

    // LFO to pulse the drone volume (1 pulse per ~2s)
    const lfo = ac.createOscillator();
    const lfoGain = ac.createGain();
    lfo.type = "sine";
    lfo.frequency.value = 0.5; // 0.5 Hz = once every 2 seconds
    lfoGain.gain.value = 0.035; // depth of pulse
    lfo.connect(lfoGain);
    lfoGain.connect(droneGain.gain);
    lfo.start();

    // Soft high shimmer — triangle at 528 Hz (calm)
    const shimmer = ac.createOscillator();
    const shimmerGain = ac.createGain();
    shimmer.type = "triangle";
    shimmer.frequency.value = 528;
    shimmerGain.gain.value = 0.008;
    shimmer.connect(shimmerGain);
    shimmerGain.connect(ac.destination);
    shimmer.start();

    // LFO for shimmer (slower, 0.3 Hz)
    const lfo2 = ac.createOscillator();
    const lfo2Gain = ac.createGain();
    lfo2.type = "sine";
    lfo2.frequency.value = 0.3;
    lfo2Gain.gain.value = 0.007;
    lfo2.connect(lfo2Gain);
    lfo2Gain.connect(shimmerGain.gain);
    lfo2.start();

    ambientNodes = { drone, lfo, shimmer, lfo2, droneGain, shimmerGain };
  } catch {}
}

function stopAmbient() {
  if (!ambientNodes) return;
  try {
    const { drone, lfo, shimmer, lfo2 } = ambientNodes;
    const ac = getCtx();
    [drone, lfo, shimmer, lfo2].forEach(n => { try { n.stop(ac.currentTime + 0.5); } catch {} });
    ambientNodes = null;
  } catch {}
}

function beep({ freq = 440, type = "sine", duration = 0.15, volume = 0.3, decay = 0.1 }) {
  try {
    const ac = getCtx();
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.connect(gain);
    gain.connect(ac.destination);
    osc.frequency.value = freq;
    osc.type = type;
    gain.gain.setValueAtTime(volume, ac.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + duration + decay);
    osc.start(ac.currentTime);
    osc.stop(ac.currentTime + duration + decay);
  } catch {}
}

export const Sounds = {
  // Start a quest — heroic upward arpeggio
  questStart() {
    [261, 329, 392, 523].forEach((f, i) => {
      setTimeout(() => beep({ freq: f, type: "triangle", duration: 0.15, volume: 0.25 }), i * 70);
    });
  },

  // Quest complete — triumphant fanfare
  questComplete() {
    const melody = [
      { f: 523, t: 0 },
      { f: 659, t: 100 },
      { f: 784, t: 200 },
      { f: 1047, t: 300, dur: 0.4 },
    ];
    melody.forEach(({ f, t, dur = 0.2 }) => {
      setTimeout(() => beep({ freq: f, type: "triangle", duration: dur, volume: 0.3 }), t);
    });
  },

  // Motivation tick — soft ping
  motivationPing() {
    beep({ freq: 880, type: "sine", duration: 0.08, volume: 0.15 });
    setTimeout(() => beep({ freq: 1100, type: "sine", duration: 0.12, volume: 0.12 }), 80);
  },

  // Timer done — energetic burst
  timerDone() {
    [523, 659, 784, 1047, 1319].forEach((f, i) => {
      setTimeout(() => beep({ freq: f, type: "square", duration: 0.12, volume: 0.2 }), i * 60);
    });
  },

  // Level up — epic ascending gliss
  levelUp() {
    [261, 330, 392, 494, 523, 659, 784, 1047].forEach((f, i) => {
      setTimeout(() => beep({ freq: f, type: "triangle", duration: 0.18, volume: 0.28 }), i * 50);
    });
  },

  // Tab switch — subtle click
  tabClick() {
    beep({ freq: 660, type: "sine", duration: 0.05, volume: 0.1 });
  },

  // Reroll — slot-machine spin
  reroll() {
    [440, 550, 440, 660, 550, 880].forEach((f, i) => {
      setTimeout(() => beep({ freq: f, type: "sawtooth", duration: 0.07, volume: 0.12 }), i * 40);
    });
  },

  // Achievement unlock
  achievement() {
    [784, 988, 1175, 1568].forEach((f, i) => {
      setTimeout(() => beep({ freq: f, type: "triangle", duration: 0.2, volume: 0.22 }), i * 80);
    });
  },

  // Ambient pulsing drone — call once to start, call stop to end
  ambientStart: startAmbient,
  ambientStop: stopAmbient,
  get ambientRunning() { return ambientNodes !== null; },
};