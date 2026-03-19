import React from "react";
import { motion } from "framer-motion";
import { Clock, Coins, Play, Check, Dumbbell, BookOpen, Brain, Briefcase, Users, Zap, Loader2, Sword, Star } from "lucide-react";

const DefaultIcon = Sword;

const categoryConfig = {
  fitness:            { icon: Dumbbell,  gradient: "from-rose-500 to-pink-600",      glow: "shadow-rose-900/40" },
  gesundheit:         { icon: Users,     gradient: "from-red-500 to-rose-600",        glow: "shadow-red-900/40" },
  ernaehrung:         { icon: Briefcase, gradient: "from-green-500 to-emerald-600",   glow: "shadow-green-900/40" },
  schlaf:             { icon: Brain,     gradient: "from-indigo-500 to-blue-600",     glow: "shadow-indigo-900/40" },
  lernen:             { icon: BookOpen,  gradient: "from-blue-500 to-indigo-600",     glow: "shadow-blue-900/40" },
  schule:             { icon: BookOpen,  gradient: "from-sky-500 to-cyan-600",        glow: "shadow-sky-900/40" },
  produktivitaet:     { icon: Briefcase, gradient: "from-amber-500 to-orange-600",   glow: "shadow-amber-900/40" },
  fokus:              { icon: Briefcase, gradient: "from-orange-500 to-red-600",      glow: "shadow-orange-900/40" },
  zeitmanagement:     { icon: Clock,     gradient: "from-teal-500 to-cyan-600",       glow: "shadow-teal-900/40" },
  lesen:              { icon: BookOpen,  gradient: "from-violet-500 to-purple-600",   glow: "shadow-violet-900/40" },
  kreativitaet:       { icon: Brain,     gradient: "from-pink-500 to-fuchsia-600",    glow: "shadow-pink-900/40" },
  achtsamkeit:        { icon: Brain,     gradient: "from-teal-500 to-emerald-600",    glow: "shadow-teal-900/40" },
  meditation:         { icon: Brain,     gradient: "from-purple-500 to-violet-600",   glow: "shadow-purple-900/40" },
  soziales:           { icon: Users,     gradient: "from-violet-500 to-purple-600",   glow: "shadow-violet-900/40" },
  selbstbewusstsein:  { icon: Users,     gradient: "from-emerald-500 to-teal-600",    glow: "shadow-emerald-900/40" },
  disziplin:          { icon: Dumbbell,  gradient: "from-slate-500 to-gray-600",      glow: "shadow-slate-900/40" },
  ordnung:            { icon: Briefcase, gradient: "from-cyan-500 to-blue-600",       glow: "shadow-cyan-900/40" },
  finanzen:           { icon: Coins,     gradient: "from-lime-500 to-green-600",      glow: "shadow-lime-900/40" },
  hobbys:             { icon: Brain,     gradient: "from-fuchsia-500 to-pink-600",    glow: "shadow-fuchsia-900/40" },
  persoenliche_ziele: { icon: Sword,     gradient: "from-indigo-500 to-violet-600",   glow: "shadow-indigo-900/40" },
};

const difficultyConfig = {
  leicht: { label: "⚔ Leicht",  bg: "bg-emerald-950/60 border-emerald-700/40 text-emerald-300", stars: 1 },
  mittel: { label: "⚔⚔ Mittel", bg: "bg-amber-950/60 border-amber-700/40 text-amber-300",       stars: 2 },
  schwer: { label: "⚔⚔⚔ Schwer",bg: "bg-red-950/60 border-red-700/40 text-red-300",              stars: 3 },
};

export default function ChallengeCard({ challenge, onStart, index = 0 }) {
  const cat = categoryConfig[challenge.category] || {
    icon: DefaultIcon,
    gradient: "from-slate-500 to-slate-600",
    glow: "shadow-slate-900/40",
  };
  const diff = difficultyConfig[challenge.difficulty] || difficultyConfig.leicht;
  const Icon = cat.icon;
  const isCompleted = challenge.status === "completed";
  const isInProgress = challenge.status === "in_progress";

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.04, duration: 0.3 }}
      className={`relative rounded-2xl overflow-hidden border transition-all
        ${isCompleted
          ? "bg-emerald-950/20 border-emerald-800/40"
          : "bg-card border-white/8 hover:border-violet-700/40"
        }`}
    >
      {/* Top gradient stripe */}
      {!isCompleted && (
        <div className={`h-0.5 w-full bg-gradient-to-r ${cat.gradient}`} />
      )}
      {isCompleted && (
        <div className="h-0.5 w-full bg-gradient-to-r from-emerald-500 to-teal-500" />
      )}

      <div className="p-4">
        <div className="flex gap-3 items-start">

          {/* Icon – quest badge style */}
          <div className={`shrink-0 w-11 h-11 rounded-xl bg-gradient-to-br ${isCompleted ? "from-emerald-600 to-teal-700" : cat.gradient} flex items-center justify-center shadow-lg ${cat.glow}`}>
            {isCompleted
              ? <Check className="w-5 h-5 text-white" strokeWidth={3} />
              : <Icon className="w-5 h-5 text-white" strokeWidth={1.75} />
            }
          </div>

          {/* Content */}
          <div className="flex-1 min-w-0">
            <div className="flex items-start justify-between gap-2">
              <h3 className={`font-bold text-sm leading-snug ${isCompleted ? "line-through text-slate-500" : "text-foreground"}`}>
                {challenge.title}
              </h3>
              <span className={`shrink-0 text-[9px] font-bold px-2 py-0.5 rounded-full border ${diff.bg}`}>
                {diff.label}
              </span>
            </div>

            {challenge.description && (
              <p className="text-xs text-slate-500 mt-1 leading-relaxed line-clamp-2">
                {challenge.description}
              </p>
            )}

            {/* Rewards row */}
            <div className="flex items-center gap-3 mt-2.5">
              <span className="flex items-center gap-1 text-xs text-slate-500">
                <Clock className="w-3 h-3" />
                {challenge.estimated_minutes} Min
              </span>
              <span className="flex items-center gap-1 text-xs font-bold text-amber-400">
                <Coins className="w-3 h-3" />
                +{challenge.coin_reward}
              </span>
              <span className="flex items-center gap-1 text-xs font-bold text-violet-400">
                <Zap className="w-3 h-3" />
                +{challenge.xp_reward} XP
              </span>
            </div>
          </div>
        </div>

        {/* Action button */}
        {!isCompleted && !isInProgress && (
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.97 }}
            onClick={() => onStart?.(challenge)}
            className={`mt-3 w-full py-2.5 rounded-xl text-sm font-black transition-all
              bg-gradient-to-r ${cat.gradient} text-white shadow-md hover:shadow-lg active:scale-95
              flex items-center justify-center gap-2`}
          >
            <Sword className="w-3.5 h-3.5" />
            Quest starten
          </motion.button>
        )}

        {isInProgress && (
          <motion.button
            whileTap={{ scale: 0.97 }}
            onClick={() => onStart?.(challenge)}
            className={`mt-3 w-full py-2.5 rounded-xl text-sm font-black transition-all
              bg-gradient-to-r ${cat.gradient} text-white shadow-md
              flex items-center justify-center gap-2`}
          >
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
            Quest fortsetzen
          </motion.button>
        )}

        {isCompleted && (
          <div className="mt-3 w-full py-2.5 rounded-xl text-sm font-bold
            bg-emerald-950/50 text-emerald-400 border border-emerald-800/40
            flex items-center justify-center gap-2">
            <Check className="w-4 h-4" strokeWidth={2.5} />
            Quest abgeschlossen ✓
          </div>
        )}
      </div>
    </motion.div>
  );
}