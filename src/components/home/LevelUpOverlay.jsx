/**
 * Level-Up Overlay
 * Spektakuläre Animation wenn der Nutzer ein neues Level erreicht.
 */
import React, { useEffect } from "react";
import { motion } from "framer-motion";
import confetti from "canvas-confetti";

export default function LevelUpOverlay({ newLevel, onDone }) {
  useEffect(() => {
    // Goldenes Konfetti
    confetti({ particleCount: 200, spread: 120, origin: { y: 0.5 }, colors: ["#fbbf24", "#a78bfa", "#f59e0b", "#ffffff"] });
    setTimeout(() => confetti({ particleCount: 100, spread: 80, origin: { y: 0.4, x: 0.3 } }), 400);
    setTimeout(() => confetti({ particleCount: 100, spread: 80, origin: { y: 0.4, x: 0.7 } }), 600);
    const t = setTimeout(onDone, 3200);
    return () => clearTimeout(t);
  }, []);

  return (
    <motion.div
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      transition={{ duration: 0.3 }}
      className="fixed inset-0 z-[60] flex flex-col items-center justify-center bg-black/90 backdrop-blur-sm"
      onClick={onDone}
    >
      {/* Pulsing glow */}
      <motion.div
        animate={{ scale: [0.8, 1.4, 1.1], opacity: [0, 0.5, 0] }}
        transition={{ duration: 1.2, times: [0, 0.5, 1] }}
        className="absolute w-64 h-64 rounded-full bg-amber-500 blur-3xl"
      />

      <motion.div
        initial={{ scale: 0, rotate: -15 }}
        animate={{ scale: 1, rotate: 0 }}
        transition={{ type: "spring", damping: 10, stiffness: 200, delay: 0.1 }}
        className="relative text-8xl mb-4 select-none"
      >
        ⭐
      </motion.div>

      <motion.p
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
        className="text-amber-400 text-sm font-black uppercase tracking-widest mb-2"
      >
        Level Up!
      </motion.p>

      <motion.p
        initial={{ opacity: 0, scale: 0.7 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ delay: 0.45, type: "spring", damping: 12 }}
        className="text-6xl font-black text-white"
      >
        Level {newLevel}
      </motion.p>

      <motion.p
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.8 }}
        className="text-muted-foreground text-sm mt-4"
      >
        Tippen zum Fortfahren
      </motion.p>
    </motion.div>
  );
}