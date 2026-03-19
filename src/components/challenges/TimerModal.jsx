import React, { useState, useEffect, useRef, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, Pause, Play, Coins, Zap, Flame, AlertTriangle, ChevronRight } from "lucide-react";
import confetti from "canvas-confetti";

// ── Konfigurierbare Texte ──────────────────────────────────────────────────
const MOTIVATION_MESSAGES = [
  "Du bist schon dabei – mach weiter! 💪",
  "Nicht abbrechen, du bist näher dran als du denkst.",
  "Halte durch – gleich geschafft.",
  "Jede Sekunde bringt dich deinem Ziel näher.",
  "Das Schwierigste hast du schon hinter dir.",
];
const MOTIVATION_OVER_HALF = [
  "⚡ Du bist über die Hälfte – abbrechen lohnt sich nicht mehr!",
  "🔥 Mehr als 50% geschafft – bleib dran!",
  "Du bist so nah am Ziel. Brich jetzt nicht ab!",
];

const QUIT_REASONS = [
  { key: "time",       label: "Keine Zeit gerade" },
  { key: "motivation", label: "Keine Motivation" },
  { key: "hard",       label: "Zu schwer für mich" },
];
const QUIT_REENGAGEMENT = {
  time:       "Versuch es nur noch 1 Minute – danach kannst du frei entscheiden.",
  motivation: "Du bist fast fertig – der größte Reward wartet schon auf dich! 🏆",
  hard:       "Nur noch ein kleiner Schritt. Du schaffst das – bleib dran!",
};

const RADIUS = 54;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

// ── Abbruch-Flow ──────────────────────────────────────────────────────────
function QuitFlow({ progress, streak, onContinue, onConfirmQuit }) {
  const [step, setStep] = useState(1);
  const [reason, setReason] = useState(null);
  const [countdown, setCountdown] = useState(4);

  useEffect(() => {
    if (step === 4) {
      const t = setInterval(() => setCountdown(c => c - 1), 1000);
      return () => clearInterval(t);
    }
  }, [step]);

  const pct = Math.round(progress * 100);

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.92 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.92 }}
      className="absolute inset-0 z-10 flex flex-col items-center justify-center px-6 bg-black/80 backdrop-blur-md"
    >
      {/* Stufe 1 */}
      {step === 1 && (
        <div className="bg-card rounded-3xl p-6 w-full max-w-sm space-y-4 text-center shadow-2xl border border-white/10">
          <AlertTriangle className="w-10 h-10 text-amber-400 mx-auto" />
          <h3 className="text-lg font-black text-foreground">Willst du wirklich abbrechen?</h3>
          <p className="text-sm text-slate-400">Du bist schon gestartet – schade wäre es jetzt aufzugeben.</p>
          <button onClick={onContinue} className="w-full py-3 rounded-2xl bg-violet-600 text-white font-black text-sm hover:bg-violet-500 transition-colors">
            Weitermachen 💪
          </button>
          <button onClick={() => setStep(2)} className="w-full py-2 text-xs text-slate-600 hover:text-slate-400 transition-colors">
            Trotzdem abbrechen
          </button>
        </div>
      )}

      {/* Stufe 2 */}
      {step === 2 && (
        <div className="bg-card rounded-3xl p-6 w-full max-w-sm space-y-4 text-center shadow-2xl border border-amber-700/30">
          <div className="text-3xl">⚠️</div>
          <h3 className="text-lg font-black text-foreground">Moment – das verlierst du:</h3>
          <div className="space-y-2">
            {streak > 0 && (
              <div className="flex items-center gap-2 bg-orange-950/60 border border-orange-700/40 rounded-xl px-4 py-2.5 text-sm font-semibold text-orange-300">
                <Flame className="w-4 h-4" /> {streak} Tage Serie verloren
              </div>
            )}
            <div className="flex items-center gap-2 bg-slate-800 border border-white/10 rounded-xl px-4 py-2.5 text-sm font-semibold text-slate-300">
              📉 Du bist bereits {pct}% durch
            </div>
          </div>
          <button onClick={onContinue} className="w-full py-3 rounded-2xl bg-violet-600 text-white font-black text-sm hover:bg-violet-500 transition-colors">
            Ich mach weiter!
          </button>
          <button onClick={() => setStep(3)} className="w-full py-2 text-xs text-slate-600 hover:text-slate-400 transition-colors">
            Dennoch abbrechen
          </button>
        </div>
      )}

      {/* Stufe 3 – Grund wählen */}
      {step === 3 && (
        <div className="bg-card rounded-3xl p-6 w-full max-w-sm space-y-4 shadow-2xl border border-white/10">
          <h3 className="text-base font-black text-foreground text-center">Warum möchtest du abbrechen?</h3>
          <div className="space-y-2">
            {QUIT_REASONS.map(r => (
              <button
                key={r.key}
                onClick={() => { setReason(r.key); setStep(4); setCountdown(4); }}
                className="w-full flex items-center justify-between px-4 py-3 rounded-xl bg-secondary border border-white/8 text-sm font-semibold text-foreground hover:border-violet-500/40 transition-all"
              >
                {r.label} <ChevronRight className="w-4 h-4 text-slate-500" />
              </button>
            ))}
          </div>
          <button onClick={onContinue} className="w-full py-3 rounded-2xl bg-violet-600 text-white font-black text-sm hover:bg-violet-500 transition-colors">
            Doch weitermachen
          </button>
        </div>
      )}

      {/* Stufe 4 – Re-Engagement + Delay */}
      {step === 4 && (
        <div className="bg-card rounded-3xl p-6 w-full max-w-sm space-y-4 text-center shadow-2xl border border-white/10">
          <div className="text-3xl">🤔</div>
          <h3 className="text-base font-black text-foreground">{QUIT_REENGAGEMENT[reason]}</h3>
          <button onClick={onContinue} className="w-full py-3 rounded-2xl bg-violet-600 text-white font-black text-sm hover:bg-violet-500 transition-colors">
            Okay, ich bleib dran! 💪
          </button>
          <button
            onClick={onConfirmQuit}
            disabled={countdown > 0}
            className="w-full py-2 text-xs text-slate-700 disabled:opacity-40 hover:text-slate-500 transition-colors"
          >
            {countdown > 0 ? `Abbrechen (${countdown}s)` : "Jetzt wirklich abbrechen"}
          </button>
        </div>
      )}
    </motion.div>
  );
}

// ── Haupt-Komponente ──────────────────────────────────────────────────────
export default function TimerModal({ challenge, streak = 0, onComplete, onClose }) {
  const totalSeconds = (challenge?.estimated_minutes || 5) * 60;
  const [secondsLeft, setSecondsLeft] = useState(totalSeconds);
  const [running, setRunning] = useState(true);
  const [finished, setFinished] = useState(false);
  const [showQuit, setShowQuit] = useState(false);
  const [msgIndex, setMsgIndex] = useState(0);
  const intervalRef = useRef(null);

  const progress = (totalSeconds - secondsLeft) / totalSeconds;
  const dashOffset = CIRCUMFERENCE * (1 - progress);
  const pct = Math.round(progress * 100);
  const overHalf = progress >= 0.5;

  const motivationMsg = overHalf
    ? MOTIVATION_OVER_HALF[msgIndex % MOTIVATION_OVER_HALF.length]
    : MOTIVATION_MESSAGES[msgIndex % MOTIVATION_MESSAGES.length];

  const handleFinish = useCallback(() => {
    setFinished(true);
    setRunning(false);
    confetti({ particleCount: 120, spread: 90, origin: { y: 0.5 }, colors: ["#5b4fcf", "#7c3aed", "#10b981", "#f59e0b"] });
    setTimeout(() => onComplete?.(), 2500);
  }, [onComplete]);

  // Timer
  useEffect(() => {
    if (running && !finished) {
      intervalRef.current = setInterval(() => {
        setSecondsLeft(s => {
          if (s <= 1) { clearInterval(intervalRef.current); handleFinish(); return 0; }
          return s - 1;
        });
      }, 1000);
    } else {
      clearInterval(intervalRef.current);
    }
    return () => clearInterval(intervalRef.current);
  }, [running, finished, handleFinish]);

  // Rotate motivation messages every 20s
  useEffect(() => {
    const t = setInterval(() => setMsgIndex(i => i + 1), 20000);
    return () => clearInterval(t);
  }, []);

  // Pause on tab hide
  useEffect(() => {
    const h = () => { if (document.hidden) setRunning(false); };
    document.addEventListener("visibilitychange", h);
    return () => document.removeEventListener("visibilitychange", h);
  }, []);

  const formatTime = (s) => `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;

  if (!challenge) return null;

  return (
    <AnimatePresence>
      {/* Backdrop */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 flex items-center justify-center p-4"
        style={{ background: "rgba(0,0,0,0.65)", backdropFilter: "blur(8px)" }}
      >
      <motion.div
        initial={{ opacity: 0, scale: 0.92, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.92, y: 20 }}
        transition={{ type: "spring", duration: 0.4 }}
        className="relative w-full max-w-sm rounded-3xl overflow-hidden flex flex-col"
        style={{
          background: finished
            ? "linear-gradient(135deg, #10b981 0%, #059669 100%)"
            : overHalf
            ? "linear-gradient(135deg, #1e1b4b 0%, #4c1d95 60%, #1e1b4b 100%)"
            : "linear-gradient(135deg, #1e1b4b 0%, #312e81 50%, #1e1b4b 100%)",
          minHeight: "480px",
        }}
      >
        {/* Quit flow overlay */}
        <AnimatePresence>
          {showQuit && (
            <QuitFlow
              progress={progress}
              streak={streak}
              onContinue={() => { setShowQuit(false); setRunning(true); }}
              onConfirmQuit={() => { setShowQuit(false); onClose?.(); }}
            />
          )}
        </AnimatePresence>

        {/* Top bar */}
        {!finished && (
          <div className="flex items-center justify-between px-5 pt-5">
            {/* Streak badge */}
            <div className="flex items-center gap-1.5 bg-orange-950/60 border border-orange-700/40 px-3 py-1.5 rounded-full">
              <Flame className="w-3.5 h-3.5 text-orange-400" />
              <span className="text-xs font-bold text-orange-300">{streak} Tage Serie</span>
            </div>
            {/* Close – visually subtle */}
            <button
              onClick={() => { setRunning(false); setShowQuit(true); }}
              className="w-8 h-8 rounded-full bg-white/8 flex items-center justify-center text-white/40 hover:bg-white/15 hover:text-white/60 transition-all"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Main content */}
        <div className="flex-1 flex flex-col items-center justify-center gap-6 px-6">
          {!finished ? (
            <>
              {/* Title */}
              <div className="text-center">
                <p className="text-white/50 text-xs font-bold uppercase tracking-widest mb-1">Aktive Challenge</p>
                <h2 className="text-white text-xl font-black leading-tight max-w-xs text-center">{challenge.title}</h2>
              </div>

              {/* SVG Ring Timer */}
              <div className="relative">
                <svg width="180" height="180" className="rotate-[-90deg]">
                  <circle cx="90" cy="90" r={RADIUS} strokeWidth="10" stroke="rgba(255,255,255,0.10)" fill="none" />
                  <circle
                    cx="90" cy="90" r={RADIUS} strokeWidth="10"
                    stroke={overHalf ? "#a78bfa" : "white"}
                    fill="none" strokeLinecap="round"
                    strokeDasharray={CIRCUMFERENCE}
                    strokeDashoffset={dashOffset}
                    style={{ transition: "stroke-dashoffset 0.8s ease, stroke 0.5s ease" }}
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-white text-4xl font-black tabular-nums tracking-tight">{formatTime(secondsLeft)}</span>
                  <span className="text-white/40 text-xs mt-0.5">verbleibend</span>
                </div>
              </div>

              {/* Progress bar */}
              <div className="w-full max-w-xs">
                <div className="flex justify-between text-xs text-white/40 mb-1.5">
                  <span>Fortschritt</span>
                  <span className="font-bold text-white/70">{pct}%</span>
                </div>
                <div className="h-2 bg-white/10 rounded-full overflow-hidden">
                  <motion.div
                    className={`h-full rounded-full ${overHalf ? "bg-violet-400" : "bg-white/60"}`}
                    animate={{ width: `${pct}%` }}
                    transition={{ duration: 0.8, ease: "easeOut" }}
                  />
                </div>
                {overHalf && (
                  <p className="text-violet-300 text-xs font-bold text-center mt-2 animate-pulse">
                    ⚡ Über die Hälfte – jetzt nicht aufgeben!
                  </p>
                )}
              </div>

              {/* Rewards */}
              <div className="flex gap-3">
                <div className="flex items-center gap-2 bg-white/10 px-4 py-2 rounded-full border border-white/10">
                  <Coins className="w-4 h-4 text-amber-300" />
                  <span className="text-white font-bold text-sm">+{challenge.coin_reward}</span>
                </div>
                <div className="flex items-center gap-2 bg-white/10 px-4 py-2 rounded-full border border-white/10">
                  <Zap className="w-4 h-4 text-violet-300" />
                  <span className="text-white font-bold text-sm">+{challenge.xp_reward} XP</span>
                </div>
              </div>

              {/* Motivation message */}
              <AnimatePresence mode="wait">
                <motion.p
                  key={msgIndex + String(overHalf)}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  className="text-white/60 text-sm text-center max-w-xs leading-relaxed"
                >
                  {motivationMsg}
                </motion.p>
              </AnimatePresence>

              {/* Pause/Play */}
              <button
                onClick={() => setRunning(r => !r)}
                className={`w-16 h-16 rounded-full flex items-center justify-center transition-all ${
                  running ? "bg-white/12 hover:bg-white/20" : "bg-white hover:bg-white/90 pulse-glow"
                }`}
              >
                {running
                  ? <Pause className="w-6 h-6 text-white" />
                  : <Play className="w-6 h-6 text-indigo-700 fill-indigo-700" />
                }
              </button>
              {!running && !showQuit && (
                <p className="text-white/50 text-xs animate-pulse">Pausiert – tippe zum Fortfahren</p>
              )}
            </>
          ) : (
            /* Completion screen */
            <motion.div
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ type: "spring", duration: 0.5 }}
              className="text-center space-y-4"
            >
              <div className="text-6xl mb-2">🎉</div>
              <h2 className="text-white text-3xl font-black">Gut gemacht!</h2>
              <p className="text-white/70 text-base">Du hast es durchgezogen. Respekt.</p>
              <div className="flex gap-3 justify-center mt-6">
                <div className="flex items-center gap-2 bg-white/20 border border-white/20 px-5 py-3 rounded-2xl">
                  <Coins className="w-5 h-5 text-amber-300" />
                  <span className="text-white font-black text-lg">+{challenge.coin_reward}</span>
                </div>
                <div className="flex items-center gap-2 bg-white/20 border border-white/20 px-5 py-3 rounded-2xl">
                  <Zap className="w-5 h-5 text-violet-300" />
                  <span className="text-white font-black text-lg">+{challenge.xp_reward} XP</span>
                </div>
              </div>
              {streak > 0 && (
                <div className="flex items-center justify-center gap-2 mt-2 bg-orange-950/50 border border-orange-700/40 rounded-2xl px-5 py-3">
                  <Flame className="w-5 h-5 text-orange-400" />
                  <span className="text-orange-300 font-black">{streak + 1} Tage Serie! 🔥</span>
                </div>
              )}
            </motion.div>
          )}
        </div>
      </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}