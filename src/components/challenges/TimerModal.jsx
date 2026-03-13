import React, { useState, useEffect, useRef, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, Pause, Play, Coins, Zap } from "lucide-react";
import confetti from "canvas-confetti";

const RADIUS = 54;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

export default function TimerModal({ challenge, onComplete, onClose }) {
  const totalSeconds = (challenge?.estimated_minutes || 5) * 60;
  const [secondsLeft, setSecondsLeft] = useState(totalSeconds);
  const [running, setRunning] = useState(true);
  const [finished, setFinished] = useState(false);
  const intervalRef = useRef(null);

  const progress = (totalSeconds - secondsLeft) / totalSeconds;
  const dashOffset = CIRCUMFERENCE * (1 - progress);

  const formatTime = (s) => {
    const m = Math.floor(s / 60);
    const sec = s % 60;
    return `${String(m).padStart(2, "0")}:${String(sec).padStart(2, "0")}`;
  };

  const handleFinish = useCallback(() => {
    setFinished(true);
    setRunning(false);
    confetti({
      particleCount: 100,
      spread: 80,
      origin: { y: 0.5 },
      colors: ["#5b4fcf", "#7c3aed", "#10b981", "#f59e0b"],
    });
    setTimeout(() => onComplete?.(), 2200);
  }, [onComplete]);

  useEffect(() => {
    if (running && !finished) {
      intervalRef.current = setInterval(() => {
        setSecondsLeft(s => {
          if (s <= 1) {
            clearInterval(intervalRef.current);
            handleFinish();
            return 0;
          }
          return s - 1;
        });
      }, 1000);
    } else {
      clearInterval(intervalRef.current);
    }
    return () => clearInterval(intervalRef.current);
  }, [running, finished, handleFinish]);

  // Pause on visibility change
  useEffect(() => {
    const handleVisibility = () => {
      if (document.hidden) setRunning(false);
    };
    document.addEventListener("visibilitychange", handleVisibility);
    return () => document.removeEventListener("visibilitychange", handleVisibility);
  }, []);

  if (!challenge) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 flex flex-col"
        style={{
          background: finished
            ? "linear-gradient(135deg, #10b981 0%, #059669 100%)"
            : "linear-gradient(135deg, #1e1b4b 0%, #312e81 50%, #1e1b4b 100%)",
        }}
      >
        {/* Close button */}
        {!finished && (
          <div className="flex justify-end p-5">
            <button
              onClick={onClose}
              className="w-9 h-9 rounded-full bg-white/10 flex items-center justify-center text-white hover:bg-white/20 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Timer content */}
        <div className="flex-1 flex flex-col items-center justify-center gap-8 px-6">
          {!finished ? (
            <>
              {/* Challenge title */}
              <div className="text-center">
                <p className="text-white/60 text-sm font-medium uppercase tracking-widest mb-2">Aktive Challenge</p>
                <h2 className="text-white text-2xl font-bold leading-tight max-w-xs text-center">
                  {challenge.title}
                </h2>
              </div>

              {/* SVG Timer Ring */}
              <div className="relative">
                <svg width="160" height="160" className="rotate-[-90deg]">
                  {/* Track */}
                  <circle
                    cx="80" cy="80" r={RADIUS}
                    strokeWidth="8"
                    stroke="rgba(255,255,255,0.12)"
                    fill="none"
                  />
                  {/* Progress */}
                  <circle
                    cx="80" cy="80" r={RADIUS}
                    strokeWidth="8"
                    stroke="white"
                    fill="none"
                    strokeLinecap="round"
                    strokeDasharray={CIRCUMFERENCE}
                    strokeDashoffset={dashOffset}
                    style={{ transition: "stroke-dashoffset 0.8s ease" }}
                  />
                </svg>

                {/* Time display */}
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-white text-4xl font-bold tabular-nums tracking-tight">
                    {formatTime(secondsLeft)}
                  </span>
                  <span className="text-white/50 text-xs mt-1">verbleibend</span>
                </div>
              </div>

              {/* Rewards preview */}
              <div className="flex gap-4">
                <div className="flex items-center gap-2 bg-white/10 px-4 py-2 rounded-full">
                  <Coins className="w-4 h-4 text-amber-300" />
                  <span className="text-white font-semibold text-sm">+{challenge.coin_reward}</span>
                </div>
                <div className="flex items-center gap-2 bg-white/10 px-4 py-2 rounded-full">
                  <Zap className="w-4 h-4 text-violet-300" />
                  <span className="text-white font-semibold text-sm">+{challenge.xp_reward} XP</span>
                </div>
              </div>

              {/* Pause/Resume */}
              <button
                onClick={() => setRunning(r => !r)}
                className={`w-16 h-16 rounded-full flex items-center justify-center transition-all ${
                  running
                    ? "bg-white/15 hover:bg-white/25"
                    : "bg-white hover:bg-white/90 pulse-glow"
                }`}
              >
                {running
                  ? <Pause className="w-6 h-6 text-white" />
                  : <Play className="w-6 h-6 text-indigo-700 fill-indigo-700" />
                }
              </button>

              {!running && (
                <p className="text-white/60 text-sm animate-pulse">Timer pausiert – tippe zum Fortfahren</p>
              )}
            </>
          ) : (
            <motion.div
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ type: "spring", duration: 0.5 }}
              className="text-center space-y-4"
            >
              <div className="text-6xl mb-4">🎉</div>
              <h2 className="text-white text-3xl font-bold">Geschafft!</h2>
              <p className="text-white/80">Du hast die Challenge abgeschlossen.</p>
              <div className="flex gap-4 justify-center mt-6">
                <div className="flex items-center gap-2 bg-white/20 px-5 py-3 rounded-2xl">
                  <Coins className="w-5 h-5 text-amber-300" />
                  <span className="text-white font-bold text-lg">+{challenge.coin_reward}</span>
                </div>
                <div className="flex items-center gap-2 bg-white/20 px-5 py-3 rounded-2xl">
                  <Zap className="w-5 h-5 text-violet-300" />
                  <span className="text-white font-bold text-lg">+{challenge.xp_reward} XP</span>
                </div>
              </div>
            </motion.div>
          )}
        </div>
      </motion.div>
    </AnimatePresence>
  );
}