/**
 * Achievement Toast
 * Erscheint von oben wenn ein Achievement freigeschaltet wird.
 */
import React from "react";
import { motion } from "framer-motion";
import { RARITY_STYLES } from "@/lib/achievements";

export default function AchievementToast({ achievement, onDone }) {
  const style = RARITY_STYLES[achievement.rarity] || RARITY_STYLES.common;

  return (
    <motion.div
      initial={{ y: -90, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      exit={{ y: -90, opacity: 0 }}
      transition={{ type: "spring", damping: 18, stiffness: 280 }}
      className={`fixed top-4 left-0 right-0 z-[70] flex justify-center px-4 pointer-events-none`}
    >
      <div className={`pointer-events-auto flex items-center gap-3 px-4 py-3 rounded-2xl border shadow-2xl max-w-xs w-full ${style.bg} ${style.border} ${style.glow ? `shadow-lg ${style.glow}` : ""}`}>
        <div className="text-3xl shrink-0">{achievement.emoji}</div>
        <div className="flex-1 min-w-0">
          <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground mb-0.5">
            Achievement freigeschaltet!
          </p>
          <p className={`text-sm font-black leading-tight ${style.text}`}>{achievement.title}</p>
          <p className="text-[10px] text-muted-foreground truncate">{achievement.description}</p>
        </div>
        {(achievement.bonus_coins > 0 || achievement.bonus_xp > 0) && (
          <div className="shrink-0 text-right">
            {achievement.bonus_coins > 0 && <p className="text-[10px] font-bold text-amber-400">+{achievement.bonus_coins}🪙</p>}
            {achievement.bonus_xp > 0 && <p className="text-[10px] font-bold text-violet-400">+{achievement.bonus_xp}⚡</p>}
          </div>
        )}
      </div>
    </motion.div>
  );
}