/**
 * AVATAR WIDGET – Home-Seite
 * Zeigt den Nutzer-Avatar mit Level, Aspekte-Bars und Idle-Animation.
 */

import React from "react";
import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import { Zap, ChevronRight } from "lucide-react";
import { AvatarPreview, SPECIES } from "@/components/avatar/AvatarCreator";

const ASPECTS = [
  { key: "aspect_focus",       label: "Fokus",       color: "#7c3aed", emoji: "🎯" },
  { key: "aspect_fitness",     label: "Fitness",     color: "#f97316", emoji: "💪" },
  { key: "aspect_discipline",  label: "Disziplin",   color: "#ef4444", emoji: "🔥" },
  { key: "aspect_learning",    label: "Lernen",      color: "#0ea5e9", emoji: "📚" },
  { key: "aspect_mindfulness", label: "Achtsamkeit", color: "#10b981", emoji: "🧘" },
  { key: "aspect_social",      label: "Soziales",    color: "#f59e0b", emoji: "🤝" },
];

const STAGE_LABELS = ["", "Neuling", "Adept", "Champion", "Legende"];

export default function AvatarWidget({ avatar, profile }) {
  if (!avatar) return null;

  const sp = SPECIES.find(s => s.key === avatar.species);
  const stage = avatar.evolution_stage || 1;
  const xpForLevel = (avatar.level || 1) * 300;
  const currentXp = (avatar.total_xp || 0) % xpForLevel;
  const xpPct = Math.min(100, Math.round((currentXp / xpForLevel) * 100));

  // Nur Aspekte mit Wert > 0 anzeigen, max 4
  const activeAspects = ASPECTS.filter(a => (avatar[a.key] || 0) > 0)
    .sort((a, b) => (avatar[b.key] || 0) - (avatar[a.key] || 0))
    .slice(0, 4);

  const maxAspect = Math.max(...ASPECTS.map(a => avatar[a.key] || 0), 1);

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.1 }}
      className="bg-card border border-white/10 rounded-3xl overflow-hidden"
    >
      <div className="p-5">
        <div className="flex items-start gap-4">
          {/* Avatar + Idle */}
          <div className="shrink-0">
            <AvatarPreview avatar={avatar} size="md" animate />
          </div>

          {/* Info */}
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1">
              <p className="font-black text-foreground text-base truncate">
                {avatar.avatar_name || profile?.display_name || "Mein Avatar"}
              </p>
              {stage > 1 && (
                <span className="shrink-0 text-[10px] font-black px-2 py-0.5 rounded-full bg-violet-500/20 text-violet-300 border border-violet-500/30">
                  {STAGE_LABELS[stage]}
                </span>
              )}
            </div>
            <p className="text-xs text-muted-foreground mb-2">
              {sp?.label || "Avatar"} · Stufe {avatar.level || 1}
            </p>

            {/* XP Bar */}
            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1">
                  <Zap className="w-3 h-3 text-violet-400" />
                  <span className="text-[10px] font-semibold text-violet-400">XP</span>
                </div>
                <span className="text-[10px] text-muted-foreground tabular-nums">{currentXp}/{xpForLevel}</span>
              </div>
              <div className="h-1.5 bg-white/8 rounded-full overflow-hidden">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${xpPct}%` }}
                  transition={{ duration: 0.9, delay: 0.4 }}
                  className="h-full bg-gradient-to-r from-violet-500 to-indigo-500 rounded-full"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Aspekte */}
        {activeAspects.length > 0 && (
          <div className="mt-4 grid grid-cols-2 gap-2">
            {activeAspects.map(asp => {
              const val = avatar[asp.key] || 0;
              const pct = Math.round((val / maxAspect) * 100);
              return (
                <div key={asp.key}>
                  <div className="flex items-center justify-between mb-0.5">
                    <span className="text-[10px] text-muted-foreground flex items-center gap-0.5">
                      {asp.emoji} {asp.label}
                    </span>
                    <span className="text-[10px] font-bold text-foreground">{val}</span>
                  </div>
                  <div className="h-1 bg-white/8 rounded-full overflow-hidden">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${pct}%` }}
                      transition={{ duration: 0.8, delay: 0.5 }}
                      className="h-full rounded-full"
                      style={{ background: asp.color }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Footer link */}
      <Link to="/Characters"
        className="flex items-center justify-between px-5 py-3 border-t border-white/5 hover:bg-white/5 transition-colors">
        <span className="text-xs font-semibold text-violet-400">Avatar & Charaktere</span>
        <ChevronRight className="w-3.5 h-3.5 text-violet-400" />
      </Link>
    </motion.div>
  );
}