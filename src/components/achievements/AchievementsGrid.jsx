/**
 * Achievements Grid
 * Zeigt alle Achievements mit Status (gesperrt/freigeschaltet).
 */
import React from "react";
import { motion } from "framer-motion";
import { ACHIEVEMENT_DEFINITIONS, RARITY_STYLES } from "@/lib/achievements";
import { Lock } from "lucide-react";

const RARITY_LABEL = { common: "Gewöhnlich", rare: "Selten", epic: "Episch", legendary: "Legendär" };

export default function AchievementsGrid({ unlockedAchievements = [] }) {
  const unlockedKeys = new Set(unlockedAchievements.map(a => a.key));
  const total = ACHIEVEMENT_DEFINITIONS.length;
  const unlocked = unlockedAchievements.length;

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs font-bold text-muted-foreground uppercase tracking-widest">Achievements</p>
          <p className="text-lg font-black text-foreground">{unlocked} / {total}</p>
        </div>
        <div className="h-2 w-32 bg-white/10 rounded-full overflow-hidden">
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${(unlocked / total) * 100}%` }}
            transition={{ duration: 0.8 }}
            className="h-full bg-gradient-to-r from-violet-500 to-indigo-400 rounded-full"
          />
        </div>
      </div>

      {/* Grid */}
      <div className="grid grid-cols-2 gap-2">
        {ACHIEVEMENT_DEFINITIONS.map((def, i) => {
          const isUnlocked = unlockedKeys.has(def.key);
          const style = RARITY_STYLES[def.rarity];
          const ua = unlockedAchievements.find(a => a.key === def.key);

          return (
            <motion.div
              key={def.key}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.02 }}
              className={`rounded-2xl border p-3 transition-all ${
                isUnlocked
                  ? `${style.bg} ${style.border} ${style.glow ? `shadow-sm ${style.glow}` : ""}`
                  : "bg-card/30 border-white/5 opacity-50"
              }`}
            >
              <div className="flex items-start gap-2">
                <div className={`text-2xl shrink-0 ${!isUnlocked ? "grayscale" : ""}`}>
                  {isUnlocked ? def.emoji : <Lock className="w-5 h-5 text-muted-foreground mt-0.5" />}
                </div>
                <div className="min-w-0">
                  <p className={`text-xs font-black leading-tight ${isUnlocked ? style.text : "text-muted-foreground"}`}>
                    {def.title}
                  </p>
                  <p className="text-[9px] text-muted-foreground leading-tight mt-0.5 line-clamp-2">
                    {isUnlocked ? def.description : "???"}
                  </p>
                  {isUnlocked && (
                    <p className="text-[9px] font-bold text-muted-foreground/60 mt-1">
                      {RARITY_LABEL[def.rarity]}
                    </p>
                  )}
                </div>
              </div>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}