/**
 * Quest Completion Screen
 * Volle-Screen Abschluss-Animation mit Belohnungen, Motivation und Streak.
 */
import React, { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Zap, Star, Flame, ChevronRight } from "lucide-react";
import confetti from "canvas-confetti";

const COMPLETION_MESSAGES = [
  "Stark gemacht. 💪",
  "Du bleibst konstant. 🔥",
  "Gute Disziplin.",
  "Jeden Tag besser.",
  "Das zählt. Wirklich.",
  "Weiter so – das ist der Weg.",
  "Konsistenz schlägt Perfektion.",
];

const STREAK_MESSAGES = {
  3:  "3 Tage am Stück! Du baust Momentum auf. 🚀",
  7:  "Eine Woche Streak! Beeindruckend. 🏆",
  14: "2 Wochen! Du wirst zur Gewohnheit. ⚡",
  30: "30 Tage! Das ist Disziplin auf einem anderen Level. 👑",
};

export default function QuestCompletionScreen({ quest, coinsEarned, xpEarned, streak, onContinue }) {
  const [phase, setPhase] = useState("glow"); // glow → rewards → message

  useEffect(() => {
    // Konfetti burst
    confetti({ particleCount: 150, spread: 100, origin: { y: 0.4 }, colors: ["#8b5cf6", "#6366f1", "#a78bfa", "#fbbf24"] });
    setTimeout(() => confetti({ particleCount: 80, spread: 60, origin: { y: 0.6, x: 0.2 } }), 300);
    setTimeout(() => confetti({ particleCount: 80, spread: 60, origin: { y: 0.6, x: 0.8 } }), 500);

    const t1 = setTimeout(() => setPhase("rewards"), 400);
    const t2 = setTimeout(() => setPhase("message"), 1200);
    return () => { clearTimeout(t1); clearTimeout(t2); };
  }, []);

  const message = COMPLETION_MESSAGES[Math.floor(Math.random() * COMPLETION_MESSAGES.length)];
  const streakMsg = STREAK_MESSAGES[streak] || null;

  return (
    <motion.div
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-background px-6"
    >
      {/* Glow Ring */}
      <motion.div
        initial={{ scale: 0.3, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: "spring", damping: 14, stiffness: 200 }}
        className="relative mb-8"
      >
        <motion.div
          animate={{ scale: [1, 1.08, 1], opacity: [0.3, 0.6, 0.3] }}
          transition={{ duration: 2, repeat: Infinity }}
          className="absolute inset-0 rounded-full bg-violet-500 blur-2xl scale-150"
        />
        <div className="relative w-28 h-28 rounded-full bg-gradient-to-br from-violet-500 to-indigo-600 flex items-center justify-center shadow-2xl shadow-violet-900/50">
          <motion.div
            initial={{ rotate: -20, scale: 0 }}
            animate={{ rotate: 0, scale: 1 }}
            transition={{ delay: 0.2, type: "spring", damping: 10 }}
            className="text-5xl"
          >
            ✅
          </motion.div>
        </div>
      </motion.div>

      {/* Quest Title */}
      <motion.h1
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
        className="text-2xl font-black text-foreground text-center mb-2"
      >
        Quest abgeschlossen!
      </motion.h1>
      <motion.p
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.4 }}
        className="text-sm text-muted-foreground text-center mb-8"
      >
        {quest.title}
      </motion.p>

      {/* Rewards */}
      <AnimatePresence>
        {phase !== "glow" && (
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ type: "spring", damping: 18 }}
            className="flex gap-4 mb-6"
          >
            <motion.div
              initial={{ scale: 0 }} animate={{ scale: 1 }}
              transition={{ delay: 0.1, type: "spring", damping: 12 }}
              className="flex flex-col items-center bg-amber-950/50 border border-amber-700/40 rounded-2xl px-5 py-4"
            >
              <span className="text-2xl mb-1">🪙</span>
              <span className="text-2xl font-black text-amber-300">+{coinsEarned}</span>
              <span className="text-[10px] text-amber-500 font-bold">COINS</span>
            </motion.div>

            <motion.div
              initial={{ scale: 0 }} animate={{ scale: 1 }}
              transition={{ delay: 0.2, type: "spring", damping: 12 }}
              className="flex flex-col items-center bg-violet-950/50 border border-violet-700/40 rounded-2xl px-5 py-4"
            >
              <Zap className="w-6 h-6 text-violet-400 mb-1" />
              <span className="text-2xl font-black text-violet-300">+{xpEarned}</span>
              <span className="text-[10px] text-violet-500 font-bold">XP</span>
            </motion.div>

            {streak > 1 && (
              <motion.div
                initial={{ scale: 0 }} animate={{ scale: 1 }}
                transition={{ delay: 0.3, type: "spring", damping: 12 }}
                className="flex flex-col items-center bg-orange-950/50 border border-orange-700/40 rounded-2xl px-5 py-4"
              >
                <Flame className="w-6 h-6 text-orange-400 mb-1" />
                <span className="text-2xl font-black text-orange-300">{streak}</span>
                <span className="text-[10px] text-orange-500 font-bold">STREAK</span>
              </motion.div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Motivation Message */}
      <AnimatePresence>
        {phase === "message" && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center space-y-3 mb-10"
          >
            <p className="text-xl font-black text-foreground">{message}</p>
            {streakMsg && (
              <motion.p
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.4 }}
                className="text-sm text-violet-400 font-semibold bg-violet-950/40 px-4 py-2 rounded-xl border border-violet-700/30"
              >
                {streakMsg}
              </motion.p>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* CTA */}
      <motion.button
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.8 }}
        onClick={onContinue}
        className="flex items-center gap-2 bg-violet-600 hover:bg-violet-500 active:scale-95 text-white font-black px-8 py-4 rounded-2xl shadow-lg shadow-violet-900/40 transition-all"
      >
        Weiter <ChevronRight className="w-5 h-5" />
      </motion.button>
    </motion.div>
  );
}