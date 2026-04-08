/**
 * Melius Music Engine
 * Warm, melodic, motivational — triangle/sine based (no harsh square waves).
 * BPM: 100  |  Key: C major
 * Structure: 4 sections × 32 bars = 128 bars ≈ 7.7 min loop
 *
 * Section 0 — Gentle Intro   (pads + soft bass, no melody)
 * Section 1 — Theme A        (main melody enters, warm triangle lead)
 * Section 2 — Theme B        (counter-melody, fuller harmony)
 * Section 3 — Soft Outro     (strip back, reprise of Theme A quietly)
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
// Timing — 100 BPM feels energetic but not rushed
// ─────────────────────────────────────────────────────────────────────────────
const BPM  = 100;
const Q    = 60 / BPM;   // 0.6s
const H    = Q * 2;       // 1.2s
const BAR  = Q * 4;       // 2.4s
const E    = Q / 2;       // 0.3s
const S    = Q / 4;       // 0.15s

const SECTION_BARS = 32;
const TOTAL_BARS   = SECTION_BARS * 4; // 128 bars ≈ 7.7 min

// ─────────────────────────────────────────────────────────────────────────────
// Frequencies
// ─────────────────────────────────────────────────────────────────────────────
const C2=65.41, F2=87.31, G2=98.0, A2=110.0;
const B2=123.47, D3=146.83;
const C3=130.81, E3=164.81, F3=174.61, G3=196.0, A3=220.0, B3=246.94;
const C4=261.63, D4=293.66, E4=329.63, F4=349.23, G4=392.0, A4=440.0, B4=493.88;
const C5=523.25, D5=587.33, E5=659.25, F5=698.46, G5=783.99, A5=880.0;

// ─────────────────────────────────────────────────────────────────────────────
// Chord cycle: C → Am → F → G
// ─────────────────────────────────────────────────────────────────────────────
const CHORDS = [
  [C3, E3, G3],
  [A2, C3, E3],
  [F2, A2, C3],
  [G2, B2, D3],
];
const BASS = [C2, A2, F2, G2];

// ─────────────────────────────────────────────────────────────────────────────
// THEME A — warm, singable, clear spacing
// ─────────────────────────────────────────────────────────────────────────────
const THEME_A = [
  [ {n:E5,o:0,d:0.8}, {n:G5,o:1,d:0.8}, {n:E5,o:2,d:0.8}, {n:C5,o:3,d:0.8} ],
  [ {n:A4,o:0,d:1.7}, {n:C5,o:2,d:0.8}, {n:E5,o:3,d:0.8} ],
  [ {n:F4,o:0,d:0.8}, {n:A4,o:1,d:0.8}, {n:C5,o:2,d:0.8}, {n:D5,o:3,d:0.8} ],
  [ {n:G4,o:0,d:1.7}, {n:E5,o:2.5,d:0.5}, {n:D5,o:3,d:1.5} ],
];

// THEME A harmony — a warm third below
const THEME_A_HARM = [
  [ {n:C5,o:0,d:0.8}, {n:E5,o:1,d:0.8}, {n:C5,o:2,d:0.8}, {n:A4,o:3,d:0.8} ],
  [ {n:F4,o:0,d:1.7}, {n:A4,o:2,d:0.8}, {n:C5,o:3,d:0.8} ],
  [ {n:D4,o:0,d:0.8}, {n:F4,o:1,d:0.8}, {n:A4,o:2,d:0.8}, {n:B4,o:3,d:0.8} ],
  [ {n:E4,o:0,d:1.7}, {n:C5,o:2.5,d:0.5}, {n:B4,o:3,d:1.5} ],
];

// ─────────────────────────────────────────────────────────────────────────────
// THEME B — counter-melody, more movement, still warm
// ─────────────────────────────────────────────────────────────────────────────
const THEME_B = [
  [ {n:C5,o:0,d:0.4}, {n:E5,o:0.5,d:0.4}, {n:G5,o:1,d:0.8}, {n:F5,o:2,d:0.8}, {n:E5,o:3,d:0.8} ],
  [ {n:A4,o:0,d:0.8}, {n:B4,o:1,d:0.8}, {n:C5,o:2,d:0.8}, {n:E5,o:3,d:0.8} ],
  [ {n:F4,o:0,d:0.8}, {n:G4,o:1,d:0.8}, {n:A4,o:2,d:1.5} ],
  [ {n:D5,o:0,d:0.8}, {n:B4,o:1,d:0.8}, {n:G4,o:2,d:1.5} ],
];

// ─────────────────────────────────────────────────────────────────────────────
// Arpeggio (gentle, 8th notes, triangle)
// ─────────────────────────────────────────────────────────────────────────────
const ARP = [
  [C4,E4,G4,C5,G4,E4,C4,E4],
  [A3,C4,E4,A4,E4,C4,A3,C4],
  [F3,A3,C4,F4,C4,A3,F3,A3],
  [G3,B3,D4,G4,D4,B3,G3,B3],
];

// ─────────────────────────────────────────────────────────────────────────────
// Low-level helpers
// ─────────────────────────────────────────────────────────────────────────────
function playNote(freq, type, t, durSec, vol, dest) {
  if (!freq || vol <= 0) return;
  try {
    const ac  = getCtx();
    const osc = ac.createOscillator();
    const g   = ac.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.018);
    g.gain.setValueAtTime(vol, t + Math.max(0, durSec - 0.05));
    g.gain.linearRampToValueAtTime(0.0001, t + durSec);
    osc.connect(g);
    g.connect(dest);
    osc.start(t);
    osc.stop(t + durSec + 0.02);
  } catch {}
}

function playKick(t, vol, dest) {
  try {
    const ac = getCtx();
    const osc = ac.createOscillator();
    const g   = ac.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(120, t);
    osc.frequency.exponentialRampToValueAtTime(28, t + 0.28);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.32);
    osc.connect(g); g.connect(dest);
    osc.start(t); osc.stop(t + 0.38);
  } catch {}
}

function playSnare(t, vol, dest) {
  try {
    const ac  = getCtx();
    const len = Math.floor(ac.sampleRate * 0.1);
    const buf = ac.createBuffer(1, len, ac.sampleRate);
    const d   = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2);
    const src = ac.createBufferSource();
    src.buffer = buf;
    const flt = ac.createBiquadFilter();
    flt.type = "bandpass"; flt.frequency.value = 2200; flt.Q.value = 0.7;
    const g = ac.createGain(); g.gain.value = vol;
    src.connect(flt); flt.connect(g); g.connect(dest);
    src.start(t);
  } catch {}
}

function playHat(t, vol, dest) {
  try {
    const ac  = getCtx();
    const len = Math.floor(ac.sampleRate * 0.022);
    const buf = ac.createBuffer(1, len, ac.sampleRate);
    const d   = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3);
    const src = ac.createBufferSource();
    src.buffer = buf;
    const flt = ac.createBiquadFilter();
    flt.type = "highpass"; flt.frequency.value = 8000;
    const g = ac.createGain(); g.gain.value = vol;
    src.connect(flt); flt.connect(g); g.connect(dest);
    src.start(t);
  } catch {}
}

function scheduleTheme(phrase, barStart, vol, type, dest) {
  phrase.forEach(({ n, o, d }) => {
    playNote(n, type, barStart + o * Q, d * Q, vol, dest);
  });
}

// ─────────────────────────────────────────────────────────────────────────────
// Per-bar scheduler
// ─────────────────────────────────────────────────────────────────────────────
function scheduleBar(barIdx, barStart, dest) {
  const section  = Math.floor(barIdx / SECTION_BARS);
  const chordIdx = barIdx % 4;
  const chord    = CHORDS[chordIdx];
  const bassFreq = BASS[chordIdx];
  const arp      = ARP[chordIdx];
  const melBar   = barIdx % 4;

  // ── Pad (whole note, sine, very soft) ─────────────────────────────────────
  const padVol = [0.028, 0.038, 0.045, 0.025][section];
  chord.forEach(f => playNote(f, "sine", barStart, BAR * 0.96, padVol, dest));

  // ── Bass ──────────────────────────────────────────────────────────────────
  const bassVol = [0.12, 0.16, 0.18, 0.1][section];
  if (section === 0) {
    // Intro: half notes, simple
    playNote(bassFreq, "triangle", barStart,     H * 0.85, bassVol, dest);
    playNote(bassFreq, "triangle", barStart + H, H * 0.85, bassVol * 0.85, dest);
  } else {
    // Sections 1–3: bouncy quarter bass
    const fifth = bassFreq * 1.5;
    for (let i = 0; i < 4; i++) {
      const f = i % 2 === 0 ? bassFreq : fifth;
      playNote(f, "triangle", barStart + i * Q, Q * 0.78, bassVol, dest);
    }
  }

  // ── Arpeggio (triangle, gentle) ───────────────────────────────────────────
  const arpVol = [0, 0.025, 0.03, 0.02][section];
  if (arpVol > 0) {
    for (let s = 0; s < 8; s++)
      playNote(arp[s], "triangle", barStart + s * E, E * 0.6, arpVol, dest);
  }

  // ── Melody ────────────────────────────────────────────────────────────────
  if (section === 1) {
    scheduleTheme(THEME_A[melBar], barStart, 0.1, "triangle", dest);
  } else if (section === 2) {
    scheduleTheme(THEME_B[melBar], barStart, 0.1, "triangle", dest);
    scheduleTheme(THEME_A_HARM[melBar], barStart, 0.055, "sine", dest);
  } else if (section === 3) {
    // Outro: soft Theme A reprise
    scheduleTheme(THEME_A[melBar], barStart, 0.055, "sine", dest);
  }

  // ── Drums (soft — no harsh hits) ──────────────────────────────────────────
  const kv = [0,    0.22, 0.28, 0.15][section];
  const sv = [0,    0.16, 0.2,  0.12][section];
  const hv = [0,    0.04, 0.05, 0.03][section];

  if (kv > 0) {
    playKick(barStart, kv, dest);
    playKick(barStart + Q * 2, kv * 0.85, dest);
  }
  if (sv > 0) {
    playSnare(barStart + Q,     sv, dest);
    playSnare(barStart + Q * 3, sv, dest);
  }
  if (hv > 0) {
    for (let s = 0; s < 8; s++) playHat(barStart + s * E, hv, dest);
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// Engine
// ─────────────────────────────────────────────────────────────────────────────
let musicInterval = null;
let masterGain    = null;
let _barIndex     = 0;

function startMusic() {
  if (musicInterval) return;
  try {
    const ac = getCtx();
    masterGain = ac.createGain();
    masterGain.gain.value = 0;
    masterGain.connect(ac.destination);

    // Gentle fade-in over 2s
    masterGain.gain.linearRampToValueAtTime(0.42, ac.currentTime + 2.0);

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
      masterGain.gain.linearRampToValueAtTime(0, ac.currentTime + 2.0);
    }
  } catch {}
  masterGain = null;
  _barIndex  = 0;
}

// ─────────────────────────────────────────────────────────────────────────────
// UI sound effects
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
      setTimeout(() => beep({ freq: f, type: "triangle", duration: 0.12, volume: 0.15 }), i * 80));
  },
  questComplete() {
    [C5, E5, G5, C5*2].forEach((f, i) =>
      setTimeout(() => beep({ freq: f, type: "triangle", duration: i === 3 ? 0.4 : 0.15, volume: 0.18 }), i * 90));
  },
  motivationPing() {
    beep({ freq: 660, type: "sine", duration: 0.08, volume: 0.1 });
    setTimeout(() => beep({ freq: 880, type: "sine", duration: 0.1, volume: 0.08 }), 80);
  },
  timerDone() {
    [C5, E5, G5, C5*2].forEach((f, i) =>
      setTimeout(() => beep({ freq: f, type: "triangle", duration: 0.15, volume: 0.15 }), i * 70));
  },
  levelUp() {
    [C4,E4,G4,C5,E5,G5].forEach((f, i) =>
      setTimeout(() => beep({ freq: f, type: "triangle", duration: 0.16, volume: 0.17 }), i * 55));
  },
  tabClick() { beep({ freq: 550, type: "sine", duration: 0.04, volume: 0.07 }); },
  reroll() {
    [A4, C5, E5].forEach((f, i) =>
      setTimeout(() => beep({ freq: f, type: "triangle", duration: 0.08, volume: 0.09 }), i * 50));
  },
  achievement() {
    [G4, C5, E5, G5].forEach((f, i) =>
      setTimeout(() => beep({ freq: f, type: "triangle", duration: 0.18, volume: 0.15 }), i * 80));
  },
  ambientStart: startMusic,
  ambientStop:  stopMusic,
  get ambientRunning() { return musicInterval !== null; },
};