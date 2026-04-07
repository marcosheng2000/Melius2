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

// ── 10-Minute Motivating Music Loop ─────────────────────────────────────────
// 5 Phases × 32 bars each = 160 bars total
// @ BPM 112: 1 bar ≈ 2.14s → 160 bars ≈ 342s ≈ 5.7 min
// We use BPM 100 to get ~3.84s/bar → 160 bars ≈ 614s ≈ 10.2 min ✓
//
// Phase 1 (bars  1-32): Gentle intro — soft pads, light arp, minimal kick
// Phase 2 (bars 33-64): Build — melody enters, quarter-note bass, snare added
// Phase 3 (bars 65-96): Peak/Drop — 4-on-floor kick, power bass, full drums
// Phase 4 (bars 97-128): Epic climax — layered melody, extra harmony, fast hats
// Phase 5 (bars 129-160): Cool-down & outro — strips back to pads + arp, fades gently
// Then loops back to Phase 1.

const BPM = 100;
const BEAT = 60 / BPM;      // ~0.6s
const BAR  = BEAT * 4;       // ~2.4s
const TOTAL_BARS = 160;      // 160 × 2.4s = 384s ≈ 6.4 min — use BPM 96 for exactly 10 min

// Recalculate with BPM 96 to hit ~10 min:
// 160 bars × (4 × 60/96)s = 160 × 2.5s = 400s ≈ 6.67 min
// For 10 min we need 160 bars × BAR = 600s → BAR = 3.75s → BPM = 4×60/3.75 = 64 BPM (too slow)
// Better: 240 bars × 2.5s = 600s. Use TOTAL_BARS = 240, 48 bars per phase, BPM = 96.
// Phase durations: 48 bars × 2.5s = 120s = 2 min per phase × 5 phases = 10 min ✓

const BPM2  = 96;
const BEAT2 = 60 / BPM2;    // 0.625s
const BAR2  = BEAT2 * 4;    // 2.5s
const BARS_PER_PHASE = 48;
const TOTAL_BARS2 = BARS_PER_PHASE * 5; // 240 bars = 10 min

// ── Notes ───────────────────────────────────────────────────────────────────
const C3 = 130.81, D3 = 146.83, E3 = 164.81, F3 = 174.61, G3 = 196.0, A3 = 220.0, B3 = 246.94;
const C4 = 261.63, D4 = 293.66, E4 = 329.63, F4 = 349.23, G4 = 392.0,  A4 = 440.0,  B4 = 493.88;
const C5 = 523.25, D5 = 587.33, E5 = 659.25, F5 = 698.46, G5 = 783.99, A5 = 880.0;
const C2 = 65.41, D2 = 73.42, E2 = 82.41, F2 = 87.31, G2 = 98.0, A2 = 110.0;

// Chord progression (C - Am - F - G) × 4 = 16 bar cycle, repeats
const CHORDS = [
  [C4, E4, G4],   // C maj
  [A3, C4, E4],   // A min
  [F3, A3, C4],   // F maj
  [G3, B3, D4],   // G maj
];
const BASS_ROOT = [C2, A2, F2, G2];

// Arpeggios per chord (16 steps = 16th notes)
const ARP = [
  [C4,E4,G4,C5,G4,E4,G4,C4, C5,E4,G4,E5,G4,C5,E4,G4],
  [A3,C4,E4,A4,E4,C4,E4,A3, A4,C4,E4,C5,E4,A4,C4,E4],
  [F3,A3,C4,F4,C4,A3,C4,F3, F4,A3,C4,A4,C4,F4,A3,C4],
  [G3,B3,D4,G4,D4,B3,D4,G3, G4,B3,D4,B4,D4,G4,B3,D4],
];

// ══════════════════════════════════════════════════════════════════════════
// Melody scheduling uses two formats per bar entry:
//   { notes: [...], rhythm: [...] }
//   notes: array of frequencies (0 = rest)
//   rhythm: array of beat offsets in units of BEAT2 (quarter note = 1.0)
//
// Standard 8th notes: offsets 0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5
// Triplets (3 in space of 2): offsets e.g. 0, 0.667, 1.333  (one group per beat)
// ══════════════════════════════════════════════════════════════════════════

// THEME A — "Dawn" — lyrical, flowing, with triplet ornaments
// Chord backing: C  Am  F  G
const MELODY_A = [
  // bar 1 over C:  E–G–C' quarter feel, then triplet flourish G–E–D, land on C
  { notes: [E5, G5, C5, G5,E5,D5, C5,  0 ],
    rhythm: [0,  0.5, 1,  2, 2.333,2.667, 3, 3.5] },
  // bar 2 over Am: A quarter, triplet C–D–E, G half note feel
  { notes: [A4, C5,D5,E5,  G5,  0,  E5,  0 ],
    rhythm: [0,  1, 1.333,1.667, 2,  2.5,  3,  3.5] },
  // bar 3 over F:  F–A step, triplet A–C–D, resolve to C
  { notes: [F4,  A4, A4,C5,D5,  C5,  0,  0 ],
    rhythm: [0,  0.5,  1,1.333,1.667,  2.5,  3,  3.5] },
  // bar 4 over G:  G–B–D rise, triplet D–E–D, G cadence
  { notes: [G4, B4, D5, D5,E5,D5, G4,  0 ],
    rhythm: [0,  0.5,  1,  2,2.333,2.667,  3,  3.5] },
];

// THEME B — "Hero Run" — punchy, rhythmic, energetic
// Same chord backing: C  Am  F  G
const MELODY_B = [
  // bar 1 over C:  short–short–long feel  C–E–G–(rest)–C'
  { notes: [C5, E5, G5,  0,  C5,  0,  G4,  0 ],
    rhythm: [0, 0.5,  1, 1.5,  2,  2.5,  3,  3.5] },
  // bar 2 over Am: A–C–E triplet, then long E, step down D–C
  { notes: [A4,C5,E5, E5,  0, D5, C5,  0 ],
    rhythm: [0, 0.333,0.667, 1, 1.5, 2, 2.5, 3] },
  // bar 3 over F:  syncopated — F on 1, skip to A on 2.5, triplet up C–D–F
  { notes: [F4,  0, A4,  0, C5,D5,F5,  0 ],
    rhythm: [0, 0.5,  1, 1.5, 2,2.333,2.667, 3] },
  // bar 4 over G:  G–B–D climb, triplet G–A–B, resolve down to G
  { notes: [G4, B4, D5, G5,A4,B4, G4,  0 ],
    rhythm: [0,  0.5,  1,  2,2.333,2.667,  3,  3.5] },
];

// Harmony — diatonic 3rd below MELODY_A, same rhythm
const HARMONY_A = [
  { notes: [C5, E5, A4, E5,C5,B4, A4,  0 ],
    rhythm: [0,  0.5, 1,  2, 2.333,2.667, 3, 3.5] },
  { notes: [F4, A4,B4,C5,  E5,  0,  C5,  0 ],
    rhythm: [0,  1, 1.333,1.667, 2,  2.5,  3,  3.5] },
  { notes: [D4,  F4, F4,A4,B4,  A4,  0,  0 ],
    rhythm: [0,  0.5,  1,1.333,1.667,  2.5,  3,  3.5] },
  { notes: [E4, G4, B4, B4,C5,B4, E4,  0 ],
    rhythm: [0,  0.5,  1,  2,2.333,2.667,  3,  3.5] },
];

// ── Helpers ──────────────────────────────────────────────────────────────────
function playNote(freq, type, t, dur, vol, dest) {
  if (!freq || vol <= 0) return;
  try {
    const ac = getCtx();
    const osc = ac.createOscillator();
    const g   = ac.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(vol, t + Math.min(0.025, dur * 0.1));
    g.gain.exponentialRampToValueAtTime(0.001, t + dur * 0.92);
    osc.connect(g); g.connect(dest);
    osc.start(t); osc.stop(t + dur + 0.05);
  } catch {}
}

function playKick(t, vol, dest) {
  try {
    const ac = getCtx();
    const osc = ac.createOscillator();
    const g   = ac.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(200, t);
    osc.frequency.exponentialRampToValueAtTime(35, t + 0.22);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.28);
    osc.connect(g); g.connect(dest);
    osc.start(t); osc.stop(t + 0.32);
  } catch {}
}

function playSnare(t, vol, dest) {
  try {
    const ac = getCtx();
    const sz  = Math.floor(ac.sampleRate * 0.14);
    const buf = ac.createBuffer(1, sz, ac.sampleRate);
    const d   = buf.getChannelData(0);
    for (let i = 0; i < sz; i++) d[i] = (Math.random()*2-1) * Math.pow(1 - i/sz, 1.8);
    const src = ac.createBufferSource();
    src.buffer = buf;
    const flt = ac.createBiquadFilter();
    flt.type = "bandpass"; flt.frequency.value = 2800; flt.Q.value = 0.7;
    const g = ac.createGain(); g.gain.value = vol;
    src.connect(flt); flt.connect(g); g.connect(dest);
    src.start(t);
  } catch {}
}

function playHihat(t, vol, dest) {
  try {
    const ac = getCtx();
    const sz  = Math.floor(ac.sampleRate * 0.035);
    const buf = ac.createBuffer(1, sz, ac.sampleRate);
    const d   = buf.getChannelData(0);
    for (let i = 0; i < sz; i++) d[i] = (Math.random()*2-1) * Math.pow(1 - i/sz, 4);
    const src = ac.createBufferSource();
    src.buffer = buf;
    const flt = ac.createBiquadFilter();
    flt.type = "highpass"; flt.frequency.value = 9000;
    const g = ac.createGain(); g.gain.value = vol;
    src.connect(flt); flt.connect(g); g.connect(dest);
    src.start(t);
  } catch {}
}

// ── Bar scheduler ─────────────────────────────────────────────────────────
function scheduleBar(barIdx, barStart, dest) {
  const phase = Math.floor(barIdx / BARS_PER_PHASE) + 1; // 1–5
  const chordIdx = barIdx % 4;
  const chord    = CHORDS[chordIdx];
  const bassFreq = BASS_ROOT[chordIdx];
  const arp      = ARP[chordIdx];

  // Which melody phrase (changes every 4 bars)
  const melBar   = barIdx % 4;
  const melSet   = (Math.floor(barIdx / 4) % 2 === 0) ? MELODY_A : MELODY_B;
  const mel      = melSet[melBar];
  const harm     = HARMONY_A[melBar];

  const B = BEAT2;

  // ── Chord pad ─────────────────────────────────────────────────────────────
  const padTypes = ["triangle","triangle","triangle","sawtooth","sawtooth"];
  const padVols  = [0.035, 0.05, 0.065, 0.08, 0.04];
  chord.forEach(f => {
    playNote(f, padTypes[phase-1], barStart, BAR2 * 0.96, padVols[phase-1], dest);
  });
  // Phase 4: add octave chord stabs on beat 1 & 3
  if (phase === 4) {
    chord.forEach(f => {
      playNote(f*2, "triangle", barStart,          B*0.3, 0.04, dest);
      playNote(f*2, "triangle", barStart + B*2,    B*0.3, 0.04, dest);
    });
  }

  // ── Bass line ─────────────────────────────────────────────────────────────
  if (phase === 1) {
    // Half notes
    playNote(bassFreq, "triangle", barStart,       B*2*0.9, 0.12, dest);
    playNote(bassFreq, "triangle", barStart + B*2, B*2*0.9, 0.12, dest);
  } else if (phase === 2) {
    // Quarter notes
    for (let i = 0; i < 4; i++)
      playNote(bassFreq, "triangle", barStart + i*B, B*0.8, 0.17, dest);
  } else if (phase === 3) {
    // 8th notes + sub octave
    for (let i = 0; i < 8; i++) {
      const v = i%2===0 ? 0.22 : 0.14;
      playNote(bassFreq,   "sawtooth", barStart + i*(B/2), B*0.42, v,    dest);
      playNote(bassFreq/2, "sine",     barStart + i*(B/2), B*0.42, 0.09, dest);
    }
  } else if (phase === 4) {
    // 16th note pumping bass — peak intensity
    for (let i = 0; i < 16; i++) {
      const v = i%4===0 ? 0.26 : i%2===0 ? 0.18 : 0.1;
      playNote(bassFreq,   "sawtooth", barStart + i*(B/4), B*0.22, v,    dest);
      playNote(bassFreq/2, "sine",     barStart + i*(B/4), B*0.22, 0.1,  dest);
    }
  } else {
    // Phase 5: back to quarter notes, softer
    for (let i = 0; i < 4; i++)
      playNote(bassFreq, "triangle", barStart + i*B, B*0.75, 0.1, dest);
  }

  // ── Arpeggio (16th notes) ─────────────────────────────────────────────────
  const arpVols  = [0.028, 0.04, 0.055, 0.07, 0.035];
  const arpTypes = ["triangle","triangle","square","square","triangle"];
  for (let s = 0; s < 16; s++)
    playNote(arp[s], arpTypes[phase-1], barStart + s*(B/4), B*0.22, arpVols[phase-1], dest);

  // ── Melody (phase 2+) ─────────────────────────────────────────────────────
  const scheduleMel = (phrase, vol, type) => {
    phrase.notes.forEach((f, i) => {
      if (!f) return;
      const t = barStart + phrase.rhythm[i] * B;
      // note duration = gap to next note, capped at a quarter note
      const nextT = phrase.rhythm[i+1] !== undefined
        ? barStart + phrase.rhythm[i+1] * B
        : barStart + BAR2;
      const dur = Math.min((nextT - t) * 0.85, B * 0.9);
      playNote(f, type, t, dur, vol, dest);
    });
  };

  if (phase >= 2 && phase <= 4) {
    const melVols = [0, 0.07, 0.1, 0.13, 0];
    scheduleMel(mel, melVols[phase-1], "triangle");
  }
  if (phase === 5) {
    scheduleMel(mel, 0.04, "triangle");
  }

  // ── Harmony layer (phase 3 & 4) ───────────────────────────────────────────
  if (phase === 3 || phase === 4) {
    const hVol = phase === 3 ? 0.05 : 0.08;
    scheduleMel(harm, hVol, "sine");
  }

  // ── Counter melody (phase 4 only — play melody notes an octave up) ────────
  if (phase === 4) {
    mel.notes.forEach((f, i) => {
      if (!f || i % 2 !== 0) return;
      const t = barStart + mel.rhythm[i] * B;
      playNote(f * 2, "sine", t, B * 0.28, 0.04, dest);
    });
  }

  // ── Drums ─────────────────────────────────────────────────────────────────
  const kickVols  = [0.22, 0.35, 0.5,  0.6,  0.2];
  const snareVols = [0,    0.22, 0.36, 0.45, 0.15];
  const hatVols   = [0.04, 0.055, 0.07, 0.09, 0.04];
  const kv = kickVols[phase-1];
  const sv = snareVols[phase-1];
  const hv = hatVols[phase-1];

  if (phase === 1) {
    playKick(barStart, kv, dest);
    playKick(barStart + B*2, kv*0.75, dest);
  } else if (phase === 2) {
    playKick(barStart, kv, dest);
    playKick(barStart + B*2, kv, dest);
    playSnare(barStart + B,   sv, dest);
    playSnare(barStart + B*3, sv, dest);
  } else if (phase === 3 || phase === 4) {
    // 4-on-the-floor
    for (let i = 0; i < 4; i++) playKick(barStart + i*B, kv, dest);
    playSnare(barStart + B,   sv, dest);
    playSnare(barStart + B*3, sv, dest);
    // Offbeat accent
    playSnare(barStart + B*1.5, sv*0.4, dest);
    if (phase === 4) {
      // Extra kick fills on 8th notes 5 & 7
      playKick(barStart + B*1.0, kv*0.5, dest);
      playKick(barStart + B*1.5, kv*0.5, dest);
      playKick(barStart + B*3.5, kv*0.5, dest);
    }
  } else {
    // Phase 5: gentle kick on 1 & 3, soft snare
    playKick(barStart, kv, dest);
    playKick(barStart + B*2, kv, dest);
    playSnare(barStart + B,   sv, dest);
    playSnare(barStart + B*3, sv, dest);
  }

  // Hi-hats: 8th notes
  for (let s = 0; s < 8; s++) playHihat(barStart + s*(B/2), hv, dest);
  // Phase 3+: add 16th hi-hats on offbeats
  if (phase >= 3) {
    for (let s = 0; s < 16; s++) {
      if (s%2!==0) playHihat(barStart + s*(B/4), hv*0.45, dest);
    }
  }
  // Phase 4: additional 32nd note rush on last beat
  if (phase === 4) {
    for (let s = 0; s < 8; s++)
      playHihat(barStart + B*3 + s*(B/8), hv*0.3, dest);
  }
}

// ── Music engine ──────────────────────────────────────────────────────────
let musicInterval = null;
let masterGain    = null;
let _barIndex     = 0;

function startMusic() {
  if (musicInterval) return;
  try {
    const ac = getCtx();
    masterGain = ac.createGain();
    masterGain.gain.value = 0.58;
    masterGain.connect(ac.destination);
    _barIndex = 0;

    const barMs = BAR2 * 1000; // ms per bar

    scheduleBar(_barIndex, ac.currentTime + 0.05, masterGain);
    _barIndex++;

    musicInterval = setInterval(() => {
      if (_barIndex >= TOTAL_BARS2) _barIndex = 0; // loop back
      const ac2 = getCtx();
      scheduleBar(_barIndex, ac2.currentTime + 0.05, masterGain);
      _barIndex++;
    }, barMs);
  } catch {}
}

function stopMusic() {
  if (musicInterval) { clearInterval(musicInterval); musicInterval = null; }
  try {
    if (masterGain) {
      const ac = getCtx();
      masterGain.gain.setValueAtTime(masterGain.gain.value, ac.currentTime);
      masterGain.gain.linearRampToValueAtTime(0, ac.currentTime + 1.2);
    }
  } catch {}
  masterGain = null;
  _barIndex  = 0;
}

export const Sounds = {
  questStart() {
    [261, 329, 392, 523].forEach((f, i) =>
      setTimeout(() => beep({ freq: f, type: "triangle", duration: 0.15, volume: 0.25 }), i * 70));
  },
  questComplete() {
    [{ f:523,t:0 },{ f:659,t:100 },{ f:784,t:200 },{ f:1047,t:300,dur:0.4 }]
      .forEach(({ f, t, dur=0.2 }) =>
        setTimeout(() => beep({ freq: f, type: "triangle", duration: dur, volume: 0.3 }), t));
  },
  motivationPing() {
    beep({ freq: 880, type: "sine", duration: 0.08, volume: 0.15 });
    setTimeout(() => beep({ freq: 1100, type: "sine", duration: 0.12, volume: 0.12 }), 80);
  },
  timerDone() {
    [523,659,784,1047,1319].forEach((f,i) =>
      setTimeout(() => beep({ freq: f, type: "square", duration: 0.12, volume: 0.2 }), i*60));
  },
  levelUp() {
    [261,330,392,494,523,659,784,1047].forEach((f,i) =>
      setTimeout(() => beep({ freq: f, type: "triangle", duration: 0.18, volume: 0.28 }), i*50));
  },
  tabClick() { beep({ freq: 660, type: "sine", duration: 0.05, volume: 0.1 }); },
  reroll() {
    [440,550,440,660,550,880].forEach((f,i) =>
      setTimeout(() => beep({ freq: f, type: "sawtooth", duration: 0.07, volume: 0.12 }), i*40));
  },
  achievement() {
    [784,988,1175,1568].forEach((f,i) =>
      setTimeout(() => beep({ freq: f, type: "triangle", duration: 0.2, volume: 0.22 }), i*80));
  },
  ambientStart: startMusic,
  ambientStop:  stopMusic,
  get ambientRunning() { return musicInterval !== null; },
};