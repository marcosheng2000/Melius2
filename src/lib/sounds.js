/**
 * Melius Game Music Engine
 * Upbeat motivational chiptune — clear themes, clean separation, no note spam.
 *
 * BPM: 128  →  1 beat = 0.469s  |  1 bar (4 beats) = 1.875s
 * Total: 320 bars × 1.875s = 600s = exactly 10 minutes
 *
 * STRUCTURE (64 bars per section):
 *   Section A  — Intro          (bars   0–63):  Drums + bass + arp only. No melody yet.
 *   Section B  — Theme 1 in     (bars  64–127): "Quest" theme enters on square wave.
 *   Section C  — Theme 2 + full (bars 128–191): "Victory" theme, harmony added.
 *   Section D  — Climax         (bars 192–255): Both themes alternate, full drums.
 *   Section E  — Outro          (bars 256–319): Strip back, soft reprise of Theme 1.
 *
 * THEMES:
 *   Theme 1 "Quest"   — 4-bar phrase over C-Am-F-G, memorable & singable
 *   Theme 2 "Victory" — 4-bar phrase, broader leaps, triumphant feel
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
const BPM   = 128;
const Q     = 60 / BPM;          // quarter note  = 0.469s
const H     = Q * 2;              // half note     = 0.938s
const BAR   = Q * 4;              // bar           = 1.875s
const E     = Q / 2;              // eighth note   = 0.234s
const S     = Q / 4;              // sixteenth note= 0.117s
const T3    = Q * (2/3);          // triplet unit  = 0.313s  (3 per half note)

const SECTION_BARS = 64;
const TOTAL_BARS   = SECTION_BARS * 5; // 320 bars = 10 min

// ─────────────────────────────────────────────────────────────────────────────
// Note frequencies
// ─────────────────────────────────────────────────────────────────────────────
const C2=65.41, G2=98.0, A2=110.0, F2=87.31;
const C3=130.81, E3=164.81, G3=196.0, A3=220.0, B3=246.94, F3=174.61;
const C4=261.63, D4=293.66, E4=329.63, F4=349.23, G4=392.0, A4=440.0, B4=493.88;
const C5=523.25, D5=587.33, E5=659.25, G5=783.99, A5=880.0;

// ─────────────────────────────────────────────────────────────────────────────
// Chord backing (4-bar cycle: C → Am → F → G)
// ─────────────────────────────────────────────────────────────────────────────
const CHORDS = [
  [C4, E4, G4],
  [A3, C4, E4],
  [F3, A3, C4],
  [G3, B3, D4],
];
const BASS = [C2, A2, F2, G2];

// ─────────────────────────────────────────────────────────────────────────────
// Arpeggio — 8 sixteenth notes per bar, simple triad up-down
// ─────────────────────────────────────────────────────────────────────────────
const ARP = [
  [C4, E4, G4, C5, G4, E4, C4, E4],
  [A3, C4, E4, A4, E4, C4, A3, C4],
  [F3, A3, C4, F4, C4, A3, F3, A3],
  [G3, B3, D4, G4, D4, B3, G3, B3],
];

// ─────────────────────────────────────────────────────────────────────────────
// THEME 1 — "Quest"
// A classic 4-bar video game motif. Each note is clearly spaced.
// Played on: square wave (chiptune feel)
//
// Bar 1 (C maj):  C5 · · E5 · · G5 · C5  (quarter C, quarter E, quarter G, quarter C)
// Bar 2 (A min):  A4 · · · C5 · E5 · ·   (half A, quarter C, quarter E — yearning)
// Bar 3 (F maj):  F4 · A4 · C5 · D5 ·    (walk up the F chord + passing D)
// Bar 4 (G maj):  G4 · · · · G5 · · E5   (long G, leap to G5, step to E5 — open cadence)
// ─────────────────────────────────────────────────────────────────────────────
// Each entry: { n: freq, o: beat-offset-in-quarters, d: duration-in-quarters }
const THEME1 = [
  [ {n:C5,o:0,d:0.85}, {n:E5,o:1,d:0.85}, {n:G5,o:2,d:0.85}, {n:C5,o:3,d:0.85} ],
  [ {n:A4,o:0,d:1.8},  {n:C5,o:2,d:0.85}, {n:E5,o:3,d:0.85} ],
  [ {n:F4,o:0,d:0.85}, {n:A4,o:1,d:0.85}, {n:C5,o:2,d:0.85}, {n:D5,o:3,d:0.85} ],
  [ {n:G4,o:0,d:1.8},  {n:G5,o:2,d:0.5},  {n:E5,o:3,d:1.8} ],
];

// ─────────────────────────────────────────────────────────────────────────────
// THEME 2 — "Victory"
// More energetic, leaps and a rising figure. Also 4 bars.
//
// Bar 1 (C maj):  E5 G5 · C5 · G5 E5 ·   (bouncy: triplet feel E–G–C then step down)
// Bar 2 (A min):  A5 · E5 · C5 · A4 ·    (descend the A minor chord — heroic drop)
// Bar 3 (F maj):  F4 A4 C5 · · A4 G4 F4  (climb up F, walk back down)
// Bar 4 (G maj):  D5 · B4 · G4 · · ·     (resolve down to G — satisfied ending)
// ─────────────────────────────────────────────────────────────────────────────
const THEME2 = [
  [ {n:E5,o:0,d:0.45}, {n:G5,o:0.5,d:0.45}, {n:C5,o:1,d:0.85}, {n:G5,o:2,d:0.45}, {n:E5,o:2.5,d:0.45}, {n:C5,o:3,d:0.85} ],
  [ {n:A5,o:0,d:0.85}, {n:E5,o:1,d:0.85},   {n:C5,o:2,d:0.85}, {n:A4,o:3,d:0.85} ],
  [ {n:F4,o:0,d:0.45}, {n:A4,o:0.5,d:0.45}, {n:C5,o:1,d:0.85}, {n:A4,o:2,d:0.45}, {n:G4,o:2.5,d:0.45}, {n:F4,o:3,d:0.85} ],
  [ {n:D5,o:0,d:0.85}, {n:B4,o:1,d:0.85},   {n:G4,o:2,d:1.8} ],
];

// Harmony for Theme 1 — a diatonic 3rd below, same rhythm
const THEME1_HARM = [
  [ {n:A4,o:0,d:0.85}, {n:C5,o:1,d:0.85}, {n:E5,o:2,d:0.85}, {n:A4,o:3,d:0.85} ],
  [ {n:F4,o:0,d:1.8},  {n:A4,o:2,d:0.85}, {n:C5,o:3,d:0.85} ],
  [ {n:D4,o:0,d:0.85}, {n:F4,o:1,d:0.85}, {n:A4,o:2,d:0.85}, {n:B4,o:3,d:0.85} ],
  [ {n:E4,o:0,d:1.8},  {n:E5,o:2,d:0.5},  {n:C5,o:3,d:1.8} ],
];

// ─────────────────────────────────────────────────────────────────────────────
// Low-level audio helpers
// ─────────────────────────────────────────────────────────────────────────────
function playNote(freq, type, t, durSec, vol, dest) {
  if (!freq || vol <= 0) return;
  try {
    const ac  = getCtx();
    const osc = ac.createOscillator();
    const g   = ac.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    // Short attack (2ms), hold, then short release
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.012);
    g.gain.setValueAtTime(vol, t + durSec - 0.04);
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
    osc.frequency.setValueAtTime(180, t);
    osc.frequency.exponentialRampToValueAtTime(30, t + 0.25);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.3);
    osc.connect(g); g.connect(dest);
    osc.start(t); osc.stop(t + 0.35);
  } catch {}
}

function playSnare(t, vol, dest) {
  try {
    const ac  = getCtx();
    const len = Math.floor(ac.sampleRate * 0.12);
    const buf = ac.createBuffer(1, len, ac.sampleRate);
    const d   = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len) * (1 - i / len);
    const src = ac.createBufferSource();
    src.buffer = buf;
    const flt = ac.createBiquadFilter();
    flt.type = "bandpass"; flt.frequency.value = 2500; flt.Q.value = 0.8;
    const g = ac.createGain(); g.gain.value = vol;
    src.connect(flt); flt.connect(g); g.connect(dest);
    src.start(t);
  } catch {}
}

function playHat(t, vol, dest) {
  try {
    const ac  = getCtx();
    const len = Math.floor(ac.sampleRate * 0.028);
    const buf = ac.createBuffer(1, len, ac.sampleRate);
    const d   = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3);
    const src = ac.createBufferSource();
    src.buffer = buf;
    const flt = ac.createBiquadFilter();
    flt.type = "highpass"; flt.frequency.value = 10000;
    const g = ac.createGain(); g.gain.value = vol;
    src.connect(flt); flt.connect(g); g.connect(dest);
    src.start(t);
  } catch {}
}

// ─────────────────────────────────────────────────────────────────────────────
// Theme scheduler helper
// ─────────────────────────────────────────────────────────────────────────────
function scheduleTheme(phrase, barStart, vol, type, dest) {
  phrase.forEach(({ n, o, d }) => {
    playNote(n, type, barStart + o * Q, d * Q, vol, dest);
  });
}

// ─────────────────────────────────────────────────────────────────────────────
// Per-bar scheduler
// ─────────────────────────────────────────────────────────────────────────────
function scheduleBar(barIdx, barStart, dest) {
  const section  = Math.floor(barIdx / SECTION_BARS); // 0–4
  const chordIdx = barIdx % 4;
  const chord    = CHORDS[chordIdx];
  const bassFreq = BASS[chordIdx];
  const arp      = ARP[chordIdx];
  const melBar   = barIdx % 4; // which of the 4 bars in a theme phrase

  // ── Pad chord (whole note, very soft — background colour only) ─────────────
  const padVol = [0.03, 0.04, 0.055, 0.065, 0.03][section];
  chord.forEach(f => playNote(f, "triangle", barStart, BAR * 0.97, padVol, dest));

  // ── Bass line ───────────────────────────────────────────────────────────────
  if (section === 0) {
    // Intro: quarter notes, simple root
    for (let i = 0; i < 4; i++)
      playNote(bassFreq, "triangle", barStart + i * Q, Q * 0.78, 0.18, dest);
  } else if (section === 1 || section === 4) {
    // Theme 1 section: bouncy 8th-note bass (root + 5th alternation)
    const fifth = bassFreq * 1.5;
    for (let i = 0; i < 8; i++) {
      const f = i % 2 === 0 ? bassFreq : fifth;
      playNote(f, "triangle", barStart + i * E, E * 0.75, 0.2, dest);
    }
  } else if (section === 2) {
    // Theme 2 section: walking bass pattern
    const walk = [bassFreq, bassFreq*1.122, bassFreq*1.26, bassFreq*1.5];
    for (let i = 0; i < 4; i++)
      playNote(walk[i % walk.length], "triangle", barStart + i * Q, Q * 0.78, 0.22, dest);
  } else {
    // Climax: pulsing 8th notes on root + octave sub
    for (let i = 0; i < 8; i++) {
      playNote(bassFreq,   "sawtooth", barStart + i * E, E * 0.7, 0.22, dest);
      playNote(bassFreq/2, "sine",     barStart + i * E, E * 0.7, 0.1,  dest);
    }
  }

  // ── Arpeggio (8 sixteenth steps, every other 16th = 8th note feel) ─────────
  const arpVol = [0.03, 0.038, 0.045, 0.055, 0.03][section];
  for (let s = 0; s < 8; s++)
    playNote(arp[s], "triangle", barStart + s * E, E * 0.65, arpVol, dest);

  // ── Melody ──────────────────────────────────────────────────────────────────
  if (section === 1) {
    // Theme 1 only, square wave (classic Game Boy lead)
    scheduleTheme(THEME1[melBar], barStart, 0.13, "square", dest);
  } else if (section === 2) {
    // Theme 2, triangle wave (warmer)
    scheduleTheme(THEME2[melBar], barStart, 0.13, "triangle", dest);
  } else if (section === 3) {
    // Climax: alternate themes every 4 bars
    const useTheme1 = Math.floor(barIdx / 4) % 2 === 0;
    const theme = useTheme1 ? THEME1[melBar] : THEME2[melBar];
    scheduleTheme(theme, barStart, 0.15, "square", dest);
    // Add harmony on Theme 1 bars
    if (useTheme1)
      scheduleTheme(THEME1_HARM[melBar], barStart, 0.07, "sine", dest);
  } else if (section === 4) {
    // Outro: soft reprise of Theme 1
    scheduleTheme(THEME1[melBar], barStart, 0.07, "triangle", dest);
  }

  // ── Drums ───────────────────────────────────────────────────────────────────
  // Kick pattern: beat 1 always. Beat 3 from section 1+. Fill beats in climax.
  const kv = [0.3, 0.45, 0.5, 0.6, 0.28][section];
  const sv = [0,   0.3,  0.38, 0.48, 0.22][section];
  const hv = [0.05, 0.065, 0.075, 0.09, 0.05][section];

  // Kick
  playKick(barStart, kv, dest);
  if (section >= 1) playKick(barStart + Q * 2, kv * 0.9, dest);
  // Snare on 2 and 4 (from section 1)
  if (section >= 1) {
    playSnare(barStart + Q,     sv, dest);
    playSnare(barStart + Q * 3, sv, dest);
  }
  // Hi-hats: 8th notes (steady pulse)
  for (let s = 0; s < 8; s++) playHat(barStart + s * E, hv, dest);
  // Climax section: add offbeat 16th hat accents
  if (section === 3) {
    for (let s = 0; s < 16; s++) {
      if (s % 2 !== 0) playHat(barStart + s * S, hv * 0.5, dest);
    }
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
    masterGain.gain.value = 0.55;
    masterGain.connect(ac.destination);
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
      masterGain.gain.linearRampToValueAtTime(0, ac.currentTime + 1.5);
    }
  } catch {}
  masterGain = null;
  _barIndex  = 0;
}

// ─────────────────────────────────────────────────────────────────────────────
// UI sound effects (one-shot beeps)
// ─────────────────────────────────────────────────────────────────────────────
function beep({ freq = 440, type = "sine", duration = 0.15, volume = 0.3, decay = 0.1 }) {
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
      setTimeout(() => beep({ freq: f, type: "triangle", duration: 0.12, volume: 0.22 }), i * 80));
  },
  questComplete() {
    [C5, E5, G5, C5*2].forEach((f, i) =>
      setTimeout(() => beep({ freq: f, type: "triangle", duration: i === 3 ? 0.4 : 0.15, volume: 0.28 }), i * 90));
  },
  motivationPing() {
    beep({ freq: 880, type: "sine", duration: 0.07, volume: 0.13 });
    setTimeout(() => beep({ freq: 1100, type: "sine", duration: 0.1, volume: 0.1 }), 75);
  },
  timerDone() {
    [C5, E5, G5, C5*2, E5*2].forEach((f, i) =>
      setTimeout(() => beep({ freq: f, type: "square", duration: 0.1, volume: 0.18 }), i * 65));
  },
  levelUp() {
    [C4,E4,G4,C5,E5,G5,C5*2].forEach((f, i) =>
      setTimeout(() => beep({ freq: f, type: "triangle", duration: 0.16, volume: 0.25 }), i * 55));
  },
  tabClick() { beep({ freq: 660, type: "sine", duration: 0.04, volume: 0.09 }); },
  reroll() {
    [A4, C5, E5, A5].forEach((f, i) =>
      setTimeout(() => beep({ freq: f, type: "sawtooth", duration: 0.06, volume: 0.1 }), i * 45));
  },
  achievement() {
    [G4, C5, E5, G5, C5*2].forEach((f, i) =>
      setTimeout(() => beep({ freq: f, type: "triangle", duration: 0.18, volume: 0.2 }), i * 75));
  },
  ambientStart: startMusic,
  ambientStop:  stopMusic,
  get ambientRunning() { return musicInterval !== null; },
};