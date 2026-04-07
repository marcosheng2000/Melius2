/**
 * Lightweight sound engine using Web Audio API
 * No external dependencies needed
 */

let ctx = null;

function getCtx() {
  if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
  return ctx;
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

// ── Motivating Background Music ─────────────────────────────────────────────
// A looping, uplifting chiptune-style track built entirely with Web Audio API.
// Features: bass line, chord pad, arpeggio melody, soft kick drum.

let musicInterval = null;
let musicNodes = [];
let masterGain = null;

const BPM = 128;
const BEAT = 60 / BPM; // seconds per beat

// C major pentatonic scale (C4–C5) in Hz
const SCALE = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25];

// Bass line: root notes, repeating every 2 bars (8 beats)
const BASS = [130.81, 130.81, 146.83, 130.81, 174.61, 174.61, 130.81, 146.83];

// Arpeggio pattern indices into SCALE
const ARP = [0, 2, 4, 5, 4, 2, 0, 1, 2, 4, 5, 4, 2, 1, 0, 2];

// Chord pads (triads in C major) — one per bar
const CHORDS = [
  [261.63, 329.63, 392.0],   // C maj
  [293.66, 369.99, 440.0],   // D min
  [349.23, 440.0,  523.25],  // F maj
  [392.0,  493.88, 587.33],  // G maj
];

function playNote(freq, type, startTime, duration, volume, ac, dest) {
  try {
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.001, startTime);
    gain.gain.linearRampToValueAtTime(volume, startTime + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, startTime + duration);
    osc.connect(gain);
    gain.connect(dest);
    osc.start(startTime);
    osc.stop(startTime + duration + 0.05);
    musicNodes.push(osc, gain);
  } catch {}
}

function playKick(startTime, ac, dest) {
  try {
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(150, startTime);
    osc.frequency.exponentialRampToValueAtTime(40, startTime + 0.15);
    gain.gain.setValueAtTime(0.5, startTime);
    gain.gain.exponentialRampToValueAtTime(0.001, startTime + 0.2);
    osc.connect(gain);
    gain.connect(dest);
    osc.start(startTime);
    osc.stop(startTime + 0.25);
    musicNodes.push(osc, gain);
  } catch {}
}

function playHihat(startTime, ac, dest) {
  try {
    const bufSize = ac.sampleRate * 0.05;
    const buffer = ac.createBuffer(1, bufSize, ac.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufSize; i++) data[i] = Math.random() * 2 - 1;
    const source = ac.createBufferSource();
    source.buffer = buffer;
    const filter = ac.createBiquadFilter();
    filter.type = "highpass";
    filter.frequency.value = 7000;
    const gain = ac.createGain();
    gain.gain.setValueAtTime(0.06, startTime);
    gain.gain.exponentialRampToValueAtTime(0.001, startTime + 0.05);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(dest);
    source.start(startTime);
    musicNodes.push(source, gain);
  } catch {}
}

let barIndex = 0;

function scheduleBar(ac, dest, barStart) {
  const chord = CHORDS[barIndex % CHORDS.length];

  // Chord pad — whole bar, soft triangle
  chord.forEach(freq => {
    playNote(freq, "triangle", barStart, BEAT * 4 * 0.9, 0.05, ac, dest);
  });

  // Bass line — quarter notes
  for (let beat = 0; beat < 4; beat++) {
    const t = barStart + beat * BEAT;
    const bassFreq = BASS[(barIndex * 4 + beat) % BASS.length];
    playNote(bassFreq, "triangle", t, BEAT * 0.8, 0.12, ac, dest);
  }

  // Arpeggio — 8th notes (2 per beat)
  for (let step = 0; step < 8; step++) {
    const t = barStart + step * (BEAT / 2);
    const idx = (barIndex * 8 + step) % ARP.length;
    const freq = SCALE[ARP[idx]];
    playNote(freq, "square", t, BEAT * 0.3, 0.035, ac, dest);
  }

  // Drums: kick on beats 1 & 3, hi-hat on every 8th note
  playKick(barStart, ac, dest);
  playKick(barStart + BEAT * 2, ac, dest);
  for (let step = 0; step < 8; step++) {
    playHihat(barStart + step * (BEAT / 2), ac, dest);
  }

  barIndex++;
}

function startMusic() {
  if (musicInterval) return;
  try {
    const ac = getCtx();
    masterGain = ac.createGain();
    masterGain.gain.value = 0.55;
    masterGain.connect(ac.destination);

    barIndex = 0;
    const barDuration = BEAT * 4 * 1000; // ms

    // Schedule first bar immediately, then loop
    scheduleBar(ac, masterGain, ac.currentTime + 0.05);
    musicInterval = setInterval(() => {
      const ac2 = getCtx();
      scheduleBar(ac2, masterGain, ac2.currentTime + 0.05);
    }, barDuration);
  } catch {}
}

function stopMusic() {
  if (musicInterval) {
    clearInterval(musicInterval);
    musicInterval = null;
  }
  // Fade out master gain
  try {
    if (masterGain) {
      const ac = getCtx();
      masterGain.gain.setValueAtTime(masterGain.gain.value, ac.currentTime);
      masterGain.gain.linearRampToValueAtTime(0, ac.currentTime + 0.5);
    }
  } catch {}
  // Clean up nodes array
  musicNodes = [];
  masterGain = null;
  barIndex = 0;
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

  // Background music — motivating looping chiptune
  ambientStart: startMusic,
  ambientStop: stopMusic,
  get ambientRunning() { return musicInterval !== null; },
};