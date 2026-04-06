import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Link } from "react-router-dom";
import { CHARACTERS, RARITY } from "@/lib/characters";

// Mood basierend auf Streak & Aktivität
function getMood(profile, completedToday) {
  const streak = profile?.current_streak || 0;
  const level = profile?.level || 1;
  if (completedToday) return "proud";
  if (streak >= 7) return "motivated";
  if (streak === 0) return "tired";
  return "neutral";
}

const MOOD_CONFIG = {
  proud:     { emoji: "🌟", label: "Stolz",       color: "text-amber-400",   glow: "shadow-amber-500/40",  msg: ["Du hast es geschafft!", "Ich bin so stolz auf dich!", "Unfassbar stark heute."] },
  motivated: { emoji: "⚡", label: "Motiviert",   color: "text-violet-400",  glow: "shadow-violet-500/40", msg: ["Lass uns angreifen!", "Ich spüre deine Energie!", "Heute rocken wir das."] },
  neutral:   { emoji: "😊", label: "Entspannt",   color: "text-sky-400",     glow: "shadow-sky-500/30",    msg: ["Bereit wenn du es bist.", "Ein Schritt nach dem anderen.", "Ich bin bei dir."] },
  tired:     { emoji: "😴", label: "Vermisst dich", color: "text-slate-400", glow: "shadow-slate-500/20",  msg: ["Ich warte auf dich...", "Komm, wir starten neu.", "Keine Sorge – heute zählt."] },
};

// Visuelle Effekte nach Level
function getVisualTier(level) {
  if (level >= 16) return "legendary";
  if (level >= 6)  return "enhanced";
  return "basic";
}

const TIER_STYLES = {
  basic:     { ring: "ring-2 ring-white/10",          aura: "",                                          scale: 1.0 },
  enhanced:  { ring: "ring-2 ring-violet-500/50",     aura: "drop-shadow(0 0 8px rgba(139,92,246,0.6))", scale: 1.05 },
  legendary: { ring: "ring-2 ring-amber-400/70",      aura: "drop-shadow(0 0 14px rgba(251,191,36,0.8))",scale: 1.1  },
};

export default function CompanionWidget({ profile, completedToday = false }) {
  const [msgIdx, setMsgIdx] = useState(0);
  const [showMsg, setShowMsg] = useState(true);

  const activeRecord = null; // placeholder – passed via prop ideally
  const activeCharDef = (() => {
    if (!profile?.active_companion_id) return null;
    // We only have the UC id – find via name stored on UserCharacter
    return null; // resolved in parent
  })();

  const mood = getMood(profile, completedToday);
  const moodCfg = MOOD_CONFIG[mood];
  const level = profile?.level || 1;
  const tier = getVisualTier(level);
  const tierStyle = TIER_STYLES[tier];

  useEffect(() => {
    const interval = setInterval(() => {
      setShowMsg(false);
      setTimeout(() => {
        setMsgIdx(i => (i + 1) % moodCfg.msg.length);
        setShowMsg(true);
      }, 400);
    }, 5000);
    return () => clearInterval(interval);
  }, [mood]);

  return null; // resolved by CompanionWidgetConnected
}

export function CompanionWidgetConnected({ profile, ownedChars, completedToday = false }) {
  const [msgIdx, setMsgIdx] = useState(0);
  const [showMsg, setShowMsg] = useState(true);

  const activeRecord = ownedChars?.find(o => o.id === profile?.active_companion_id);
  const activeCharDef = activeRecord ? CHARACTERS.find(c => c.id === activeRecord.character_id) : null;

  const mood = getMood(profile, completedToday);
  const moodCfg = MOOD_CONFIG[mood];
  const level = profile?.level || 1;
  const tier = getVisualTier(level);
  const tierStyle = TIER_STYLES[tier];
  const rarity = activeCharDef ? RARITY[activeCharDef.rarity] : null;

  useEffect(() => {
    const msgs = MOOD_CONFIG[mood].msg;
    const interval = setInterval(() => {
      setShowMsg(false);
      setTimeout(() => {
        setMsgIdx(i => (i + 1) % msgs.length);
        setShowMsg(true);
      }, 350);
    }, 5000);
    return () => clearInterval(interval);
  }, [mood]);

  if (!activeCharDef) {
    return (
      <Link to="/Characters">
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-card border border-dashed border-white/20 rounded-2xl p-4 flex items-center gap-4 hover:border-violet-500/40 transition-colors"
        >
          <div className="w-14 h-14 rounded-2xl bg-white/5 flex items-center justify-center text-2xl shrink-0">
            🐾
          </div>
          <div>
            <p className="text-sm font-bold text-foreground">Noch kein Begleiter</p>
            <p className="text-xs text-muted-foreground mt-0.5">Wähle deinen ersten Companion →</p>
          </div>
        </motion.div>
      </Link>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.08 }}
      className={`bg-card border ${rarity?.border || "border-white/10"} rounded-2xl p-4 flex items-center gap-4 relative overflow-hidden`}
    >
      {/* Background glow für höhere Tier */}
      {tier === "legendary" && (
        <div className="absolute inset-0 bg-gradient-to-r from-amber-500/5 to-transparent pointer-events-none" />
      )}
      {tier === "enhanced" && (
        <div className="absolute inset-0 bg-gradient-to-r from-violet-500/5 to-transparent pointer-events-none" />
      )}

      {/* Charakter-Bild */}
      <Link to="/Characters" className="shrink-0 relative">
        <motion.div
          animate={
            mood === "proud"     ? { scale: [1, 1.08, 1], rotate: [0, -3, 3, 0] } :
            mood === "motivated" ? { y: [0, -3, 0] } :
            mood === "tired"     ? { opacity: [1, 0.7, 1] } :
            {}
          }
          transition={{ duration: mood === "motivated" ? 2 : 3, repeat: Infinity, ease: "easeInOut" }}
          className={`w-14 h-14 rounded-2xl ${tierStyle.ring} flex items-center justify-center ${tierStyle.glow || ""}`}
        >
          <img
            src={activeCharDef.image}
            alt={activeCharDef.name}
            className="w-13 h-13 object-contain"
            style={{ filter: tierStyle.aura }}
          />
        </motion.div>

        {/* Mood-Badge */}
        <div className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full bg-card border border-white/10 flex items-center justify-center text-[10px]">
          {moodCfg.emoji}
        </div>
      </Link>

      {/* Info */}
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <p className="text-sm font-black text-foreground">{activeCharDef.name}</p>
          <span className={`text-[10px] font-bold ${moodCfg.color}`}>{moodCfg.label}</span>
        </div>

        <AnimatePresence mode="wait">
          {showMsg && (
            <motion.p
              key={msgIdx}
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.3 }}
              className="text-xs text-muted-foreground mt-0.5 italic"
            >
              „{moodCfg.msg[msgIdx]}"
            </motion.p>
          )}
        </AnimatePresence>

        <div className="flex items-center gap-2 mt-1.5">
          <span className={`text-[10px] font-bold ${rarity?.color}`}>{rarity?.label}</span>
          <span className="text-[10px] text-muted-foreground">·</span>
          <span className="text-[10px] text-muted-foreground">{activeRecord?.quests_together || 0} Quests</span>
          {tier !== "basic" && (
            <>
              <span className="text-[10px] text-muted-foreground">·</span>
              <span className={`text-[10px] font-bold ${tier === "legendary" ? "text-amber-400" : "text-violet-400"}`}>
                {tier === "legendary" ? "✨ Legendary Tier" : "⚡ Enhanced"}
              </span>
            </>
          )}
        </div>
      </div>
    </motion.div>
  );
}