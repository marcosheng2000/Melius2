/**
 * Melius Lo-Fi Ambient Engine
 * Chill, mellow background music — soft pads, warm bass, subtle crackle.
 *
 * BPM: 75  →  1 beat = 0.8s  |  1 bar (4 beats) = 3.2s
 * Key: C major / A minor — warm, familiar
 */

// ─────────────────────────────────────────────────────────────────────────────
// Audio context
// ─────────────────────────────────────────────────────────────────────────────
let ctx = null;
function getCtx() {
  if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
  return ctx;
}

// ─────────────────────────────────────────────────────────────────────────────
// Timing
// ─────────────────────────────────────────────────────────────────────────────
const BPM  = 75;
const Q    = 60 / BPM;   // quarter note  = 0.8s
const H    = Q * 2;       // half note     = 1.6s
const BAR  = Q * 4;       // bar           = 3.2s
const E    = Q / 2;       // eighth note   = 0.4s

// ─────────────────────────────────────────────────────────────────────────────
// Frequencies
// ─────────────────────────────────────────────────────────────────────────────
const C2=65.41, G2=98.0, A2=110.0, F2=87.31;
const B2=123.47, D3=146.83;
const C3=130.81, E3=164.81, G3=196.0, A3=220.0, B3=246.94, F3=174.61;
const C4=261.63, D4=293.66, E4=329.63, F4=349.23, G4=392.0, A4=440.0, B4=493.88;
const C5=523.25, D5=587.33, E5=659.25, G5=783.99;

// ─────────────────────────────────────────────────────────────────────────────
// Chord cycle: C → Am → F → G  (soft lofi progression)
// ─────────────────────────────────────────────────────────────────────────────
const CHORDS = [
  [C3, E3, G3, C4],
  [A2, C3, E3, A3],
  [F2, A2, C3, F3],
  [G2, B2, D3, G3],
];

const BASS = [C2, A2, F2, G2];

// ─────────────────────────────────────────────────────────────────────────────
// Simple melody (very sparse, breathing room between notes)
// Only plays occasionally — 1 note every ~2 beats
// ─────────────────────────────────────────────────────────────────────────────
const MELODY = [
  [ {n:E4, o:0, d:1.8}, {n:G4, o:2, d:1.8} ],
  [ {n:A4, o:0, d:3.6} ],
  [ {n:F4, o:0, d:1.8}, {n:A4, o:2, d:1.8} ],
  [ {n:G4, o:0, d:1.8}, {n:E4, o:2.5, d:1.3} ],
];

// ─────────────────────────────────────────────────────────────────────────────
// Low-level helpers
// ─────────────────────────────────────────────────────────────────────────────

// Soft pad note with long fade in/out
function playPad(freq, t, durSec, vol, dest) {
  if (!freq || vol <= 0) return;
  try {
    const ac  = getCtx();
    const osc = ac.createOscillator();
    const g   = ac.createGain();
    osc.type = "sine";
    osc.frequency.value = freq;
    // Slow attack, slow release — pure "pad" feel
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.6);
    g.gain.setValueAtTime(vol, t + durSec - 0.8);
    g.gain.linearRampToValueAtTime(0.0001, t + durSec);
    osc.connect(g);
    g.connect(dest);
    osc.start(t);
    osc.stop(t + durSec + 0.05);
  } catch {}
}

// Warm triangle note for melody & bass
function playNote(freq, t, durSec, vol, dest) {
  if (!freq || vol <= 0) return;
  try {
    const ac  = getCtx();
    const osc = ac.createOscillator();
    const g   = ac.createGain();
    osc.type = "triangle";
    osc.frequency.value = freq;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.05);
    g.gain.setValueAtTime(vol, t + durSec - 0.12);
    g.gain.linearRampToValueAtTime(0.0001, t + durSec);
    osc.connect(g);
    g.connect(dest);
    osc.start(t);
    osc.stop(t + durSec + 0.05);
  } catch {}
}

// Vinyl crackle — very soft white noise burst (lofi texture)
function playCrackle(t, vol, dest) {
  try {
    const ac  = getCtx();
    const len = Math.floor(ac.sampleRate * 0.035);
    const buf = ac.createBuffer(1, len, ac.sampleRate);
    const d   = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ac.createBufferSource();
    src.buffer = buf;
    const flt = ac.createBiquadFilter();
    flt.type = "lowpass";
    flt.frequency.value = 3000;
    const g = ac.createGain();
    g.gain.value = vol;
    src.connect(flt);
    flt.connect(g);
    g.connect(dest);
    src.start(t);
  } catch {}
}

// ─────────────────────────────────────────────────────────────────────────────
// Per-bar scheduler
// ─────────────────────────────────────────────────────────────────────────────
function scheduleBar(barIdx, barStart, dest) {
  const chordIdx = barIdx % 4;
  const chord    = CHORDS[chordIdx];
  const bassFreq = BASS[chordIdx];
  const mel      = MELODY[chordIdx];

  // ── Soft pad chord (whole bar, very gentle) ────────────────────────────────
  chord.forEach(f => playPad(f, barStart, BAR * 0.95, 0.025, dest));

  // ── Bass (2 notes per bar, slow & warm) ────────────────────────────────────
  playNote(bassFreq, barStart,         H * 0.85, 0.08, dest);
  playNote(bassFreq, barStart + H,     H * 0.85, 0.07, dest);

  // ── Melody (sparse, only every other bar to feel "breathable") ─────────────
  if (barIdx % 2 === 0) {
    mel.forEach(({ n, o, d }) => {
      playNote(n, barStart + o * Q, d * Q * 0.9, 0.045, dest);
    });
  }

  // ── Vinyl crackle (random, very subtle) ────────────────────────────────────
  if (Math.random() < 0.3) playCrackle(barStart + Math.random() * BAR, 0.008, dest);
  if (Math.random() < 0.15) playCrackle(barStart + Math.random() * BAR, 0.006, dest);
}

// ─────────────────────────────────────────────────────────────────────────────
// Engine
// ─────────────────────────────────────────────────────────────────────────────
let musicInterval = null;
let masterGain    = null;
let _barIndex     = 0;
const TOTAL_BARS  = 128; // ~6.8 min loop

function startMusic() {
  if (musicInterval) return;
  try {
    const ac = getCtx();
    masterGain = ac.createGain();
    masterGain.gain.value = 0;
    masterGain.connect(ac.destination);

    // Fade in gently
    masterGain.gain.linearRampToValueAtTime(0.38, ac.currentTime + 3.0);

    _barIndex = 0;
    scheduleBar(_barIndex, ac.currentTime + 0.05, masterGain);
    _barIndex++;

    musicInterval = setInterval(() => {
      if (_barIndex >= TOTAL_BARS) _barIndex = 0;
      scheduleBar(_barIndex, getCtx().currentTime + 0.05, masterGain);
      _barIndex++;
    }, BAR * 1000);
  } catch {}
}

function stopMusic() {
  if (musicInterval) { clearInterval(musicInterval); musicInterval = null; }
  try {
    if (masterGain) {
      const ac = getCtx();
      masterGain.gain.setValueAtTime(masterGain.gain.value, ac.currentTime);
      masterGain.gain.linearRampToValueAtTime(0, ac.currentTime + 2.5);
    }
  } catch {}
  masterGain = null;
  _barIndex  = 0;
}

// ─────────────────────────────────────────────────────────────────────────────
// UI sound effects (softer than before)
// ─────────────────────────────────────────────────────────────────────────────
function beep({ freq = 440, type = "sine", duration = 0.15, volume = 0.18, decay = 0.1 }) {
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
    osc.stop(ac.currentTime + duration + decay);
  } catch {}
}

export const Sounds = {
  questStart() {
    [C4, E4, G4, C5].forEach((f, i) =>
      setTimeout(() => beep({ freq: f, type: "triangle", duration: 0.12, volume: 0.14 }), i * 90));
  },
  questComplete() {
    [C5, E5, G5, C5*2].forEach((f, i) =>
      setTimeout(() => beep({ freq: f, type: "triangle", duration: i === 3 ? 0.4 : 0.15, volume: 0.16 }), i * 100));
  },
  motivationPing() {
    beep({ freq: 660, type: "sine", duration: 0.08, volume: 0.09 });
    setTimeout(() => beep({ freq: 880, type: "sine", duration: 0.1, volume: 0.07 }), 80);
  },
  timerDone() {
    [C5, E5, G5, C5*2].forEach((f, i) =>
      setTimeout(() => beep({ freq: f, type: "triangle", duration: 0.15, volume: 0.13 }), i * 80));
  },
  levelUp() {
    [C4,E4,G4,C5,E5,G5].forEach((f, i) =>
      setTimeout(() => beep({ freq: f, type: "triangle", duration: 0.16, volume: 0.15 }), i * 60));
  },
  tabClick() { beep({ freq: 550, type: "sine", duration: 0.04, volume: 0.06 }); },
  reroll() {
    [A4, C5, E5].forEach((f, i) =>
      setTimeout(() => beep({ freq: f, type: "triangle", duration: 0.08, volume: 0.08 }), i * 55));
  },
  achievement() {
    [G4, C5, E5, G5].forEach((f, i) =>
      setTimeout(() => beep({ freq: f, type: "triangle", duration: 0.18, volume: 0.13 }), i * 85));
  },
  ambientStart: startMusic,
  ambientStop:  stopMusic,
  get ambientRunning() { return musicInterval !== null; },
};