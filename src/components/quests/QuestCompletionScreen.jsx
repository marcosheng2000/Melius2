import React, { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Zap, Flame, ChevronRight } from "lucide-react";
import confetti from "canvas-confetti";
import LevelUpOverlay from "@/components/home/LevelUpOverlay";
import AchievementToast from "@/components/achievements/AchievementToast";
import { Sounds } from "@/lib/sounds";

const HERO_MESSAGES = [
  "Gut gemacht, Held.",
  "Jeden Tag stärker.",
  "Das war echter Fortschritt.",
  "Konsistenz schlägt alles.",
  "Du wächst. Jeden Tag.",
  "Stark geblieben.",
  "Respekt — das zählt.",
];

const STREAK_MILESTONES = {
  3: { msg: "3 Tage am Stück 🔥", color: "text-orange-400" },
  7: { msg: "Eine Woche Streak!", color: "text-amber-400" },
  14: { msg: "2 Wochen. Unaufhaltsam.", color: "text-yellow-400" },
  30: { msg: "30 Tage. Echte Disziplin.", color: "text-violet-400" },
  100: { msg: "100 Tage. Legendär.", color: "text-rose-400" },
};

function getStreakMilestone(streak) {
  for (const m of [100, 30, 14, 7, 3]) {
    if (streak >= m) return STREAK_MILESTONES[m];
  }
  return null;
}

const DIFF_COLORS = {
  effortless: "#10b981", everyday: "#38bdf8", hard: "#f97316", unbreakable: "#ef4444",
};

const FEEDBACK_OPTIONS = [
  { key: "zu_leicht",     emoji: "😴", label: "Zu leicht" },
  { key: "genau_richtig", emoji: "💪", label: "Genau richtig" },
  { key: "zu_schwer",     emoji: "😤", label: "Zu schwer" },
];

export default function QuestCompletionScreen({
  quest, coinsEarned, xpEarned, streak,
  newLevel, oldLevel, newAchievements = [], rareBonus, onContinue, onFeedback,
}) {
  const [phase, setPhase] = useState("glow");
  const [selectedFeedback, setSelectedFeedback] = useState(null);
  const [showLevelUp, setShowLevelUp] = useState(false);
  const [achievementQueue, setAchievementQueue] = useState([]);
  const [currentAchievement, setCurrentAchievement] = useState(null);
  const message = useState(() => HERO_MESSAGES[Math.floor(Math.random() * HERO_MESSAGES.length)])[0];
  const streakMilestone = getStreakMilestone(streak);
  const accentColor = DIFF_COLORS[quest?.difficulty] || "#7c3aed";

  useEffect(() => {
    Sounds.questComplete();
    const fire = (pX, pY, angle) => confetti({
      particleCount: 60, spread: 60, angle,
      origin: { x: pX, y: pY },
      colors: [accentColor, "#7c3aed", "#a78bfa", "#fbbf24", "#ffffff"],
      ticks: 200, gravity: 0.9,
    });
    fire(0.2, 0.4, 60);
    setTimeout(() => fire(0.8, 0.4, 120), 150);
    setTimeout(() => fire(0.5, 0.3, 90), 300);

    const t1 = setTimeout(() => setPhase("rewards"), 300);
    const t2 = setTimeout(() => setPhase("message"), 950);
    if (newLevel && newLevel > (oldLevel || 0)) {
      const t3 = setTimeout(() => { setShowLevelUp(true); Sounds.levelUp(); }, 1800);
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
      Sounds.achievement();
      const t = setTimeout(() => { setCurrentAchievement(null); setAchievementQueue(rest); }, 3000);
      return () => clearTimeout(t);
    }
  }, [achievementQueue, currentAchievement, phase]);

  return (
    <>
      <motion.div
        initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-background px-6"
      >
        {/* Ambient glow */}
        <div className="absolute inset-0 pointer-events-none overflow-hidden">
          <motion.div
            initial={{ scale: 0.5, opacity: 0 }} animate={{ scale: 1.5, opacity: 0.08 }}
            transition={{ duration: 1.2, ease: "easeOut" }}
            className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 rounded-full"
            style={{ background: accentColor, filter: "blur(60px)" }}
          />
        </div>

        <div className="relative flex flex-col items-center w-full max-w-sm">
          {/* Victory icon */}
          <motion.div
            initial={{ scale: 0.3, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ type: "spring", damping: 14, stiffness: 200 }}
            className="relative mb-6"
          >
            <div className="w-24 h-24 rounded-full flex items-center justify-center shadow-2xl"
              style={{ background: `linear-gradient(135deg, ${accentColor}33, ${accentColor}66)`, boxShadow: `0 0 40px ${accentColor}44` }}>
              <motion.div
                animate={{ rotate: [0, -5, 5, -5, 0] }}
                transition={{ delay: 0.5, duration: 0.5 }}
                className="text-5xl"
              >⚔️</motion.div>
            </div>
            <motion.div
              initial={{ scale: 0.8, opacity: 0.6 }} animate={{ scale: 1.6, opacity: 0 }}
              transition={{ duration: 1, repeat: 2, delay: 0.2 }}
              className="absolute inset-0 rounded-full border-2"
              style={{ borderColor: accentColor }}
            />
          </motion.div>

          {/* Title */}
          <motion.h1 initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.18 }}
            className="text-3xl font-black text-foreground text-center">
            Quest erledigt!
          </motion.h1>
          <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.28 }}
            className="text-sm text-muted-foreground text-center mt-2 mb-8 max-w-[260px] leading-relaxed">
            {quest?.title}
          </motion.p>

          {/* Rewards */}
          <AnimatePresence>
            {phase !== "glow" && (
              <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
                transition={{ type: "spring", damping: 18 }}
                className="flex gap-3 mb-7 flex-wrap justify-center">
                <RewardChip emoji="🪙" value={`+${coinsEarned}`} label="Coins" delay={0} />
                <RewardChip icon={<Zap className="w-4 h-4 text-violet-400" />} value={`+${xpEarned}`} label="XP" delay={0.1} />
                {streak > 0 && (
                  <RewardChip icon={<Flame className="w-4 h-4 text-orange-400" />} value={streak} label="Streak" delay={0.2} />
                )}
                {rareBonus && (
                  <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }}
                    transition={{ delay: 0.35, type: "spring", damping: 12 }}
                    className="flex flex-col items-center bg-amber-950/60 border border-amber-600/30 rounded-2xl px-4 py-3">
                    <span className="text-xl mb-0.5">{rareBonus.emoji}</span>
                    <span className="text-sm font-bold text-amber-300">{rareBonus.label}</span>
                    <span className="text-[10px] text-amber-500/80">Selten</span>
                  </motion.div>
                )}
              </motion.div>
            )}
          </AnimatePresence>

          {/* Message */}
          <AnimatePresence>
            {phase === "message" && (
              <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
                className="text-center mb-6 space-y-2">
                <p className="text-xl font-black text-foreground">{message}</p>
                {streakMilestone && (
                  <motion.p initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.3 }}
                    className={`text-sm font-bold ${streakMilestone.color}`}>
                    {streakMilestone.msg}
                  </motion.p>
                )}
              </motion.div>
            )}
          </AnimatePresence>

          {/* Feedback */}
          <AnimatePresence>
            {phase === "message" && (
              <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }}
                className="w-full mb-6 space-y-3">
                <p className="text-xs text-muted-foreground text-center font-semibold uppercase tracking-wider">Wie war die Quest?</p>
                <div className="flex gap-2 justify-center">
                  {FEEDBACK_OPTIONS.map(fb => (
                    <button
                      key={fb.key}
                      onClick={() => { setSelectedFeedback(fb.key); onFeedback?.(fb.key); }}
                      className={`flex flex-col items-center gap-1 px-4 py-3 rounded-2xl border transition-all text-xs font-bold ${
                        selectedFeedback === fb.key
                          ? "bg-violet-600 border-violet-400 text-white shadow-lg shadow-violet-900/40"
                          : "bg-card border-white/10 text-muted-foreground hover:border-white/20"
                      }`}
                    >
                      <span className="text-xl">{fb.emoji}</span>
                      {fb.label}
                    </button>
                  ))}
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Continue button */}
          <motion.button
            initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.65 }}
            onClick={onContinue}
            whileTap={{ scale: 0.95 }}
            className="flex items-center gap-2 font-black px-10 py-4 rounded-2xl text-white transition-all shadow-xl text-base"
            style={{ background: `linear-gradient(135deg, ${accentColor}, #7c3aed)`, boxShadow: `0 8px 30px ${accentColor}44` }}
          >
            Weiter <ChevronRight className="w-5 h-5" />
          </motion.button>
        </div>
      </motion.div>

      <AnimatePresence>
        {showLevelUp && <LevelUpOverlay newLevel={newLevel} onDone={() => setShowLevelUp(false)} />}
      </AnimatePresence>
      <AnimatePresence>
        {currentAchievement && <AchievementToast achievement={currentAchievement} onDone={() => setCurrentAchievement(null)} />}
      </AnimatePresence>
    </>
  );
}

function RewardChip({ emoji, icon, value, label, delay }) {
  return (
    <motion.div
      initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}
      transition={{ delay, type: "spring", damping: 13 }}
      className="flex flex-col items-center bg-card border border-white/10 rounded-2xl px-5 py-4 min-w-[76px]"
    >
      {emoji ? <span className="text-xl mb-1">{emoji}</span> : <div className="mb-1">{icon}</div>}
      <span className="text-lg font-black text-foreground">{value}</span>
      <span className="text-[10px] text-muted-foreground font-medium mt-0.5">{label}</span>
    </motion.div>
  );
}