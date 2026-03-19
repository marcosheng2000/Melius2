import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Clock, Coins, Check, Dumbbell, BookOpen, Brain, Briefcase, Users, Zap, Loader2, Sword, Flame } from "lucide-react";

// ── Motivationstexte ─────────────────────────────────────────────────────
const START_BUTTON_TEXTS = [
  "Jetzt loslegen",
  "Nur 5 Minuten – starten",
  "Ich zieh das jetzt durch",
  "Quest annehmen ⚔",
  "Jetzt durchstarten",
];
const START_MOTIVATIONS = [
  "Diese Challenge bringt dich deinem Ziel ein Stück näher.",
  "Nur ein kleiner Schritt – starte jetzt.",
  "Du kannst das. Fang einfach an.",
  "Starte für 1 Minute – danach kannst du entscheiden.",
];

function randomFrom(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

// ── Category & Difficulty Config ─────────────────────────────────────────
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
  leicht: { label: "⚔ Leicht",   bg: "bg-emerald-950/60 border-emerald-700/40 text-emerald-300" },
  mittel: { label: "⚔⚔ Mittel",  bg: "bg-amber-950/60 border-amber-700/40 text-amber-300" },
  schwer: { label: "⚔⚔⚔ Schwer", bg: "bg-red-950/60 border-red-700/40 text-red-300" },
};

// ── Pre-Commitment Overlay ────────────────────────────────────────────────
function PreCommitmentSheet({ challenge, cat, onConfirm, onCancel }) {
  const motivation = randomFrom(START_MOTIVATIONS);
  const btnText = randomFrom(START_BUTTON_TEXTS);

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 16 }}
      className="fixed inset-0 z-40 flex flex-col items-center justify-end px-4 pb-6"
      style={{ background: "rgba(0,0,0,0.75)", backdropFilter: "blur(6px)" }}
      onClick={onCancel}
    >
      <motion.div
        initial={{ y: 60 }}
        animate={{ y: 0 }}
        exit={{ y: 80 }}
        onClick={e => e.stopPropagation()}
        className="w-full max-w-sm bg-card rounded-3xl border border-white/10 shadow-2xl p-6 space-y-5"
      >
        {/* Header */}
        <div className="text-center space-y-1">
          <div className={`w-12 h-12 mx-auto rounded-2xl bg-gradient-to-br ${cat.gradient} flex items-center justify-center mb-3 shadow-lg`}>
            <Sword className="w-6 h-6 text-white" />
          </div>
          <p className="text-xs text-violet-400 font-bold uppercase tracking-widest">Bist du bereit?</p>
          <h3 className="text-lg font-black text-foreground leading-snug">{challenge.title}</h3>
        </div>

        {/* Motivation text */}
        <div className="bg-violet-950/50 border border-violet-700/30 rounded-2xl px-4 py-3 text-center">
          <p className="text-sm text-violet-200 leading-relaxed">{motivation}</p>
        </div>

        {/* Meta */}
        <div className="flex items-center justify-center gap-4 text-sm">
          <span className="flex items-center gap-1.5 text-slate-400">
            <Clock className="w-4 h-4" /> {challenge.estimated_minutes} Min
          </span>
          <span className="flex items-center gap-1.5 font-bold text-amber-400">
            <Coins className="w-4 h-4" /> +{challenge.coin_reward}
          </span>
          <span className="flex items-center gap-1.5 font-bold text-violet-400">
            <Zap className="w-4 h-4" /> +{challenge.xp_reward} XP
          </span>
        </div>

        {/* CTA */}
        <motion.button
          whileHover={{ scale: 1.03 }}
          whileTap={{ scale: 0.97 }}
          onClick={onConfirm}
          className={`w-full py-4 rounded-2xl bg-gradient-to-r ${cat.gradient} text-white font-black text-base shadow-xl flex items-center justify-center gap-2`}
        >
          <Flame className="w-5 h-5" />
          {btnText}
        </motion.button>

        <button onClick={onCancel} className="w-full text-xs text-slate-600 hover:text-slate-400 transition-colors py-1">
          Vielleicht später
        </button>
      </motion.div>
    </motion.div>
  );
}

// ── Haupt-Karte ───────────────────────────────────────────────────────────
export default function ChallengeCard({ challenge, onStart, index = 0 }) {
  const [showCommit, setShowCommit] = useState(false);

  const cat = categoryConfig[challenge.category] || {
    icon: Sword,
    gradient: "from-slate-500 to-slate-600",
    glow: "shadow-slate-900/40",
  };
  const diff = difficultyConfig[challenge.difficulty] || difficultyConfig.leicht;
  const Icon = cat.icon;
  const isCompleted = challenge.status === "completed";
  const isInProgress = challenge.status === "in_progress";

  const handleStartClick = () => {
    if (isInProgress) { onStart?.(challenge); return; }
    setShowCommit(true);
  };

  const handleConfirm = () => {
    setShowCommit(false);
    onStart?.(challenge);
  };

  return (
    <>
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
        <div className={`h-0.5 w-full bg-gradient-to-r ${isCompleted ? "from-emerald-500 to-teal-500" : cat.gradient}`} />

        <div className="p-4">
          <div className="flex gap-3 items-start">
            {/* Icon */}
            <div className={`shrink-0 w-11 h-11 rounded-xl bg-gradient-to-br ${isCompleted ? "from-emerald-600 to-teal-700" : cat.gradient} flex items-center justify-center shadow-lg ${cat.glow}`}>
              {isCompleted ? <Check className="w-5 h-5 text-white" strokeWidth={3} /> : <Icon className="w-5 h-5 text-white" strokeWidth={1.75} />}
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
                <p className="text-xs text-slate-500 mt-1 leading-relaxed line-clamp-2">{challenge.description}</p>
              )}

              <div className="flex items-center gap-3 mt-2.5">
                <span className="flex items-center gap-1 text-xs text-slate-500">
                  <Clock className="w-3 h-3" /> {challenge.estimated_minutes} Min
                </span>
                <span className="flex items-center gap-1 text-xs font-bold text-amber-400">
                  <Coins className="w-3 h-3" /> +{challenge.coin_reward}
                </span>
                <span className="flex items-center gap-1 text-xs font-bold text-violet-400">
                  <Zap className="w-3 h-3" /> +{challenge.xp_reward} XP
                </span>
              </div>
            </div>
          </div>

          {/* Action Button */}
          {!isCompleted && !isInProgress && (
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.97 }}
              onClick={handleStartClick}
              className={`mt-3 w-full py-3 rounded-xl text-sm font-black transition-all
                bg-gradient-to-r ${cat.gradient} text-white shadow-md hover:shadow-lg
                flex items-center justify-center gap-2`}
            >
              <Flame className="w-3.5 h-3.5" />
              Quest starten
            </motion.button>
          )}

          {isInProgress && (
            <motion.button
              whileTap={{ scale: 0.97 }}
              onClick={handleStartClick}
              className={`mt-3 w-full py-3 rounded-xl text-sm font-black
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

      {/* Pre-Commitment Overlay */}
      <AnimatePresence>
        {showCommit && (
          <PreCommitmentSheet
            challenge={challenge}
            cat={cat}
            onConfirm={handleConfirm}
            onCancel={() => setShowCommit(false)}
          />
        )}
      </AnimatePresence>
    </>
  );
}