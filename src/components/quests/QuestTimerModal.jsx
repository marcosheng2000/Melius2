/**
 * Quest Timer Modal
 * - Flüssige Progress Bar (0–100%)
 * - Motivations-Messages bei 25/50/75%
 * - Pausiert bei Tab-Wechsel
 * - Abschluss übergibt an QuestCompletionScreen
 */
import React, { useState, useEffect, useRef, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, Play, Pause } from "lucide-react";
import { DIFFICULTY_TIERS } from "@/lib/questGenerator";

const QUIT_MESSAGES = [
  { msg: "Wirklich aufgeben? Du warst so nah dran! 💪", emoji: "😤" },
  { msg: "Dein zukünftiges Ich wird dankbar sein, wenn du weitermachst.", emoji: "🌟" },
  { msg: "Champions hören nicht auf, wenn es schwer wird.", emoji: "🏆" },
  { msg: "Nur noch ein paar Minuten – du schaffst das!", emoji: "⚡" },
  { msg: "Jeder Schritt zählt. Gib nicht auf!", emoji: "🔥" },
];

const TIER_BG = {
  effortless:  "from-emerald-950 to-emerald-900/60 border-emerald-700/40",
  everyday:    "from-sky-950 to-sky-900/60 border-sky-700/40",
  hard:        "from-orange-950 to-orange-900/60 border-orange-700/40",
  unbreakable: "from-red-950 to-red-900/60 border-red-700/40",
};
const TIER_RING = {
  effortless:  "#10b981",
  everyday:    "#38bdf8",
  hard:        "#f97316",
  unbreakable: "#ef4444",
};
const TIER_BAR = {
  effortless:  "bg-emerald-500",
  everyday:    "bg-sky-500",
  hard:        "bg-orange-500",
  unbreakable: "bg-red-500",
};

const MOTIVATION_MESSAGES = {
  25: [
    "Gut gestartet! Weiter so. 💪",
    "Ein Viertel geschafft – du rockst!",
    "Der Anfang ist getan. Fokus!",
  ],
  50: [
    "Halbzeit! Du schaffst das. 🔥",
    "Die Hälfte ist durch – stark!",
    "Mitten drin und mittendrin. Bleib dran.",
  ],
  75: [
    "Du bist fast da! Nicht aufgeben. ⚡",
    "75%! Noch ein kleiner Schritt.",
    "Die Ziellinie ist in Sicht – alles geben!",
  ],
};

// Zeige Message bei diesen Fortschritts-Punkten
const MESSAGE_TRIGGERS = [0.25, 0.5, 0.75];

export default function QuestTimerModal({ quest, onComplete, onClose }) {
  const totalSeconds = (quest.duration_minutes || 5) * 60;
  const [remaining, setRemaining] = useState(totalSeconds);
  const [running, setRunning] = useState(true);
  const [done, setDone] = useState(false);
  const [motivationMsg, setMotivationMsg] = useState(null);
  const [quitPhase, setQuitPhase] = useState(null); // null | { msgIdx, countdown }
  const quitTimerRef = useRef(null);
  const quitMsgIdxRef = useRef(0);
  const intervalRef = useRef(null);
  const triggeredRef = useRef(new Set());
  const msgTimeoutRef = useRef(null);

  const showMotivation = useCallback((msg) => {
    setMotivationMsg(msg);
    clearTimeout(msgTimeoutRef.current);
    msgTimeoutRef.current = setTimeout(() => setMotivationMsg(null), 3000);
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

      // Check motivation triggers
      for (const trigger of MESSAGE_TRIGGERS) {
        if (progress >= trigger && !triggeredRef.current.has(trigger)) {
          triggeredRef.current.add(trigger);
          const pct = Math.round(trigger * 100);
          const pool = MOTIVATION_MESSAGES[pct] || ["Weiter so! 🔥"];
          const msg = pool[Math.floor(Math.random() * pool.length)];
          setTimeout(() => showMotivation(msg), 0);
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

  // Pause bei Tab-Wechsel
  useEffect(() => {
    const handleVisibility = () => { if (document.hidden) setRunning(false); };
    document.addEventListener("visibilitychange", handleVisibility);
    return () => document.removeEventListener("visibilitychange", handleVisibility);
  }, []);

  useEffect(() => () => clearTimeout(msgTimeoutRef.current), []);
  useEffect(() => () => clearInterval(quitTimerRef.current), []);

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
      if (count <= 0) {
        clearInterval(quitTimerRef.current);
        setQuitPhase(null);
      } else {
        setQuitPhase(prev => prev ? { ...prev, countdown: count } : null);
      }
    }, 1000);
  };

  const confirmQuit = () => {
    clearInterval(quitTimerRef.current);
    setQuitPhase(null);
    onClose();
  };

  const mins = Math.floor(remaining / 60).toString().padStart(2, "0");
  const secs = (remaining % 60).toString().padStart(2, "0");
  const progress = 1 - remaining / totalSeconds;
  const circumference = 2 * Math.PI * 52;
  const tier = DIFFICULTY_TIERS.find(t => t.key === quest.difficulty) || DIFFICULTY_TIERS[1];
  const ringColor = TIER_RING[quest.difficulty] || TIER_RING.everyday;
  const barColor = TIER_BAR[quest.difficulty] || TIER_BAR.everyday;

  // Wenn done → direkt onComplete aufrufen
  useEffect(() => {
    if (done) {
      const t = setTimeout(onComplete, 600);
      return () => clearTimeout(t);
    }
  }, [done, onComplete]);

  return (
    <motion.div
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/80 backdrop-blur-sm"
    >
      <motion.div
        initial={{ y: "100%" }} animate={{ y: 0 }} exit={{ y: "100%" }}
        transition={{ type: "spring", damping: 28, stiffness: 300 }}
        className={`relative w-full max-w-sm mx-auto bg-gradient-to-b ${TIER_BG[quest.difficulty] || TIER_BG.everyday} border rounded-t-3xl sm:rounded-3xl p-6 space-y-5`}
      >
        {/* Header */}
        <div className="flex items-start justify-between">
          <div className="flex-1 pr-3">
            <span className="text-xs font-black uppercase tracking-widest opacity-60">{tier.emoji} {tier.label}</span>
            <h2 className="text-lg font-black text-white mt-1 leading-snug">{quest.title}</h2>
          </div>
          <button onClick={handleCloseClick} className="w-9 h-9 rounded-xl bg-white/10 flex items-center justify-center shrink-0">
            <X className="w-4 h-4 text-white" />
          </button>
        </div>

        {/* Timer Ring */}
        <div className="flex flex-col items-center gap-4">
          <div className="relative w-36 h-36">
            <svg viewBox="0 0 120 120" className="w-full h-full -rotate-90">
              <circle cx="60" cy="60" r="52" fill="none" stroke="rgba(255,255,255,0.1)" strokeWidth="8" />
              <circle
                cx="60" cy="60" r="52" fill="none"
                stroke={ringColor} strokeWidth="8" strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={circumference * (1 - progress)}
                style={{ transition: "stroke-dashoffset 1s linear" }}
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              {done ? (
                <motion.div
                  initial={{ scale: 0 }} animate={{ scale: 1 }}
                  transition={{ type: "spring", damping: 10 }}
                  className="text-4xl"
                >✅</motion.div>
              ) : (
                <>
                  <span className="text-3xl font-black text-white tabular-nums">{mins}:{secs}</span>
                  <span className="text-xs text-white/50 mt-0.5">{running ? "läuft" : "pausiert"}</span>
                </>
              )}
            </div>
          </div>

          {/* Motivations-Message */}
          <AnimatePresence mode="wait">
            {motivationMsg && (
              <motion.div
                key={motivationMsg}
                initial={{ opacity: 0, y: -10, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 10 }}
                transition={{ duration: 0.3 }}
                className="text-sm font-black text-white/90 text-center bg-white/10 px-4 py-2 rounded-xl"
              >
                {motivationMsg}
              </motion.div>
            )}
          </AnimatePresence>

          {!done && (
            <button
              onClick={() => setRunning(r => !r)}
              className="flex items-center gap-2 px-6 py-3 rounded-2xl bg-white/15 hover:bg-white/25 text-white font-bold text-sm transition-all"
            >
              {running ? <><Pause className="w-4 h-4" /> Pause</> : <><Play className="w-4 h-4" /> Fortfahren</>}
            </button>
          )}
        </div>

        {/* Progress Bar */}
        <div className="space-y-2">
          <div className="flex justify-between text-xs text-white/40 font-bold">
            <span>Fortschritt</span>
            <span>{Math.round(progress * 100)}%</span>
          </div>
          <div className="h-2 bg-white/10 rounded-full overflow-hidden">
            <motion.div
              className={`h-full rounded-full ${barColor}`}
              initial={{ width: 0 }}
              animate={{ width: `${progress * 100}%` }}
              transition={{ duration: 1, ease: "linear" }}
            />
          </div>
          {/* Milestone markers */}
          <div className="relative h-1">
            {[0.25, 0.5, 0.75].map(p => (
              <div
                key={p}
                className={`absolute top-0 w-1 h-1 rounded-full -translate-x-1/2 transition-colors ${
                  progress >= p ? "bg-white" : "bg-white/20"
                }`}
                style={{ left: `${p * 100}%` }}
              />
            ))}
          </div>
        </div>

        {/* Rewards */}
        <div className="flex items-center justify-center gap-4 text-sm">
          <span className="text-amber-300 font-bold">🪙 {quest.coin_reward} Coins</span>
          <span className="text-violet-300 font-bold">⚡ {quest.xp_reward} XP</span>
        </div>

        {/* Quit Overlay */}
        <AnimatePresence>
          {quitPhase && (
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="absolute inset-0 rounded-t-3xl sm:rounded-3xl bg-black/80 backdrop-blur-sm flex flex-col items-center justify-center gap-5 px-6"
            >
              <span className="text-5xl">{QUIT_MESSAGES[quitPhase.msgIdx]?.emoji}</span>
              <p className="text-white font-black text-center text-lg leading-snug">
                {QUIT_MESSAGES[quitPhase.msgIdx]?.msg}
              </p>
              <div className="flex flex-col items-center gap-1">
                <p className="text-white/50 text-sm">Quest fortführen in {quitPhase.countdown}s…</p>
                <div className="w-32 h-1.5 bg-white/20 rounded-full overflow-hidden mt-1">
                  <motion.div
                    className="h-full bg-white/60 rounded-full"
                    initial={{ width: "100%" }}
                    animate={{ width: "0%" }}
                    transition={{ duration: 5, ease: "linear" }}
                  />
                </div>
              </div>
              <div className="flex gap-3 w-full">
                <button onClick={() => { clearInterval(quitTimerRef.current); setQuitPhase(null); setRunning(true); }}
                  className="flex-1 py-3 rounded-2xl bg-white/15 hover:bg-white/25 text-white font-bold text-sm transition-all">
                  Weitermachen 💪
                </button>
                <button onClick={confirmQuit}
                  className="px-4 py-3 rounded-2xl bg-red-500/20 hover:bg-red-500/30 text-red-300 font-bold text-sm transition-all">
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