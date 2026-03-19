import React, { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Sparkles, Send, Loader2, CheckCircle, Plus, Zap,
  Flame, Clock, Star, ChevronRight, RefreshCw
} from "lucide-react";
import auth from "@/services/auth";
import { UserProfileRepo, DailyChallengeRepo } from "@/services/db";
import { generateCoachQuest, saveCoachQuest } from "@/lib/coachQuestGenerator";
import moment from "moment";
import "moment/locale/de";

moment.locale("de");

const CATEGORY_EMOJI = {
  fitness: "💪", lernen: "📚", achtsamkeit: "🧘", produktivitaet: "⚡", soziales: "🤝",
};
const DIFF_COLOR = {
  leicht: "text-emerald-400 bg-emerald-950/40 border-emerald-800/40",
  mittel: "text-amber-400 bg-amber-950/40 border-amber-800/40",
  schwer: "text-red-400 bg-red-950/40 border-red-800/40",
};

export default function Coach() {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [quest, setQuest] = useState(null);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [saved, setSaved] = useState(false);
  const [extraInput, setExtraInput] = useState("");
  const [showInput, setShowInput] = useState(false);
  const [recentQuests, setRecentQuests] = useState([]);

  useEffect(() => { init(); }, []);

  const init = async () => {
    const u = await auth.me();
    setUser(u);
    const profiles = await UserProfileRepo.filter({ created_by: u.email });
    if (profiles.length > 0) setProfile(profiles[0]);

    const recent = await DailyChallengeRepo.filter(
      { user_email: u.email, status: "completed" },
      "-completed_at",
      5
    );
    setRecentQuests(recent);
    setLoading(false);
  };

  const handleGenerate = async () => {
    if (!user || !profile) return;
    setGenerating(true);
    setSaved(false);
    setQuest(null);
    const q = await generateCoachQuest({
      user,
      profile,
      extraContext: extraInput.trim(),
    });
    setQuest(q);
    setGenerating(false);
    setShowInput(false);
    setExtraInput("");
  };

  const handleSave = async () => {
    if (!quest) return;
    await saveCoachQuest(quest);
    // Auch als DailyChallenge für heute hinzufügen
    await DailyChallengeRepo.create({
      user_email: quest.user_email,
      date: quest.planned_date,
      title: quest.title,
      description: quest.description,
      category: quest.category,
      difficulty: quest.difficulty,
      estimated_minutes: quest.estimated_minutes,
      coin_reward: quest.coin_reward,
      xp_reward: quest.xp_reward,
      status: "pending",
      template_id: "coach_generated",
    });
    setSaved(true);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[70vh]">
        <div className="w-8 h-8 border-2 border-violet-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  const today = moment().format("dddd, D. MMMM");

  return (
    <div className="max-w-lg mx-auto px-4 pt-5 pb-6 space-y-5">

      {/* Header */}
      <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
        <p className="text-xs font-bold text-violet-400 uppercase tracking-widest">
          ✨ KI-Coach
        </p>
        <h1 className="text-2xl font-black text-foreground mt-1">
          Dein persönlicher Coach
        </h1>
        <p className="text-sm text-muted-foreground mt-1">{today}</p>
      </motion.div>

      {/* Profil-Kontext */}
      {profile && (
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }}
          className="bg-card border border-white/10 rounded-2xl p-4">
          <p className="text-xs font-bold text-muted-foreground uppercase tracking-widest mb-3">Dein Profil</p>
          <div className="flex flex-wrap gap-2">
            {profile.display_name && (
              <Chip icon="👤">{profile.display_name}</Chip>
            )}
            <Chip icon={<Flame className="w-3 h-3 text-orange-400" />}>
              {profile.current_streak || 0} Tage Streak
            </Chip>
            <Chip icon={<Star className="w-3 h-3 text-violet-400" />}>
              Level {profile.level || 1}
            </Chip>
            {(profile.goals || []).slice(0, 3).map(g => (
              <Chip key={g} icon={CATEGORY_EMOJI[g] || "🎯"}>{g}</Chip>
            ))}
            <Chip icon={<Zap className="w-3 h-3 text-amber-400" />}>
              {profile.difficulty || "mittel"}
            </Chip>
          </div>
        </motion.div>
      )}

      {/* Letzte Quests */}
      {recentQuests.length > 0 && (
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.08 }}
          className="bg-card border border-white/10 rounded-2xl p-4 space-y-2">
          <p className="text-xs font-bold text-muted-foreground uppercase tracking-widest">
            Zuletzt abgeschlossen
          </p>
          {recentQuests.slice(0, 3).map((q, i) => (
            <div key={q.id} className="flex items-center gap-2.5">
              <CheckCircle className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              <span className="text-sm text-foreground truncate">{q.title}</span>
              <span className="text-[10px] text-muted-foreground ml-auto shrink-0">
                {CATEGORY_EMOJI[q.category] || "🎯"}
              </span>
            </div>
          ))}
        </motion.div>
      )}

      {/* Extra-Kontext */}
      <AnimatePresence>
        {showInput && (
          <motion.div
            initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden"
          >
            <div className="bg-card border border-violet-500/30 rounded-2xl p-4 space-y-3">
              <p className="text-xs font-bold text-violet-400">Was möchtest du heute erreichen?</p>
              <textarea
                value={extraInput}
                onChange={e => setExtraInput(e.target.value)}
                placeholder="z.B. Ich habe heute 30 Min Zeit und bin etwas müde..."
                rows={3}
                className="w-full bg-background border border-white/10 rounded-xl px-3 py-2.5 text-sm text-foreground placeholder:text-muted-foreground outline-none focus:border-violet-500/50 resize-none"
              />
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Aktions-Buttons */}
      <div className="flex gap-2">
        <button
          onClick={() => setShowInput(o => !o)}
          className={`flex items-center justify-center gap-1.5 px-4 py-3 rounded-2xl text-sm font-semibold border transition-all ${
            showInput
              ? "bg-violet-500/20 border-violet-500/40 text-violet-300"
              : "bg-card border-white/10 text-muted-foreground hover:border-violet-500/30"
          }`}
        >
          <Plus className="w-4 h-4" /> Kontext
        </button>
        <button
          onClick={handleGenerate}
          disabled={generating}
          className="flex-1 flex items-center justify-center gap-2 bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 text-white font-bold py-3 rounded-2xl text-sm transition-all disabled:opacity-60 shadow-lg shadow-violet-900/30"
        >
          {generating ? (
            <><Loader2 className="w-4 h-4 animate-spin" /> Wird erstellt…</>
          ) : (
            <><Sparkles className="w-4 h-4" /> Quest generieren</>
          )}
        </button>
      </div>

      {/* Generierte Quest */}
      <AnimatePresence>
        {quest && (
          <motion.div
            key="quest-card"
            initial={{ opacity: 0, y: 16, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8 }}
            className="bg-card border border-violet-500/30 rounded-3xl p-5 space-y-4 shadow-lg shadow-violet-900/20"
          >
            {/* Badge-Reihe */}
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-lg">{CATEGORY_EMOJI[quest.category] || "🎯"}</span>
              <span className={`text-[10px] font-bold px-2.5 py-1 rounded-full border ${DIFF_COLOR[quest.difficulty] || DIFF_COLOR.mittel}`}>
                {quest.difficulty}
              </span>
              <span className="flex items-center gap-1 text-[10px] text-muted-foreground ml-auto">
                <Clock className="w-3 h-3" /> {quest.estimated_minutes} Min
              </span>
            </div>

            {/* Titel & Beschreibung */}
            <div>
              <h2 className="text-lg font-black text-foreground leading-snug">{quest.title}</h2>
              <p className="text-sm text-muted-foreground mt-2 leading-relaxed">{quest.description}</p>
            </div>

            {/* Coach Note */}
            {quest.coach_note && (
              <div className="bg-violet-950/40 border border-violet-800/30 rounded-xl px-3.5 py-2.5">
                <p className="text-xs text-violet-300 italic">💬 {quest.coach_note}</p>
              </div>
            )}

            {/* Rewards */}
            <div className="flex items-center gap-3 pt-1">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-300">
                <span>🪙</span> {quest.coin_reward} Coins
              </div>
              <div className="flex items-center gap-1.5 text-xs font-semibold text-violet-300">
                <Zap className="w-3 h-3" /> {quest.xp_reward} XP
              </div>
            </div>

            {/* Aktionen */}
            <div className="flex gap-2 pt-1">
              <button
                onClick={handleGenerate}
                disabled={generating}
                className="flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-muted-foreground text-xs font-semibold transition-colors disabled:opacity-40"
              >
                <RefreshCw className="w-3.5 h-3.5" /> Neu
              </button>
              <button
                onClick={handleSave}
                disabled={saved}
                className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-bold transition-all ${
                  saved
                    ? "bg-emerald-950/50 border border-emerald-700/40 text-emerald-400"
                    : "bg-violet-600 hover:bg-violet-500 text-white"
                }`}
              >
                {saved ? (
                  <><CheckCircle className="w-4 h-4" /> Zu meinen Quests hinzugefügt!</>
                ) : (
                  <><ChevronRight className="w-4 h-4" /> Zu meinen Quests</>
                )}
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Empty state */}
      {!quest && !generating && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.2 }}
          className="text-center py-10 space-y-2">
          <p className="text-4xl">🤖</p>
          <p className="text-sm font-bold text-foreground">Bereit für deine Quest?</p>
          <p className="text-xs text-muted-foreground">
            Dein Coach analysiert dein Profil und erstellt eine<br />personalisierte Aufgabe für heute.
          </p>
        </motion.div>
      )}
    </div>
  );
}

function Chip({ icon, children }) {
  return (
    <div className="flex items-center gap-1.5 bg-white/5 border border-white/10 px-2.5 py-1 rounded-full text-xs text-foreground">
      {typeof icon === "string" ? <span>{icon}</span> : icon}
      <span>{children}</span>
    </div>
  );
}