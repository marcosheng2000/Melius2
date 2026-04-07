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

// ── 3-Minute Motivating Music Loop ─────────────────────────────────────────
// Structure: 3 phases, each ~1 minute, building in intensity.
// Phase 1 (bars 1-16):  Chill intro — soft pads + arpeggio
// Phase 2 (bars 17-32): Build-up — stronger bass + melody layer added
// Phase 3 (bars 33-48): Peak / Drop — full drums, doubled bass, power chords
// Then loops back to Phase 1 (total ~48 bars @ 128 BPM ≈ 90 sec, 2x = 3 min)
// We run 2 full loops = exactly ~3 minutes then restart.

let musicInterval = null;
let masterGain = null;
let _barIndex = 0;
let _loopCount = 0;

const BPM = 112; // slightly slower = more epic feel
const BEAT = 60 / BPM;
const BAR = BEAT * 4;
const TOTAL_BARS = 48; // 48 bars × ~2.14s ≈ 102s per loop, 2 loops ≈ 3.4 min

// ── Scales & Harmony ────────────────────────────────────────────────────────
// C major scale (C4 octave)
const C4 = 261.63, D4 = 293.66, E4 = 329.63, F4 = 349.23,
      G4 = 392.0,  A4 = 440.0,  B4 = 493.88, C5 = 523.25,
      D5 = 587.33, E5 = 659.25, G5 = 783.99;

// Bass notes (C2 octave)
const C2 = 65.41, D2 = 73.42, F2 = 87.31, G2 = 98.0, A2 = 110.0;

// Chord progressions (i=C, ii=Dm, IV=F, V=G) — indices repeat every 4 bars
const CHORD_PROG = [
  [C4, E4, G4],   // C maj
  [D4, F4, A4],   // D min
  [F4, A4, C5],   // F maj
  [G4, B4, D5],   // G maj
];

const BASS_PROG = [C2, D2, F2, G2];

// Arpeggio patterns — 16th notes (16 steps per bar)
const ARP_A = [C4, E4, G4, C5, G4, E4, C5, E4, G4, C4, E4, G4, C5, G4, E4, C4];
const ARP_B = [D4, F4, A4, D5, A4, F4, D5, F4, A4, D4, F4, A4, D5, A4, F4, D4];
const ARP_C = [F4, A4, C5, F4, C5, A4, F4, C5, A4, F4, C5, A4, F4, C5, A4, F4];
const ARP_D = [G4, B4, D5, G4, D5, B4, G4, D5, B4, G4, D5, G5, D5, B4, G4, G4];
const ARP_PATTERNS = [ARP_A, ARP_B, ARP_C, ARP_D];

// Lead melody — 8 notes per bar, 4 bars long, then repeat
const MELODY = [
  // Bar 1
  [C5, 0, E5, 0, G5, E5, C5, 0],
  // Bar 2
  [D5, 0, F4, A4, D5, 0, E5, 0],
  // Bar 3
  [E5, G5, E5, C5, G4, 0, A4, C5],
  // Bar 4
  [G5, 0, E5, D5, C5, E5, G4, 0],
];

// ── Helper: play a note ──────────────────────────────────────────────────────
function playNote(freq, type, startTime, duration, volume, dest) {
  if (!freq || freq === 0) return;
  try {
    const ac = getCtx();
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.001, startTime);
    gain.gain.linearRampToValueAtTime(volume, startTime + Math.min(0.02, duration * 0.1));
    gain.gain.exponentialRampToValueAtTime(0.001, startTime + duration * 0.95);
    osc.connect(gain);
    gain.connect(dest);
    osc.start(startTime);
    osc.stop(startTime + duration + 0.05);
  } catch {}
}

function playKick(t, vol, dest) {
  try {
    const ac = getCtx();
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(180, t);
    osc.frequency.exponentialRampToValueAtTime(35, t + 0.2);
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.25);
    osc.connect(gain);
    gain.connect(dest);
    osc.start(t);
    osc.stop(t + 0.3);
  } catch {}
}

function playSnare(t, vol, dest) {
  try {
    const ac = getCtx();
    const bufSize = Math.floor(ac.sampleRate * 0.12);
    const buffer = ac.createBuffer(1, bufSize, ac.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufSize; i++) data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / bufSize, 2);
    const source = ac.createBufferSource();
    source.buffer = buffer;
    const filter = ac.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = 2500;
    filter.Q.value = 0.8;
    const gain = ac.createGain();
    gain.gain.value = vol;
    source.connect(filter);
    filter.connect(gain);
    gain.connect(dest);
    source.start(t);
  } catch {}
}

function playHihat(t, vol, dest) {
  try {
    const ac = getCtx();
    const bufSize = Math.floor(ac.sampleRate * 0.04);
    const buffer = ac.createBuffer(1, bufSize, ac.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufSize; i++) data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / bufSize, 3);
    const source = ac.createBufferSource();
    source.buffer = buffer;
    const filter = ac.createBiquadFilter();
    filter.type = "highpass";
    filter.frequency.value = 8000;
    const gain = ac.createGain();
    gain.gain.value = vol;
    source.connect(filter);
    filter.connect(gain);
    gain.connect(dest);
    source.start(t);
  } catch {}
}

// ── Schedule a single bar ────────────────────────────────────────────────────
function scheduleBar(barIdx, barStart, dest) {
  const phase = barIdx < 16 ? 1 : barIdx < 32 ? 2 : 3;
  const chordIdx = barIdx % 4;
  const chord = CHORD_PROG[chordIdx];
  const bassFreq = BASS_PROG[chordIdx];
  const arpPattern = ARP_PATTERNS[chordIdx];
  const melodyBar = MELODY[barIdx % 4];

  // ── Chord pad ────────────────────────────────────────────────────────────
  const padVol = phase === 1 ? 0.04 : phase === 2 ? 0.055 : 0.07;
  chord.forEach(freq => {
    playNote(freq, "triangle", barStart, BAR * 0.95, padVol, dest);
    // Phase 3: add power octave
    if (phase === 3) {
      playNote(freq * 2, "triangle", barStart, BAR * 0.95, padVol * 0.4, dest);
    }
  });

  // ── Bass line ─────────────────────────────────────────────────────────────
  // Phase 1: 2 bass notes per bar (half notes)
  // Phase 2: 4 bass notes (quarter notes)
  // Phase 3: 8 bass notes (8th notes) + sub-bass octave below
  if (phase === 1) {
    playNote(bassFreq, "triangle", barStart, BAR * 0.45, 0.13, dest);
    playNote(bassFreq, "triangle", barStart + BEAT * 2, BAR * 0.45, 0.13, dest);
  } else if (phase === 2) {
    for (let b = 0; b < 4; b++) {
      playNote(bassFreq, "triangle", barStart + b * BEAT, BEAT * 0.8, 0.18, dest);
    }
  } else {
    // Phase 3: 8th note pumping bass + sub octave
    for (let b = 0; b < 8; b++) {
      const vol = b % 2 === 0 ? 0.22 : 0.15;
      playNote(bassFreq, "sawtooth", barStart + b * (BEAT / 2), BEAT * 0.4, vol, dest);
      playNote(bassFreq / 2, "sine", barStart + b * (BEAT / 2), BEAT * 0.4, 0.1, dest);
    }
  }

  // ── Arpeggio (16th notes) ─────────────────────────────────────────────────
  const arpVol = phase === 1 ? 0.03 : phase === 2 ? 0.045 : 0.06;
  const arpType = phase === 3 ? "square" : "triangle";
  for (let s = 0; s < 16; s++) {
    const t = barStart + s * (BEAT / 4);
    playNote(arpPattern[s], arpType, t, BEAT * 0.22, arpVol, dest);
  }

  // ── Lead melody (Phase 2 & 3 only) ───────────────────────────────────────
  if (phase >= 2) {
    const melVol = phase === 2 ? 0.07 : 0.11;
    melodyBar.forEach((freq, i) => {
      if (freq === 0) return;
      const t = barStart + i * (BEAT / 2);
      playNote(freq, "triangle", t, BEAT * 0.35, melVol, dest);
    });
  }

  // ── Phase 3: extra counter-melody (octave up) ────────────────────────────
  if (phase === 3) {
    melodyBar.forEach((freq, i) => {
      if (freq === 0 || i % 2 !== 0) return;
      const t = barStart + i * (BEAT / 2);
      playNote(freq * 2, "sine", t, BEAT * 0.3, 0.04, dest);
    });
  }

  // ── Drums ─────────────────────────────────────────────────────────────────
  const kickVol = phase === 1 ? 0.25 : phase === 2 ? 0.4 : 0.55;
  const hatVol  = phase === 1 ? 0.04 : phase === 2 ? 0.06 : 0.08;
  const snareVol = phase === 1 ? 0 : phase === 2 ? 0.25 : 0.4;

  // Kick: beat 1 always; phase 2+ adds beat 3; phase 3 adds 4-on-the-floor
  if (phase === 1) {
    playKick(barStart, kickVol, dest);
    playKick(barStart + BEAT * 2, kickVol * 0.7, dest);
  } else if (phase === 2) {
    playKick(barStart, kickVol, dest);
    playKick(barStart + BEAT * 2, kickVol, dest);
    playSnare(barStart + BEAT, snareVol, dest);
    playSnare(barStart + BEAT * 3, snareVol, dest);
  } else {
    // 4-on-the-floor kick
    for (let b = 0; b < 4; b++) {
      playKick(barStart + b * BEAT, kickVol, dest);
    }
    playSnare(barStart + BEAT, snareVol, dest);
    playSnare(barStart + BEAT * 3, snareVol, dest);
    // Extra snare hit before beat 3 (offbeat accent)
    playSnare(barStart + BEAT * 1.5, snareVol * 0.5, dest);
  }

  // Hi-hats: 8th notes always; phase 3 adds 16th hats
  for (let s = 0; s < 8; s++) {
    playHihat(barStart + s * (BEAT / 2), hatVol, dest);
  }
  if (phase === 3) {
    for (let s = 0; s < 16; s++) {
      if (s % 2 !== 0) playHihat(barStart + s * (BEAT / 4), hatVol * 0.5, dest);
    }
  }
}

// ── Music engine ─────────────────────────────────────────────────────────────
function startMusic() {
  if (musicInterval) return;
  try {
    const ac = getCtx();
    masterGain = ac.createGain();
    masterGain.gain.value = 0.6;
    masterGain.connect(ac.destination);

    _barIndex = 0;
    _loopCount = 0;

    const barMs = BAR * 1000;

    // Schedule first bar immediately
    scheduleBar(_barIndex, ac.currentTime + 0.05, masterGain);
    _barIndex++;

    musicInterval = setInterval(() => {
      if (_barIndex >= TOTAL_BARS) {
        _barIndex = 0; // loop back to phase 1
        _loopCount++;
      }
      const ac2 = getCtx();
      scheduleBar(_barIndex, ac2.currentTime + 0.05, masterGain);
      _barIndex++;
    }, barMs);
  } catch {}
}

function stopMusic() {
  if (musicInterval) {
    clearInterval(musicInterval);
    musicInterval = null;
  }
  try {
    if (masterGain) {
      const ac = getCtx();
      masterGain.gain.setValueAtTime(masterGain.gain.value, ac.currentTime);
      masterGain.gain.linearRampToValueAtTime(0, ac.currentTime + 0.8);
    }
  } catch {}
  masterGain = null;
  _barIndex = 0;
  _loopCount = 0;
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

  // Background music — motivating 3-min loop with 3 build-up phases
  ambientStart: startMusic,
  ambientStop: stopMusic,
  get ambientRunning() { return musicInterval !== null; },
};