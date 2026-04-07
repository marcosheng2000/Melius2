/**
 * Quest Timer Modal — Fokus-Modus mit Sounds
 */
import React, { useState, useEffect, useRef, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, Play, Pause, Zap } from "lucide-react";
import { DIFFICULTY_TIERS } from "@/lib/questGenerator";
import { Sounds } from "@/lib/sounds";

const QUIT_MESSAGES = [
  { msg: "Wirklich aufgeben? Du warst so nah dran! 💪", emoji: "😤" },
  { msg: "Dein zukünftiges Ich wird dankbar sein.", emoji: "🌟" },
  { msg: "Champions hören nicht auf, wenn es schwer wird.", emoji: "🏆" },
  { msg: "Nur noch ein paar Minuten – du schaffst das!", emoji: "⚡" },
  { msg: "Jeder Schritt zählt. Gib nicht auf!", emoji: "🔥" },
];

const TIER_THEME = {
  effortless:  { bg: "from-emerald-950 to-emerald-900/40", ring: "#10b981", bar: "bg-emerald-500", glow: "shadow-emerald-500/30" },
  everyday:    { bg: "from-sky-950 to-sky-900/40",         ring: "#38bdf8", bar: "bg-sky-500",     glow: "shadow-sky-500/30" },
  hard:        { bg: "from-orange-950 to-orange-900/40",   ring: "#f97316", bar: "bg-orange-500",  glow: "shadow-orange-500/30" },
  unbreakable: { bg: "from-red-950 to-red-900/40",         ring: "#ef4444", bar: "bg-red-500",     glow: "shadow-red-500/30" },
};

const MOTIVATION_MESSAGES = {
  25: ["Gut gestartet! Weiter so. 💪", "Ein Viertel geschafft!", "Fokus bleibt – du rockst!"],
  50: ["Halbzeit! Du schaffst das. 🔥", "Die Hälfte ist durch – stark!", "Mitten drin. Bleib dran."],
  75: ["Du bist fast da! ⚡", "75%! Noch ein kleiner Schritt.", "Ziellinie in Sicht – alles geben!"],
};

export default function QuestTimerModal({ quest, onComplete, onClose }) {
  const totalSeconds = (quest.duration_minutes || 5) * 60;
  const [remaining, setRemaining] = useState(totalSeconds);
  const [running, setRunning] = useState(true);
  const [done, setDone] = useState(false);
  const [motivationMsg, setMotivationMsg] = useState(null);
  const [quitPhase, setQuitPhase] = useState(null);
  const quitTimerRef = useRef(null);
  const quitMsgIdxRef = useRef(0);
  const intervalRef = useRef(null);
  const triggeredRef = useRef(new Set());
  const msgTimeoutRef = useRef(null);

  const showMotivation = useCallback((msg) => {
    Sounds.motivationPing();
    setMotivationMsg(msg);
    clearTimeout(msgTimeoutRef.current);
    msgTimeoutRef.current = setTimeout(() => setMotivationMsg(null), 3500);
  }, []);

  const tick = useCallback(() => {
    setRemaining(r => {
      if (r <= 1) {
        clearInterval(intervalRef.current);
        setRunning(false);
        setDone(true);
        return 0;
      }
      const newRemaining = r - 1;
      const progress = 1 - newRemaining / totalSeconds;
      for (const trigger of [0.25, 0.5, 0.75]) {
        if (progress >= trigger && !triggeredRef.current.has(trigger)) {
          triggeredRef.current.add(trigger);
          const pct = Math.round(trigger * 100);
          const pool = MOTIVATION_MESSAGES[pct] || ["Weiter so! 🔥"];
          setTimeout(() => showMotivation(pool[Math.floor(Math.random() * pool.length)]), 0);
        }
      }
      return newRemaining;
    });
  }, [totalSeconds, showMotivation]);

  useEffect(() => {
    if (running && !done) {
      intervalRef.current = setInterval(tick, 1000);
    } else {
      clearInterval(intervalRef.current);
    }
    return () => clearInterval(intervalRef.current);
  }, [running, done, tick]);

  useEffect(() => {
    const handleVisibility = () => { if (document.hidden) setRunning(false); };
    document.addEventListener("visibilitychange", handleVisibility);
    return () => document.removeEventListener("visibilitychange", handleVisibility);
  }, []);

  useEffect(() => () => clearTimeout(msgTimeoutRef.current), []);
  useEffect(() => () => clearInterval(quitTimerRef.current), []);

  useEffect(() => {
    if (done) {
      Sounds.timerDone();
      const t = setTimeout(onComplete, 800);
      return () => clearTimeout(t);
    }
  }, [done, onComplete]);

  const handleCloseClick = () => {
    if (done) { onClose(); return; }
    const idx = quitMsgIdxRef.current;
    if (idx >= QUIT_MESSAGES.length) { onClose(); return; }
    setRunning(false);
    setQuitPhase({ msgIdx: idx, countdown: 5 });
    quitMsgIdxRef.current = idx + 1;
    clearInterval(quitTimerRef.current);
    let count = 5;
    quitTimerRef.current = setInterval(() => {
      count--;
      if (count <= 0) { clearInterval(quitTimerRef.current); setQuitPhase(null); }
      else setQuitPhase(prev => prev ? { ...prev, countdown: count } : null);
    }, 1000);
  };

  const confirmQuit = () => { clearInterval(quitTimerRef.current); setQuitPhase(null); onClose(); };

  const mins = Math.floor(remaining / 60).toString().padStart(2, "0");
  const secs = (remaining % 60).toString().padStart(2, "0");
  const progress = 1 - remaining / totalSeconds;
  const circumference = 2 * Math.PI * 54;
  const tier = DIFFICULTY_TIERS.find(t => t.key === quest.difficulty) || DIFFICULTY_TIERS[1];
  const theme = TIER_THEME[quest.difficulty] || TIER_THEME.everyday;

  return (
    <motion.div
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/85 backdrop-blur-md"
    >
      <motion.div
        initial={{ y: "100%" }} animate={{ y: 0 }} exit={{ y: "100%" }}
        transition={{ type: "spring", damping: 28, stiffness: 300 }}
        className={`relative w-full max-w-sm mx-auto bg-gradient-to-b ${theme.bg} border border-white/10 rounded-t-3xl sm:rounded-3xl overflow-hidden`}
      >
        {/* Ambient glow behind ring */}
        <div className={`absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 w-48 h-48 rounded-full blur-3xl opacity-20 pointer-events-none`}
          style={{ background: theme.ring }} />

        <div className="relative p-6 space-y-6">
          {/* Header */}
          <div className="flex items-start justify-between">
            <div className="flex-1 pr-3">
              <div className="flex items-center gap-2">
                <span className="text-base">{tier.emoji}</span>
                <span className="text-xs font-black uppercase tracking-widest text-white/50">{tier.label}</span>
              </div>
              <h2 className="text-lg font-black text-white mt-1.5 leading-snug">{quest.title}</h2>
            </div>
            <button onClick={handleCloseClick}
              className="w-10 h-10 rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center shrink-0 transition-colors">
              <X className="w-4 h-4 text-white" />
            </button>
          </div>

          {/* Timer Ring */}
          <div className="flex flex-col items-center gap-5">
            <div className={`relative w-44 h-44 rounded-full ${done ? `shadow-2xl ${theme.glow}` : ""}`}>
              <svg viewBox="0 0 124 124" className="w-full h-full -rotate-90">
                {/* Track */}
                <circle cx="62" cy="62" r="54" fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="8" />
                {/* Progress */}
                <circle
                  cx="62" cy="62" r="54" fill="none"
                  stroke={theme.ring} strokeWidth="8" strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={circumference * (1 - progress)}
                  style={{ transition: "stroke-dashoffset 1s linear", filter: `drop-shadow(0 0 6px ${theme.ring}88)` }}
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                {done ? (
                  <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }}
                    transition={{ type: "spring", damping: 10 }}
                    className="text-5xl">✅</motion.div>
                ) : (
                  <>
                    <motion.span
                      key={`${mins}:${secs}`}
                      initial={{ opacity: 0.7 }} animate={{ opacity: 1 }}
                      className="text-4xl font-black text-white tabular-nums tracking-tight leading-none"
                    >{mins}:{secs}</motion.span>
                    <span className="text-xs text-white/40 mt-1.5 font-medium">
                      {running ? "fokus" : "pausiert"}
                    </span>
                    <span className="text-xs text-white/30 mt-0.5 tabular-nums">
                      {Math.round(progress * 100)}%
                    </span>
                  </>
                )}
              </div>
            </div>

            {/* Motivation Message */}
            <AnimatePresence mode="wait">
              {motivationMsg && (
                <motion.div key={motivationMsg}
                  initial={{ opacity: 0, y: -8, scale: 0.95 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 8 }}
                  className="text-sm font-black text-white/95 text-center bg-white/12 border border-white/10 px-5 py-2.5 rounded-2xl max-w-xs"
                >
                  {motivationMsg}
                </motion.div>
              )}
            </AnimatePresence>

            {/* Play/Pause */}
            {!done && (
              <button onClick={() => setRunning(r => !r)}
                className="flex items-center gap-2.5 px-8 py-3.5 rounded-2xl bg-white/12 hover:bg-white/20 text-white font-bold text-sm transition-all active:scale-95 border border-white/10">
                {running ? <><Pause className="w-4 h-4" /> Pause</> : <><Play className="w-4 h-4" /> Fortfahren</>}
              </button>
            )}
          </div>

          {/* Progress Bar */}
          <div className="space-y-2">
            <div className="flex justify-between text-xs text-white/30 font-semibold">
              <span>Fortschritt</span>
              <span>{Math.round(progress * 100)}%</span>
            </div>
            <div className="h-2 bg-white/10 rounded-full overflow-hidden">
              <motion.div
                className={`h-full rounded-full ${theme.bar}`}
                style={{ width: `${progress * 100}%`, transition: "width 1s linear" }}
              />
            </div>
            <div className="relative h-2 mt-0.5">
              {[0.25, 0.5, 0.75].map(p => (
                <div key={p}
                  className={`absolute top-0.5 w-1 h-1 rounded-full -translate-x-1/2 transition-all duration-500 ${
                    progress >= p ? "bg-white scale-125" : "bg-white/20"
                  }`}
                  style={{ left: `${p * 100}%` }}
                />
              ))}
            </div>
          </div>

          {/* Rewards */}
          <div className="flex items-center justify-center gap-5 py-1">
            <span className="flex items-center gap-1.5 text-sm font-black text-amber-300">
              <span className="text-base">🪙</span>{quest.coin_reward}
            </span>
            <span className="w-px h-4 bg-white/10" />
            <span className="flex items-center gap-1.5 text-sm font-black text-violet-300">
              <Zap className="w-3.5 h-3.5" />{quest.xp_reward} XP
            </span>
          </div>
        </div>

        {/* Quit Overlay */}
        <AnimatePresence>
          {quitPhase && (
            <motion.div
              initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.97 }}
              className="absolute inset-0 rounded-t-3xl sm:rounded-3xl bg-black/85 backdrop-blur-sm flex flex-col items-center justify-center gap-6 px-7"
            >
              <motion.span
                animate={{ scale: [1, 1.15, 1] }}
                transition={{ duration: 0.6, repeat: 2 }}
                className="text-6xl"
              >{QUIT_MESSAGES[quitPhase.msgIdx]?.emoji}</motion.span>
              <p className="text-white font-black text-center text-xl leading-snug">
                {QUIT_MESSAGES[quitPhase.msgIdx]?.msg}
              </p>
              <div className="flex flex-col items-center gap-2 w-full">
                <p className="text-white/40 text-xs">Fortfahren in {quitPhase.countdown}s</p>
                <div className="w-36 h-1.5 bg-white/15 rounded-full overflow-hidden">
                  <motion.div className="h-full bg-white/50 rounded-full"
                    initial={{ width: "100%" }} animate={{ width: "0%" }}
                    transition={{ duration: 5, ease: "linear" }} />
                </div>
              </div>
              <div className="flex gap-3 w-full">
                <button onClick={() => { clearInterval(quitTimerRef.current); setQuitPhase(null); setRunning(true); }}
                  className="flex-1 py-3.5 rounded-2xl bg-white/12 hover:bg-white/20 text-white font-black text-sm transition-all">
                  💪 Weitermachen
                </button>
                <button onClick={confirmQuit}
                  className="px-5 py-3.5 rounded-2xl bg-red-500/20 hover:bg-red-500/30 text-red-300 font-bold text-sm transition-all">
                  Aufgeben
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </motion.div>
  );
}