/**
 * Quest Completion Screen
 * Volle-Screen Animation mit Belohnungen, Achievements, Rare Bonus, Level-Up.
 */
import React, { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Zap, Flame, ChevronRight } from "lucide-react";
import confetti from "canvas-confetti";
import LevelUpOverlay from "@/components/home/LevelUpOverlay";
import AchievementToast from "@/components/achievements/AchievementToast";

const COMPLETION_MESSAGES = [
  "Stark gemacht. 💪",
  "Du bleibst konstant. 🔥",
  "Gute Disziplin.",
  "Jeden Tag besser.",
  "Das zählt. Wirklich.",
  "Weiter so – das ist der Weg.",
  "Konsistenz schlägt Perfektion.",
  "Stark.",
  "Fokus. Fortschritt.",
];

const STREAK_MESSAGES = {
  3:  "3 Tage am Stück! 🚀",
  7:  "1 Woche Streak! 🏆",
  14: "2 Wochen! Du wirst zur Gewohnheit. ⚡",
  30: "30 Tage! Disziplin auf anderem Level. 👑",
  100:"100 Tage! Legendär. 🌟",
};

function getStreakMsg(streak) {
  const milestones = [100, 30, 14, 7, 3];
  for (const m of milestones) {
    if (streak >= m) return STREAK_MESSAGES[m];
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
  const message = useState(() => COMPLETION_MESSAGES[Math.floor(Math.random() * COMPLETION_MESSAGES.length)])[0];
  const streakMsg = getStreakMsg(streak);

  useEffect(() => {
    confetti({ particleCount: 150, spread: 100, origin: { y: 0.4 }, colors: ["#8b5cf6", "#6366f1", "#a78bfa", "#fbbf24"] });
    setTimeout(() => confetti({ particleCount: 80, spread: 60, origin: { y: 0.6, x: 0.2 } }), 300);
    setTimeout(() => confetti({ particleCount: 80, spread: 60, origin: { y: 0.6, x: 0.8 } }), 500);

    const t1 = setTimeout(() => setPhase("rewards"), 400);
    const t2 = setTimeout(() => setPhase("message"), 1200);

    // Level-Up nach kurzer Pause zeigen
    if (newLevel && newLevel > (oldLevel || 0)) {
      const t3 = setTimeout(() => setShowLevelUp(true), 2000);
      return () => { clearTimeout(t1); clearTimeout(t2); clearTimeout(t3); };
    }

    return () => { clearTimeout(t1); clearTimeout(t2); };
  }, []);

  // Achievement Queue
  useEffect(() => {
    if (newAchievements?.length > 0) {
      setAchievementQueue([...newAchievements]);
    }
  }, []);

  useEffect(() => {
    if (achievementQueue.length > 0 && !currentAchievement && phase === "message") {
      const [next, ...rest] = achievementQueue;
      setCurrentAchievement(next);
      const t = setTimeout(() => {
        setCurrentAchievement(null);
        setAchievementQueue(rest);
      }, 3200);
      return () => clearTimeout(t);
    }
  }, [achievementQueue, currentAchievement, phase]);

  return (
    <>
      <motion.div
        initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-background px-6 overflow-y-auto"
      >
        {/* Glow Icon */}
        <motion.div
          initial={{ scale: 0.3, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: "spring", damping: 14, stiffness: 200 }}
          className="relative mb-6"
        >
          <motion.div
            animate={{ scale: [1, 1.08, 1], opacity: [0.3, 0.6, 0.3] }}
            transition={{ duration: 2, repeat: Infinity }}
            className="absolute inset-0 rounded-full bg-violet-500 blur-2xl scale-150"
          />
          <div className="relative w-24 h-24 rounded-full bg-gradient-to-br from-violet-500 to-indigo-600 flex items-center justify-center shadow-2xl shadow-violet-900/50">
            <motion.div
              initial={{ rotate: -20, scale: 0 }}
              animate={{ rotate: 0, scale: 1 }}
              transition={{ delay: 0.2, type: "spring", damping: 10 }}
              className="text-4xl"
            >
              ✅
            </motion.div>
          </div>
        </motion.div>

        <motion.h1
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="text-2xl font-black text-foreground text-center mb-1"
        >
          Quest abgeschlossen!
        </motion.h1>
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.4 }}
          className="text-sm text-muted-foreground text-center mb-6 max-w-xs"
        >
          {quest?.title}
        </motion.p>

        {/* Rewards */}
        <AnimatePresence>
          {phase !== "glow" && (
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ type: "spring", damping: 18 }}
              className="flex gap-3 mb-5 flex-wrap justify-center"
            >
              <RewardChip emoji="🪙" value={`+${coinsEarned}`} label="COINS" delay={0.1} color="bg-amber-950/50 border-amber-700/40" textColor="text-amber-300" />
              <RewardChip icon={<Zap className="w-5 h-5 text-violet-400 mb-0.5" />} value={`+${xpEarned}`} label="XP" delay={0.2} color="bg-violet-950/50 border-violet-700/40" textColor="text-violet-300" />
              {streak > 1 && (
                <RewardChip icon={<Flame className="w-5 h-5 text-orange-400 mb-0.5" />} value={streak} label="STREAK" delay={0.3} color="bg-orange-950/50 border-orange-700/40" textColor="text-orange-300" />
              )}
              {rareBonus && (
                <motion.div
                  initial={{ scale: 0 }} animate={{ scale: 1 }}
                  transition={{ delay: 0.5, type: "spring", damping: 10 }}
                  className="flex flex-col items-center bg-amber-950/60 border border-amber-600/40 rounded-2xl px-4 py-3 shadow-lg shadow-amber-900/30"
                >
                  <span className="text-xl mb-0.5">{rareBonus.emoji}</span>
                  <span className="text-sm font-black text-amber-300">{rareBonus.label}</span>
                  <span className="text-[10px] text-amber-500 font-bold">SELTENE BELOHNUNG</span>
                </motion.div>
              )}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Message */}
        <AnimatePresence>
          {phase === "message" && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="text-center space-y-2 mb-8"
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

      {/* Level-Up Overlay */}
      <AnimatePresence>
        {showLevelUp && (
          <LevelUpOverlay newLevel={newLevel} onDone={() => setShowLevelUp(false)} />
        )}
      </AnimatePresence>

      {/* Achievement Toast */}
      <AnimatePresence>
        {currentAchievement && (
          <AchievementToast achievement={currentAchievement} onDone={() => setCurrentAchievement(null)} />
        )}
      </AnimatePresence>
    </>
  );
}

function RewardChip({ emoji, icon, value, label, delay, color, textColor }) {
  return (
    <motion.div
      initial={{ scale: 0 }} animate={{ scale: 1 }}
      transition={{ delay, type: "spring", damping: 12 }}
      className={`flex flex-col items-center border rounded-2xl px-4 py-3 ${color}`}
    >
      {emoji ? <span className="text-xl mb-0.5">{emoji}</span> : icon}
      <span className={`text-xl font-black ${textColor}`}>{value}</span>
      <span className={`text-[10px] font-bold opacity-70 ${textColor}`}>{label}</span>
    </motion.div>
  );
}