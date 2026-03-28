/**
 * Quest Timer Modal – pausiert automatisch wenn Tab/App verlassen wird
 */
import React, { useState, useEffect, useRef, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, Play, Pause, CheckCircle } from "lucide-react";
import { DIFFICULTY_TIERS } from "@/lib/questGenerator";
import confetti from "canvas-confetti";

const TIER_BG = {
  effortless: "from-emerald-950 to-emerald-900/60 border-emerald-700/40",
  everyday:   "from-sky-950 to-sky-900/60 border-sky-700/40",
  hard:       "from-orange-950 to-orange-900/60 border-orange-700/40",
  unbreakable:"from-red-950 to-red-900/60 border-red-700/40",
};
const TIER_RING = {
  effortless: "#10b981",
  everyday:   "#38bdf8",
  hard:       "#f97316",
  unbreakable:"#ef4444",
};

export default function QuestTimerModal({ quest, onComplete, onClose }) {
  const totalSeconds = (quest.duration_minutes || 5) * 60;
  const [remaining, setRemaining] = useState(totalSeconds);
  const [running, setRunning] = useState(true);
  const [done, setDone] = useState(false);
  const intervalRef = useRef(null);

  const tick = useCallback(() => {
    setRemaining(r => {
      if (r <= 1) {
        clearInterval(intervalRef.current);
        setRunning(false);
        setDone(true);
        confetti({ particleCount: 120, spread: 80, origin: { y: 0.5 } });
        return 0;
      }
      return r - 1;
    });
  }, []);

  useEffect(() => {
    if (running) {
      intervalRef.current = setInterval(tick, 1000);
    } else {
      clearInterval(intervalRef.current);
    }
    return () => clearInterval(intervalRef.current);
  }, [running, tick]);

  // Pause wenn Tab verlassen
  useEffect(() => {
    const handleVisibility = () => {
      if (document.hidden) setRunning(false);
    };
    document.addEventListener("visibilitychange", handleVisibility);
    return () => document.removeEventListener("visibilitychange", handleVisibility);
  }, []);

  const mins = Math.floor(remaining / 60).toString().padStart(2, "0");
  const secs = (remaining % 60).toString().padStart(2, "0");
  const progress = 1 - remaining / totalSeconds;
  const circumference = 2 * Math.PI * 52;
  const tier = DIFFICULTY_TIERS.find(t => t.key === quest.difficulty) || DIFFICULTY_TIERS[1];
  const ringColor = TIER_RING[quest.difficulty] || TIER_RING.everyday;

  return (
    <motion.div
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/80 backdrop-blur-sm"
    >
      <motion.div
        initial={{ y: "100%" }} animate={{ y: 0 }} exit={{ y: "100%" }}
        transition={{ type: "spring", damping: 28, stiffness: 300 }}
        className={`w-full max-w-sm mx-auto bg-gradient-to-b ${TIER_BG[quest.difficulty] || TIER_BG.everyday} border rounded-t-3xl sm:rounded-3xl p-6 space-y-6`}
      >
        {/* Header */}
        <div className="flex items-start justify-between">
          <div>
            <span className="text-xs font-black uppercase tracking-widest opacity-60">{tier.emoji} {tier.label}</span>
            <h2 className="text-lg font-black text-white mt-1 leading-snug">{quest.title}</h2>
          </div>
          <button onClick={onClose} className="w-9 h-9 rounded-xl bg-white/10 flex items-center justify-center">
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
                <CheckCircle className="w-12 h-12 text-emerald-400" />
              ) : (
                <>
                  <span className="text-3xl font-black text-white tabular-nums">{mins}:{secs}</span>
                  <span className="text-xs text-white/50 mt-0.5">{running ? "läuft" : "pausiert"}</span>
                </>
              )}
            </div>
          </div>

          {!done && (
            <button
              onClick={() => setRunning(r => !r)}
              className="flex items-center gap-2 px-6 py-3 rounded-2xl bg-white/15 hover:bg-white/25 text-white font-bold text-sm transition-all"
            >
              {running ? <><Pause className="w-4 h-4" /> Pause</> : <><Play className="w-4 h-4" /> Fortfahren</>}
            </button>
          )}

          {done && (
            <motion.button
              initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}
              onClick={onComplete}
              className="flex items-center gap-2 px-8 py-4 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-white font-black text-base transition-all shadow-lg shadow-emerald-900/40"
            >
              <CheckCircle className="w-5 h-5" /> Quest abschließen!
            </motion.button>
          )}
        </div>

        {/* Rewards */}
        <div className="flex items-center justify-center gap-4 text-sm">
          <span className="text-amber-300 font-bold">🪙 {quest.coin_reward} Coins</span>
          <span className="text-violet-300 font-bold">⚡ {quest.xp_reward} XP</span>
        </div>
      </motion.div>
    </motion.div>
  );
}