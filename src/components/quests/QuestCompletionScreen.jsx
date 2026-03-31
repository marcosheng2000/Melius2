import React, { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Zap, Flame, ChevronRight } from "lucide-react";
import confetti from "canvas-confetti";
import LevelUpOverlay from "@/components/home/LevelUpOverlay";
import AchievementToast from "@/components/achievements/AchievementToast";

const MESSAGES = [
  "Gut gemacht.",
  "Jeden Tag ein Schritt.",
  "Das zählt.",
  "Konsistenz schlägt alles.",
  "Weiter so.",
  "Stark geblieben.",
];

const STREAK_MILESTONES = {
  3: "3 Tage am Stück 🔥",
  7: "Eine Woche! Gut gemacht.",
  14: "2 Wochen Streak.",
  30: "30 Tage. Echte Disziplin.",
  100: "100 Tage. Legendär.",
};

function getStreakMsg(streak) {
  for (const m of [100, 30, 14, 7, 3]) {
    if (streak >= m) return STREAK_MILESTONES[m];
  }
  return null;
}

export default function QuestCompletionScreen({
  quest, coinsEarned, xpEarned, streak,
  newLevel, oldLevel,
  newAchievements = [],
  rareBonus,
  onContinue,
}) {
  const [phase, setPhase] = useState("glow");
  const [showLevelUp, setShowLevelUp] = useState(false);
  const [achievementQueue, setAchievementQueue] = useState([]);
  const [currentAchievement, setCurrentAchievement] = useState(null);
  const message = useState(() => MESSAGES[Math.floor(Math.random() * MESSAGES.length)])[0];
  const streakMsg = getStreakMsg(streak);

  useEffect(() => {
    // Dezente Konfetti-Burst
    confetti({
      particleCount: 80,
      spread: 80,
      origin: { y: 0.35 },
      colors: ["#7c3aed", "#6366f1", "#a78bfa", "#fbbf24"],
      ticks: 180,
    });

    const t1 = setTimeout(() => setPhase("rewards"), 350);
    const t2 = setTimeout(() => setPhase("message"), 1000);

    if (newLevel && newLevel > (oldLevel || 0)) {
      const t3 = setTimeout(() => setShowLevelUp(true), 1800);
      return () => { clearTimeout(t1); clearTimeout(t2); clearTimeout(t3); };
    }
    return () => { clearTimeout(t1); clearTimeout(t2); };
  }, []);

  useEffect(() => {
    if (newAchievements?.length > 0) setAchievementQueue([...newAchievements]);
  }, []);

  useEffect(() => {
    if (achievementQueue.length > 0 && !currentAchievement && phase === "message") {
      const [next, ...rest] = achievementQueue;
      setCurrentAchievement(next);
      const t = setTimeout(() => {
        setCurrentAchievement(null);
        setAchievementQueue(rest);
      }, 3000);
      return () => clearTimeout(t);
    }
  }, [achievementQueue, currentAchievement, phase]);

  return (
    <>
      <motion.div
        initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-background px-6"
      >
        {/* Check Icon */}
        <motion.div
          initial={{ scale: 0.4, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: "spring", damping: 16, stiffness: 220 }}
          className="w-20 h-20 rounded-full bg-violet-600 flex items-center justify-center mb-6 shadow-lg shadow-violet-900/40"
        >
          <span className="text-3xl">✓</span>
        </motion.div>

        <motion.h1
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="text-2xl font-black text-foreground text-center"
        >
          Quest erledigt
        </motion.h1>
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.3 }}
          className="text-sm text-muted-foreground text-center mt-1.5 mb-7 max-w-[240px]"
        >
          {quest?.title}
        </motion.p>

        {/* Rewards */}
        <AnimatePresence>
          {phase !== "glow" && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ type: "spring", damping: 20 }}
              className="flex gap-3 mb-6 flex-wrap justify-center"
            >
              <RewardChip emoji="🪙" value={`+${coinsEarned}`} label="Coins" delay={0} />
              <RewardChip icon={<Zap className="w-4 h-4 text-violet-400" />} value={`+${xpEarned}`} label="XP" delay={0.1} />
              {streak > 1 && (
                <RewardChip icon={<Flame className="w-4 h-4 text-orange-400" />} value={streak} label="Streak" delay={0.2} />
              )}
              {rareBonus && (
                <motion.div
                  initial={{ scale: 0 }} animate={{ scale: 1 }}
                  transition={{ delay: 0.35, type: "spring", damping: 12 }}
                  className="flex flex-col items-center bg-amber-950/50 border border-amber-700/30 rounded-2xl px-4 py-3"
                >
                  <span className="text-lg mb-0.5">{rareBonus.emoji}</span>
                  <span className="text-sm font-bold text-amber-300">{rareBonus.label}</span>
                  <span className="text-[10px] text-amber-500">Selten</span>
                </motion.div>
              )}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Message */}
        <AnimatePresence>
          {phase === "message" && (
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              className="text-center mb-8 space-y-2"
            >
              <p className="text-lg font-bold text-foreground">{message}</p>
              {streakMsg && (
                <p className="text-sm text-violet-400 font-semibold">{streakMsg}</p>
              )}
            </motion.div>
          )}
        </AnimatePresence>

        <motion.button
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.7 }}
          onClick={onContinue}
          className="flex items-center gap-2 bg-violet-600 hover:bg-violet-500 active:scale-95 text-white font-bold px-8 py-4 rounded-2xl transition-all"
        >
          Weiter <ChevronRight className="w-4 h-4" />
        </motion.button>
      </motion.div>

      <AnimatePresence>
        {showLevelUp && (
          <LevelUpOverlay newLevel={newLevel} onDone={() => setShowLevelUp(false)} />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {currentAchievement && (
          <AchievementToast achievement={currentAchievement} onDone={() => setCurrentAchievement(null)} />
        )}
      </AnimatePresence>
    </>
  );
}

function RewardChip({ emoji, icon, value, label, delay }) {
  return (
    <motion.div
      initial={{ scale: 0.7, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={{ delay, type: "spring", damping: 14 }}
      className="flex flex-col items-center bg-card border border-white/10 rounded-2xl px-5 py-3.5 min-w-[72px]"
    >
      {emoji ? <span className="text-lg mb-1">{emoji}</span> : <div className="mb-1">{icon}</div>}
      <span className="text-base font-black text-foreground">{value}</span>
      <span className="text-[10px] text-muted-foreground font-medium mt-0.5">{label}</span>
    </motion.div>
  );
}