import React, { useState, useEffect, useRef } from "react";
import React, { useState, useEffect } from "react";
import { toast } from "sonner";
import { motion, AnimatePresence } from "framer-motion";
import { useQueryClient, useMutation, useQuery } from "@tanstack/react-query";
import PullToRefresh from "@/components/ui/PullToRefresh";
import {
  Sparkles, Loader2, CheckCircle, Plus, Zap,
  Flame, Clock, Star, ChevronRight, RefreshCw, Play, X, ArrowLeft
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import auth from "@/services/auth";
import { UserProfileRepo, DailyChallengeRepo } from "@/services/db";
import { generateCoachQuest, saveCoachQuest } from "@/lib/coachQuestGenerator";
import { completeChallenge, startChallenge } from "@/lib/rewardHandler";
import TimerModal from "@/components/challenges/TimerModal";
import QuestSkeleton from "@/components/ui/QuestSkeleton";
import moment from "moment";
import "moment/locale/de";

moment.locale("de");

const CATEGORY_EMOJI = {
  fitness: "💪", lernen: "📚", achtsamkeit: "🧘", produktivitaet: "⚡", soziales: "🤝",
  kochen: "🍳", schule: "🎓", ernaehrung: "🥗", schlaf: "🌙",
};
const DIFF_LABEL = { leicht: "Leicht", mittel: "Mittel", schwer: "Schwer", "sehr leicht": "Sehr leicht", "sehr schwer": "Sehr schwer" };
const DIFF_COLOR = {
  leicht: "text-emerald-400 bg-emerald-950/40 border-emerald-800/40",
  mittel: "text-amber-400 bg-amber-950/40 border-amber-800/40",
  schwer: "text-red-400 bg-red-950/40 border-red-800/40",
};

export default function Coach() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [userReady, setUserReady] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [activeChallenge, setActiveChallenge] = useState(null);
  const [timerOpen, setTimerOpen] = useState(false);
  const [extraInput, setExtraInput] = useState("");
  const [showInput, setShowInput] = useState(false);
  const [filterCat, setFilterCat] = useState("alle");

  const today = moment().format("YYYY-MM-DD");
  const QUESTS_KEY = ["coach-quests", user?.email, today];

  useEffect(() => { init(); }, []);

  const init = async () => {
    const u = await auth.me();
    setUser(u);
    const profiles = await UserProfileRepo.filter({ created_by: u.email });
    if (profiles.length > 0) setProfile(profiles[0]);
    setUserReady(true);
  };

  // React Query for quests
  const { data: todayQuests = [], isLoading } = useQuery({
    queryKey: QUESTS_KEY,
    queryFn: () => DailyChallengeRepo.filter({ user_email: user.email, date: today }, "-created_date", 20),
    enabled: !!user,
    onSuccess: (quests) => {
      if (quests.length === 0 && profile) generateNew(user, profile);
    },
  });

  const startMutation = useMutation({
    mutationFn: (id) => startChallenge(id),
    onMutate: async (id) => {
      await queryClient.cancelQueries({ queryKey: QUESTS_KEY });
      const prev = queryClient.getQueryData(QUESTS_KEY);
      queryClient.setQueryData(QUESTS_KEY, old =>
        (old || []).map(c => c.id === id ? { ...c, status: "in_progress" } : c)
      );
      return { prev };
    },
    onError: (_err, _id, ctx) => {
      queryClient.setQueryData(QUESTS_KEY, ctx.prev);
      setActiveChallenge(null);
      setTimerOpen(false);
    },
  });

  const abortMutation = useMutation({
    mutationFn: (id) => DailyChallengeRepo.update(id, { status: "pending" }),
    onMutate: async (id) => {
      await queryClient.cancelQueries({ queryKey: QUESTS_KEY });
      const prev = queryClient.getQueryData(QUESTS_KEY);
      queryClient.setQueryData(QUESTS_KEY, old =>
        (old || []).map(c => c.id === id ? { ...c, status: "pending" } : c)
      );
      return { prev };
    },
    onError: (_err, _id, ctx) => {
      queryClient.setQueryData(QUESTS_KEY, ctx.prev);
    },
  });

  const completeMutation = useMutation({
    mutationFn: ({ challenge }) => completeChallenge({ challenge, profile, user, today }),
    onMutate: async ({ challenge }) => {
      await queryClient.cancelQueries({ queryKey: QUESTS_KEY });
      const prev = queryClient.getQueryData(QUESTS_KEY);
      queryClient.setQueryData(QUESTS_KEY, old =>
        (old || []).map(c => c.id === challenge.id ? { ...c, status: "completed" } : c)
      );
      return { prev };
    },
    onSuccess: ({ updatedProfile, coinsEarned, levelRewards, newLevel }) => {
      setProfile(updatedProfile);
      // Update coin_reward with actual earned amount
      queryClient.setQueryData(QUESTS_KEY, old =>
        (old || []).map(c => c.id === activeChallenge?.id ? { ...c, status: "completed", coin_reward: coinsEarned } : c)
      );
      if (levelRewards?.length > 0) {
        setTimeout(() => {
          toast.success(`🎉 Level Up! Du bist jetzt Level ${newLevel}!`, { duration: 4000 });
          levelRewards.forEach((r, i) => {
            setTimeout(() => {
              if (r.type === "coins") toast.success(`💰 Level-Belohnung: +${r.amount} Coins!`, { duration: 3000 });
              if (r.type === "character") toast.success(`🐾 Neuer Charakter freigeschaltet: ${r.name}!`, { duration: 4000 });
            }, (i + 1) * 800);
          });
        }, 500);
      }
    },
    onError: (_err, _vars, ctx) => {
      queryClient.setQueryData(QUESTS_KEY, ctx.prev);
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: QUESTS_KEY });
    },
  });

  const generateNew = async (u = user, prof = profile) => {
    if (!u || !prof) return;
    setGenerating(true);
    const quest = await generateCoachQuest({ user: u, profile: prof, extraContext: extraInput.trim() });
    await saveCoachQuest(quest);
    const dc = await DailyChallengeRepo.create({
      user_email: quest.user_email,
      date: quest.planned_date,
      title: quest.title,
      description: quest.description,
      category: quest.category,
      difficulty: quest.difficulty,
      estimated_minutes: quest.estimated_minutes,
      coin_reward: quest.coin_reward,
      xp_reward: quest.xp_reward,
      coach_note: quest.coach_note || "",
      status: "pending",
      template_id: "coach_generated",
    });
    queryClient.setQueryData(QUESTS_KEY, old => [dc, ...(old || [])]);
    setGenerating(false);
    setExtraInput("");
    setShowInput(false);
  };

  const handleStart = async (challenge) => {
    if (challenge.status === "completed") return;
    if (activeChallenge && activeChallenge.id !== challenge.id) return;
    if (activeChallenge && activeChallenge.id === challenge.id) {
      setTimerOpen(true);
      return;
    }
    const started = { ...challenge, status: "in_progress" };
    setActiveChallenge(started);
    setTimerOpen(true);
    startMutation.mutate(challenge.id);
  };

  const handleTimerComplete = async () => {
    if (!activeChallenge || !profile) return;
    completeMutation.mutate({ challenge: activeChallenge });
    setActiveChallenge(null);
    setTimerOpen(false);
  };

  const handleTimerMinimize = () => setTimerOpen(false);

  const handleTimerAbort = async () => {
    if (activeChallenge) {
      abortMutation.mutate(activeChallenge.id);
    }
    setActiveChallenge(null);
    setTimerOpen(false);
  };

  if (isLoading || !userReady) {
    return (
      <div className="max-w-lg mx-auto px-4 pt-5 pb-6 space-y-5">
        <div className="space-y-1 animate-pulse">
          <div className="h-3 w-24 bg-white/10 rounded-full" />
          <div className="h-7 w-48 bg-white/10 rounded-xl" />
          <div className="h-3 w-36 bg-white/8 rounded-full" />
        </div>
        <QuestSkeleton count={3} />
      </div>
    );
  }

  const completed = todayQuests.filter(c => c.status === "completed").length;
  const total = todayQuests.length;
  const CATS = ["alle", "fitness", "schule", "kochen", "lernen", "achtsamkeit", "produktivitaet", "soziales"];
  const filteredQuests = filterCat === "alle" ? todayQuests : todayQuests.filter(q => q.category === filterCat);

  const handleRefresh = async () => {
    await queryClient.invalidateQueries({ queryKey: QUESTS_KEY });
  };

  return (
    <>
      <PullToRefresh onRefresh={handleRefresh}>
      <div className="max-w-lg mx-auto px-4 pt-5 pb-36 space-y-5 overflow-y-auto min-h-screen">

        {/* Header */}
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="flex items-start gap-3">
          <button
            onClick={() => navigate(-1)}
            aria-label="Zurück"
            className="flex items-center justify-center w-11 h-11 rounded-xl bg-white/5 hover:bg-white/10 transition-colors shrink-0 mt-0.5"
          >
            <ArrowLeft className="w-5 h-5 text-foreground" strokeWidth={2.5} />
          </button>
          <div>
            <p className="text-xs font-bold text-violet-400 uppercase tracking-widest">✨ KI-Coach</p>
            <h1 className="text-2xl font-black text-foreground mt-1">Deine Quests</h1>
            <p className="text-sm text-muted-foreground mt-0.5">{moment().format("dddd, D. MMMM")}</p>
          </div>
        </motion.div>

        {/* Fortschritt */}
        {total > 0 && (
          <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }}
            className="bg-card border border-white/10 rounded-2xl p-4 flex items-center gap-4">
            <div className="w-12 h-12 relative shrink-0">
              <svg viewBox="0 0 48 48" className="w-full h-full -rotate-90">
                <circle cx="24" cy="24" r="20" fill="none" stroke="currentColor" strokeWidth="4" className="text-white/10" />
                <circle
                  cx="24" cy="24" r="20" fill="none" stroke="currentColor" strokeWidth="4"
                  strokeDasharray={`${total > 0 ? (completed / total) * 125.6 : 0} 125.6`}
                  strokeLinecap="round" className="text-violet-500 transition-all duration-700"
                />
              </svg>
              <span className="absolute inset-0 flex items-center justify-center text-[12px] font-black text-foreground">
                {total > 0 ? Math.round((completed / total) * 100) : 0}%
              </span>
            </div>
            <div>
              <p className="text-sm font-black text-foreground">{completed} / {total} Quests erledigt</p>
              <p className="text-xs text-muted-foreground mt-0.5">
                {completed === total && total > 0 ? "🎉 Alle Quests geschafft!" : "Weiter so, du schaffst das!"}
              </p>
            </div>
          </motion.div>
        )}

        {/* Neue Quest generieren */}
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.08 }}
          className="space-y-2">
          <AnimatePresence>
            {showInput && (
              <motion.div
                initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }}
                className="overflow-hidden">
                <div className="bg-card border border-violet-500/30 rounded-2xl p-4 space-y-2">
                  <p className="text-xs font-bold text-violet-400">Kontext für deine nächste Quest</p>
                  <textarea
                    value={extraInput}
                    onChange={e => setExtraInput(e.target.value)}
                    placeholder="z.B. Ich habe heute 30 Min Zeit und bin etwas müde…"
                    rows={2}
                    className="w-full bg-background border border-white/10 rounded-xl px-3 py-2.5 text-sm text-foreground placeholder:text-muted-foreground outline-none focus:border-violet-500/50 resize-none"
                  />
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          <div className="flex gap-2">
            <button
              onClick={() => setShowInput(o => !o)}
              aria-label={showInput ? "Kontext-Eingabe schließen" : "Kontext für Quest hinzufügen"}
              aria-expanded={showInput}
              className={`flex items-center justify-center gap-1.5 px-4 py-3 rounded-2xl text-sm font-semibold border transition-all min-h-[48px] min-w-[48px] ${
                showInput ? "bg-violet-500/20 border-violet-500/40 text-violet-300" : "bg-card border-white/10 text-muted-foreground"
              }`}
            >
              {showInput ? <X className="w-4 h-4" aria-hidden="true" /> : <Plus className="w-4 h-4" aria-hidden="true" />}
            </button>
            <button
              onClick={() => generateNew()}
              disabled={generating}
              aria-label="Neue Quest vom KI-Coach generieren"
              className="flex-1 flex items-center justify-center gap-2 bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 text-white font-bold py-3 rounded-2xl text-sm transition-all disabled:opacity-60 shadow-lg shadow-violet-900/30 min-h-[48px]"
            >
              {generating ? (
                <><Loader2 className="w-4 h-4 animate-spin" /> Quest wird erstellt…</>
              ) : (
                <><Sparkles className="w-4 h-4" /> Neue Quest generieren</>
              )}
            </button>
          </div>
        </motion.div>

        {/* Kategorie-Filter */}
        {todayQuests.length > 1 && (
          <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
            {CATS.filter(c => c === "alle" || todayQuests.some(q => q.category === c)).map(cat => (
              <button key={cat} onClick={() => setFilterCat(cat)}
                className={`flex-shrink-0 flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-bold border transition-all ${filterCat === cat ? "bg-violet-600 text-white border-transparent" : "bg-card border-white/10 text-muted-foreground"}`}>
                {cat === "alle" ? "🗂 Alle" : `${CATEGORY_EMOJI[cat] || "🎯"} ${cat.charAt(0).toUpperCase() + cat.slice(1)}`}
              </button>
            ))}
          </div>
        )}

        {/* Quest-Liste */}
        <div className="space-y-3">
          {generating && todayQuests.length === 0 && (
            <div className="text-center py-10 space-y-2">
              <Loader2 className="w-8 h-8 text-violet-400 mx-auto animate-spin" />
              <p className="text-sm text-muted-foreground animate-pulse">✨ Dein Coach erstellt Quests für dich…</p>
            </div>
          )}

          <AnimatePresence>
            {filteredQuests.map((quest, i) => {
              const isActive = activeChallenge?.id === quest.id;
              const isCompleted = quest.status === "completed";
              const isBlocked = activeChallenge && quest.id !== activeChallenge.id && !isCompleted;

              return (
              <motion.div
                key={quest.id}
                initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }}
                className={`border rounded-2xl p-4 space-y-3 transition-all ${
                  isActive
                    ? "bg-violet-950/60 border-violet-500/60 shadow-lg shadow-violet-900/30"
                    : isCompleted
                    ? "bg-card border-emerald-800/30 opacity-60"
                    : isBlocked
                    ? "bg-card border-white/5 opacity-30 pointer-events-none"
                    : "bg-card border-white/10 hover:border-violet-700/30"
                }`}
              >
                {/* Top row */}
                <div className="flex items-start gap-2">
                  <span className="text-lg shrink-0">{CATEGORY_EMOJI[quest.category] || "🎯"}</span>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className={`text-sm font-black leading-snug ${isCompleted ? "line-through text-muted-foreground" : "text-foreground"}`}>
                        {quest.title}
                      </p>
                      {isActive && (
                        <span className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-violet-500/30 border border-violet-500/50 text-[12px] font-black text-violet-300 animate-pulse">
                          <span className="w-1.5 h-1.5 rounded-full bg-violet-400 inline-block" />
                          LÄUFT
                        </span>
                      )}
                    </div>
                    {quest.description && (
                      <p className="text-xs text-muted-foreground mt-1 leading-relaxed">{quest.description}</p>
                    )}
                  </div>
                  {isCompleted && (
                    <CheckCircle className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                  )}
                </div>

                {/* Coach Note */}
                {quest.coach_note && (
                  <div className="bg-violet-950/30 border border-violet-700/30 rounded-xl px-3 py-2">
                    <p className="text-[12px] text-violet-300 italic">💬 {quest.coach_note}</p>
                  </div>
                )}

                {/* Meta */}
                <div className="flex items-center gap-2 flex-wrap">
                  <span className={`text-[12px] font-bold px-2 py-0.5 rounded-full border ${DIFF_COLOR[quest.difficulty] || DIFF_COLOR.mittel}`}>
                    {DIFF_LABEL[quest.difficulty] || quest.difficulty}
                  </span>
                  <span className="flex items-center gap-1 text-[12px] text-muted-foreground">
                    <Clock className="w-3 h-3" /> {quest.estimated_minutes} Min
                  </span>
                  <span className="text-[12px] text-amber-300 font-semibold ml-auto">🪙 {quest.coin_reward}</span>
                  <span className="flex items-center gap-0.5 text-[12px] text-violet-300 font-semibold">
                    <Zap className="w-2.5 h-2.5" /> {quest.xp_reward} XP
                  </span>
                </div>

                {/* Start-Button */}
                {!isCompleted && (
                  <button
                    onClick={() => handleStart(quest)}
                    disabled={isBlocked}
                    aria-label={isActive ? `${quest.title} fortfahren` : `${quest.title} starten`}
                    className={`w-full flex items-center justify-center gap-2 py-3 rounded-xl text-sm font-bold transition-all min-h-[48px] ${
                      isActive
                        ? "bg-violet-500/40 border border-violet-500/60 text-violet-200 shadow shadow-violet-900/30"
                        : "bg-violet-600/20 border border-violet-700/40 text-violet-300 hover:bg-violet-600/40"
                    }`}
                  >
                    <Play className="w-3.5 h-3.5" aria-hidden="true" />
                    {isActive ? "Fortfahren" : "Starten"}
                  </button>
                )}
              </motion.div>
              );
            })}
          </AnimatePresence>

          {!generating && todayQuests.length === 0 && (
            <div className="text-center py-10 space-y-2">
              <p className="text-4xl">🤖</p>
              <p className="text-sm font-bold text-foreground">Noch keine Quests für heute</p>
              <p className="text-xs text-muted-foreground">Dein Coach erstellt gleich deine erste Quest.</p>
            </div>
          )}
        </div>
      </div>
      </PullToRefresh>

      {/* Floating Banner wenn Quest aktiv aber Timer minimiert */}
      {activeChallenge && !timerOpen && (
        <motion.div
          initial={{ y: 80, opacity: 0 }} animate={{ y: 0, opacity: 1 }}
          className="fixed bottom-[calc(100px+env(safe-area-inset-bottom,0px))] left-0 right-0 z-40 flex justify-center px-4 pointer-events-none"
        >
          <button
            onClick={() => setTimerOpen(true)}
            className="pointer-events-auto flex items-center gap-3 bg-violet-600 hover:bg-violet-500 text-white px-5 py-3 rounded-2xl shadow-xl shadow-violet-900/50 transition-all"
          >
            <span className="w-2.5 h-2.5 rounded-full bg-white animate-pulse" />
            <div className="text-left">
              <p className="text-xs font-black leading-none">{activeChallenge.title}</p>
              <p className="text-[12px] text-violet-200 mt-0.5">Quest läuft – tippen zum Fortfahren</p>
            </div>
            <Play className="w-4 h-4 ml-1" />
          </button>
        </motion.div>
      )}

      {/* Timer Popup */}
      {activeChallenge && timerOpen && (
        <TimerModal
          challenge={activeChallenge}
          streak={profile?.current_streak || 0}
          onComplete={handleTimerComplete}
          onClose={handleTimerAbort}
        />
      )}
    </>
  );
}