import React from "react";
import { motion } from "framer-motion";
import { Clock, Coins, Play, Check, Dumbbell, BookOpen, Brain, Briefcase, Users, Zap, Loader2 } from "lucide-react";

// Fallback-Icon für unbekannte Kategorien
const DefaultIcon = Briefcase;

const categoryConfig = {
  fitness:            { icon: Dumbbell,  gradient: "from-rose-400 to-pink-500",    bg: "bg-rose-50",   text: "text-rose-500",   border: "border-rose-100" },
  gesundheit:         { icon: Users,     gradient: "from-red-400 to-rose-500",      bg: "bg-red-50",    text: "text-red-500",    border: "border-red-100" },
  ernaehrung:         { icon: Briefcase, gradient: "from-green-400 to-emerald-500", bg: "bg-green-50",  text: "text-green-500",  border: "border-green-100" },
  schlaf:             { icon: Brain,     gradient: "from-indigo-400 to-blue-500",   bg: "bg-indigo-50", text: "text-indigo-500", border: "border-indigo-100" },
  lernen:             { icon: BookOpen,  gradient: "from-blue-400 to-indigo-500",   bg: "bg-blue-50",   text: "text-blue-500",   border: "border-blue-100" },
  schule:             { icon: BookOpen,  gradient: "from-sky-400 to-cyan-500",      bg: "bg-sky-50",    text: "text-sky-500",    border: "border-sky-100" },
  produktivitaet:     { icon: Briefcase, gradient: "from-amber-400 to-orange-500",  bg: "bg-amber-50",  text: "text-amber-500",  border: "border-amber-100" },
  fokus:              { icon: Briefcase, gradient: "from-orange-400 to-red-500",    bg: "bg-orange-50", text: "text-orange-500", border: "border-orange-100" },
  zeitmanagement:     { icon: Clock,     gradient: "from-teal-400 to-cyan-500",     bg: "bg-teal-50",   text: "text-teal-500",   border: "border-teal-100" },
  lesen:              { icon: BookOpen,  gradient: "from-violet-400 to-purple-500", bg: "bg-violet-50", text: "text-violet-500", border: "border-violet-100" },
  kreativitaet:       { icon: Brain,     gradient: "from-pink-400 to-fuchsia-500",  bg: "bg-pink-50",   text: "text-pink-500",   border: "border-pink-100" },
  achtsamkeit:        { icon: Brain,     gradient: "from-teal-400 to-emerald-500",  bg: "bg-teal-50",   text: "text-teal-500",   border: "border-teal-100" },
  meditation:         { icon: Brain,     gradient: "from-purple-400 to-violet-500", bg: "bg-purple-50", text: "text-purple-500", border: "border-purple-100" },
  soziales:           { icon: Users,     gradient: "from-violet-400 to-purple-500", bg: "bg-violet-50", text: "text-violet-500", border: "border-violet-100" },
  selbstbewusstsein:  { icon: Users,     gradient: "from-emerald-400 to-teal-500",  bg: "bg-emerald-50",text: "text-emerald-500",border: "border-emerald-100" },
  disziplin:          { icon: Dumbbell,  gradient: "from-slate-400 to-gray-500",    bg: "bg-slate-50",  text: "text-slate-500",  border: "border-slate-100" },
  ordnung:            { icon: Briefcase, gradient: "from-cyan-400 to-blue-500",     bg: "bg-cyan-50",   text: "text-cyan-500",   border: "border-cyan-100" },
  finanzen:           { icon: Coins,     gradient: "from-lime-400 to-green-500",    bg: "bg-lime-50",   text: "text-lime-600",   border: "border-lime-100" },
  hobbys:             { icon: Brain,     gradient: "from-fuchsia-400 to-pink-500",  bg: "bg-fuchsia-50",text: "text-fuchsia-500",border: "border-fuchsia-100" },
  persoenliche_ziele: { icon: Briefcase, gradient: "from-indigo-400 to-violet-500", bg: "bg-indigo-50", text: "text-indigo-500", border: "border-indigo-100" },
};

const difficultyConfig = {
  leicht: { label: "Leicht", dot: "bg-emerald-400", tag: "bg-emerald-50 text-emerald-600" },
  mittel: { label: "Mittel", dot: "bg-amber-400", tag: "bg-amber-50 text-amber-600" },
  schwer: { label: "Schwer", dot: "bg-red-400", tag: "bg-red-50 text-red-600" },
};

export default function ChallengeCard({ challenge, onStart, index = 0 }) {
  const cat = categoryConfig[challenge.category] || { icon: DefaultIcon, gradient: "from-slate-400 to-slate-500", bg: "bg-slate-50", text: "text-slate-500", border: "border-slate-100" };
  const diff = difficultyConfig[challenge.difficulty] || difficultyConfig.leicht;
  const Icon = cat.icon;
  const isCompleted = challenge.status === "completed";
  const isInProgress = challenge.status === "in_progress";

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.04, duration: 0.3 }}
      className={`relative bg-card rounded-2xl border overflow-hidden card-hover
        ${isCompleted ? "border-emerald-900/40" : "border-white/5 shadow-sm"}`}
    >
      {isCompleted && (
        <div className="absolute inset-0 bg-emerald-50/40 pointer-events-none rounded-2xl" />
      )}

      <div className="p-4">
        <div className="flex gap-3 items-start">
          {/* Icon */}
          <div className={`shrink-0 w-10 h-10 rounded-xl opacity-80 ${cat.bg} ${cat.border} border flex items-center justify-center`}>
            <Icon className={`w-5 h-5 ${cat.text}`} strokeWidth={1.75} />
          </div>

          {/* Content */}
          <div className="flex-1 min-w-0">
            <div className="flex items-start justify-between gap-2">
              <h3 className={`font-semibold text-sm leading-snug ${isCompleted ? "text-slate-600 line-through" : "text-foreground"}`}>
                {challenge.title}
              </h3>
              <span className={`shrink-0 text-[10px] font-semibold px-2 py-0.5 rounded-full ${diff.tag}`}>
                {diff.label}
              </span>
            </div>

            {challenge.description && (
              <p className="text-xs text-slate-500 mt-1 leading-relaxed line-clamp-2">
                {challenge.description}
              </p>
            )}

            <div className="flex items-center gap-3 mt-2.5">
              <span className="flex items-center gap-1 text-xs text-slate-500">
                <Clock className="w-3.5 h-3.5" />
                {challenge.estimated_minutes} Min
              </span>
              <span className="flex items-center gap-1 text-xs font-semibold text-amber-600">
                <Coins className="w-3.5 h-3.5 text-amber-400" />
                +{challenge.coin_reward}
              </span>
              <span className="flex items-center gap-1 text-xs font-semibold text-violet-500">
                <Zap className="w-3.5 h-3.5" />
                +{challenge.xp_reward} XP
              </span>
            </div>
          </div>
        </div>

        {!isCompleted && !isInProgress && (
          <button
            onClick={() => onStart?.(challenge)}
            className={`mt-3 w-full py-2.5 rounded-xl text-sm font-semibold transition-all
              bg-gradient-to-r ${cat.gradient} text-white shadow-sm hover:shadow-md hover:opacity-90 active:scale-95
              flex items-center justify-center gap-2`}
          >
            <Play className="w-3.5 h-3.5 fill-white" />
            Challenge starten
          </button>
        )}

        {isInProgress && (
          <button
            onClick={() => onStart?.(challenge)}
            className={`mt-3 w-full py-2.5 rounded-xl text-sm font-semibold transition-all
              bg-gradient-to-r ${cat.gradient} text-white shadow-sm hover:shadow-md hover:opacity-90 active:scale-95
              flex items-center justify-center gap-2 animate-pulse`}
          >
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
            Weiter machen
          </button>
        )}

        {isCompleted && (
          <div className="mt-3 w-full py-2.5 rounded-xl text-sm font-semibold
            bg-emerald-950/50 text-emerald-400 border border-emerald-800/40
            flex items-center justify-center gap-2">
            <Check className="w-4 h-4" strokeWidth={2.5} />
            Abgeschlossen
          </div>
        )}
      </div>
    </motion.div>
  );
}