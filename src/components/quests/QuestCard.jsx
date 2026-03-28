import React from "react";
import { motion } from "framer-motion";
import { Clock, Play, CheckCircle, Zap } from "lucide-react";
import { DIFFICULTY_TIERS } from "@/lib/questGenerator";

const TIER_STYLES = {
  effortless: {
    border: "border-emerald-800/40 hover:border-emerald-600/60",
    badge: "bg-emerald-950/60 text-emerald-400 border-emerald-700/40",
    btn: "bg-emerald-600/20 border-emerald-700/40 text-emerald-300 hover:bg-emerald-600/40",
    activeBorder: "border-emerald-500/60 bg-emerald-950/40",
  },
  everyday: {
    border: "border-sky-800/40 hover:border-sky-600/60",
    badge: "bg-sky-950/60 text-sky-400 border-sky-700/40",
    btn: "bg-sky-600/20 border-sky-700/40 text-sky-300 hover:bg-sky-600/40",
    activeBorder: "border-sky-500/60 bg-sky-950/40",
  },
  hard: {
    border: "border-orange-800/40 hover:border-orange-600/60",
    badge: "bg-orange-950/60 text-orange-400 border-orange-700/40",
    btn: "bg-orange-600/20 border-orange-700/40 text-orange-300 hover:bg-orange-600/40",
    activeBorder: "border-orange-500/60 bg-orange-950/40",
  },
  unbreakable: {
    border: "border-red-800/40 hover:border-red-600/60",
    badge: "bg-red-950/60 text-red-400 border-red-700/40",
    btn: "bg-red-600/20 border-red-700/40 text-red-300 hover:bg-red-600/40",
    activeBorder: "border-red-500/60 bg-red-950/40",
  },
};

export default function QuestCard({ quest, index, isActive, isBlocked, onStart }) {
  const tier = DIFFICULTY_TIERS.find(t => t.key === quest.difficulty) || DIFFICULTY_TIERS[1];
  const styles = TIER_STYLES[quest.difficulty] || TIER_STYLES.everyday;
  const isCompleted = quest.status === "completed";

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.04 }}
      className={`border rounded-2xl p-4 space-y-3 transition-all bg-card ${
        isCompleted
          ? "border-emerald-800/30 opacity-50"
          : isActive
          ? styles.activeBorder + " shadow-lg"
          : isBlocked
          ? "border-white/5 opacity-25 pointer-events-none"
          : styles.border
      }`}
    >
      {/* Title row */}
      <div className="flex items-start gap-3">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap mb-1">
            <span className={`text-[10px] font-black px-2 py-0.5 rounded-full border ${styles.badge}`}>
              {tier.emoji} {tier.label}
            </span>
            {quest.source === "ai" && (
              <span className="text-[10px] font-bold text-violet-400 border border-violet-700/40 bg-violet-950/40 px-2 py-0.5 rounded-full">✨ AI</span>
            )}
            {isActive && (
              <span className="flex items-center gap-1 text-[10px] font-black text-white bg-violet-500/40 border border-violet-400/50 px-2 py-0.5 rounded-full animate-pulse">
                <span className="w-1.5 h-1.5 bg-white rounded-full" /> LÄUFT
              </span>
            )}
          </div>
          <p className={`text-sm font-black leading-snug ${isCompleted ? "line-through text-muted-foreground" : "text-foreground"}`}>
            {quest.title}
          </p>
          {quest.description && (
            <p className="text-xs text-muted-foreground mt-1 leading-relaxed">{quest.description}</p>
          )}
        </div>
        {isCompleted && <CheckCircle className="w-5 h-5 text-emerald-400 shrink-0 mt-1" />}
      </div>

      {/* Meta */}
      <div className="flex items-center gap-3 flex-wrap">
        <span className="flex items-center gap-1 text-[10px] text-muted-foreground">
          <Clock className="w-3 h-3" /> {quest.duration_minutes} Min
        </span>
        <span className="text-[10px] text-amber-300 font-semibold">🪙 {quest.coin_reward}</span>
        <span className="flex items-center gap-0.5 text-[10px] text-violet-300 font-semibold">
          <Zap className="w-2.5 h-2.5" /> {quest.xp_reward} XP
        </span>
      </div>

      {/* Button */}
      {!isCompleted && (
        <button
          onClick={() => onStart(quest)}
          disabled={isBlocked}
          className={`w-full flex items-center justify-center gap-2 py-3 rounded-xl text-sm font-bold border transition-all min-h-[44px] ${styles.btn}`}
        >
          <Play className="w-3.5 h-3.5" />
          {isActive ? "Fortfahren" : "Starten"}
        </button>
      )}
    </motion.div>
  );
}