/**
 * QUESTS PAGE
 * 1 Quest pro Tag pro Kategorie.
 * Schwierigkeit steigt automatisch mit dem XP-Level des Nutzers.
 */
import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Loader2, Zap, Star, Lock } from "lucide-react";
import moment from "moment";
import "moment/locale/de";
import auth from "@/services/auth";
import { UserProfileRepo, QuestRepo } from "@/services/db";
import { completeChallenge } from "@/lib/rewardHandler";
import { generateDailyQuestSet, getDifficultyForXp, DIFFICULTY_TIERS } from "@/lib/questGenerator";
import QuestTimerModal from "@/components/quests/QuestTimerModal";
import PullToRefresh from "@/components/ui/PullToRefresh";

moment.locale("de");

const CATEGORIES = [
  { key: "fitness",        label: "Fitness",       emoji: "💪" },
  { key: "lernen",         label: "Lernen",         emoji: "📚" },
  { key: "produktivitaet", label: "Produktivität",  emoji: "⚡" },
  { key: "achtsamkeit",    label: "Achtsamkeit",    emoji: "🧘" },
  { key: "disziplin",      label: "Disziplin",      emoji: "🎯" },
  { key: "soziales",       label: "Soziales",       emoji: "🤝" },
  { key: "kochen",         label: "Kochen",         emoji: "🍳" },
  { key: "schule",         label: "Schule",         emoji: "🎓" },
  { key: "kreativitaet",   label: "Kreativität",    emoji: "🎨" },
  { key: "ernaehrung",     label: "Ernährung",      emoji: "🥗" },
];

const TIER_STYLES = {
  effortless:  { bg: "bg-emerald-950/40", border: "border-emerald-700/40", text: "text-emerald-400", badge: "bg-emerald-900/60 text-emerald-300" },
  everyday:    { bg: "bg-sky-950/40",     border: "border-sky-700/40",     text: "text-sky-400",     badge: "bg-sky-900/60 text-sky-300" },
  hard:        { bg: "bg-orange-950/40",  border: "border-orange-700/40",  text: "text-orange-400",  badge: "bg-orange-900/60 text-orange-300" },
  unbreakable: { bg: "bg-red-950/40",     border: "border-red-700/40",     text: "text-red-400",     badge: "bg-red-900/60 text-red-300" },
};

// XP-Schwellen anzeigen
const XP_NEXT = { effortless: 200, everyday: 700, hard: 2000, unbreakable: null };

export default function Quests() {
  const queryClient = useQueryClient();
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [ready, setReady] = useState(false);
  const [activeCategory, setActiveCategory] = useState(null);
  const [activeQuest, setActiveQuest] = useState(null);
  const [timerOpen, setTimerOpen] = useState(false);
  const [generatingSet, setGeneratingSet] = useState(false);

  const today = moment().format("YYYY-MM-DD");

  useEffect(() => { init(); }, []);

  const init = async () => {
    const u = await auth.me();
    setUser(u);
    const profiles = await UserProfileRepo.filter({ created_by: u.email });
    const prof = profiles[0] || null;
    setProfile(prof);
    const firstGoal = prof?.goals?.[0] || "fitness";
    setActiveCategory(firstGoal);
    setReady(true);
  };

  const questsKey = ["quests", user?.email, today, activeCategory];
  const { data: quests = [], isLoading: loadingQuests } = useQuery({
    queryKey: questsKey,
    queryFn: () => QuestRepo.filter({ user_email: user.email, date: today, category: activeCategory }),
    enabled: !!user && !!activeCategory,
  });

  // 1 Quest generieren wenn noch keine da
  useEffect(() => {
    if (ready && user && profile && activeCategory && !loadingQuests && quests.length === 0 && !generatingSet) {
      handleGenerate();
    }
  }, [ready, user, profile, activeCategory, loadingQuests, quests.length]);

  const handleGenerate = async () => {
    if (!user || !profile || generatingSet) return;
    setGeneratingSet(true);
    const generated = await generateDailyQuestSet({ user, profile, category: activeCategory });
    await Promise.all(generated.map(q => QuestRepo.create(q)));
    queryClient.invalidateQueries({ queryKey: questsKey });
    setGeneratingSet(false);
  };

  const quest = quests[0] || null;

  // Start Quest
  const handleStart = () => {
    if (!quest || quest.status === "completed") return;
    if (activeQuest?.id === quest.id) { setTimerOpen(true); return; }
    setActiveQuest(quest);
    setTimerOpen(true);
    QuestRepo.update(quest.id, { status: "in_progress" });
    queryClient.setQueryData(questsKey, old =>
      (old || []).map(q => q.id === quest.id ? { ...q, status: "in_progress" } : q)
    );
  };

  const completeMutation = useMutation({
    mutationFn: async ({ q }) => {
      const challengeForReward = {
        id: q.id, title: q.title, status: q.status,
        coin_reward: q.coin_reward, xp_reward: q.xp_reward,
        category: q.category, estimated_minutes: q.duration_minutes,
      };
      return completeChallenge({ challenge: challengeForReward, profile, user, today });
    },
    onMutate: async ({ q }) => {
      queryClient.setQueryData(questsKey, old =>
        (old || []).map(x => x.id === q.id ? { ...x, status: "completed" } : x)
      );
    },
    onSuccess: ({ updatedProfile }) => {
      setProfile(updatedProfile);
      queryClient.invalidateQueries({ queryKey: questsKey });
    },
  });

  const handleTimerComplete = () => {
    if (!activeQuest) return;
    completeMutation.mutate({ q: activeQuest });
    setActiveQuest(null);
    setTimerOpen(false);
  };

  const handleTimerClose = () => {
    if (activeQuest) {
      QuestRepo.update(activeQuest.id, { status: "pending" });
      queryClient.setQueryData(questsKey, old =>
        (old || []).map(q => q.id === activeQuest.id ? { ...q, status: "pending" } : q)
      );
    }
    setActiveQuest(null);
    setTimerOpen(false);
  };

  const totalXp = profile?.total_xp || 0;
  const currentDifficulty = getDifficultyForXp(totalXp);
  const currentTier = DIFFICULTY_TIERS.find(t => t.key === currentDifficulty);
  const nextXp = XP_NEXT[currentDifficulty];
  const tierStyle = TIER_STYLES[currentDifficulty] || TIER_STYLES.everyday;

  const userCategories = profile?.goals?.length > 0
    ? CATEGORIES.filter(c => profile.goals.includes(c.key))
    : CATEGORIES.slice(0, 5);

  const activeCat = CATEGORIES.find(c => c.key === activeCategory);

  if (!ready) {
    return (
      <div className="flex items-center justify-center min-h-[70vh]">
        <div className="w-8 h-8 border-2 border-violet-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <>
      <PullToRefresh onRefresh={() => queryClient.invalidateQueries({ queryKey: questsKey })}>
        <div className="max-w-lg mx-auto px-4 pt-5 pb-36 space-y-5">

          {/* Header */}
          <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
            <p className="text-xs font-bold text-violet-400 uppercase tracking-widest">⚔ {moment().format("dddd, D. MMMM")}</p>
            <h1 className="text-2xl font-black text-foreground mt-1">Tägliche Quest</h1>
          </motion.div>

          {/* XP-Level Anzeige */}
          <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.04 }}
            className={`rounded-2xl border p-4 ${tierStyle.bg} ${tierStyle.border}`}>
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <span className="text-lg">{currentTier?.emoji}</span>
                <span className={`text-sm font-black ${tierStyle.text}`}>{currentTier?.label}</span>
                <span className="text-xs text-muted-foreground">– {currentTier?.description}</span>
              </div>
              <div className="flex items-center gap-1 text-xs font-bold text-muted-foreground">
                <Star className="w-3.5 h-3.5 text-amber-400" />
                {totalXp} XP
              </div>
            </div>
            {/* Fortschritt zur nächsten Stufe */}
            {nextXp && (
              <div>
                <div className="flex justify-between text-[10px] text-muted-foreground mb-1">
                  <span>Nächste Stufe</span>
                  <span>{totalXp} / {nextXp} XP</span>
                </div>
                <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-700 ${tierStyle.text} bg-current`}
                    style={{ width: `${Math.min((totalXp / nextXp) * 100, 100)}%` }}
                  />
                </div>
              </div>
            )}
            {!nextXp && (
              <p className="text-[10px] text-muted-foreground">🏆 Maximale Stufe erreicht!</p>
            )}
          </motion.div>

          {/* Kategorie-Tabs */}
          <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.06 }}>
            <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
              {userCategories.map(cat => (
                <button
                  key={cat.key}
                  onClick={() => setActiveCategory(cat.key)}
                  className={`flex-shrink-0 flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold border transition-all ${
                    activeCategory === cat.key
                      ? "bg-violet-600 text-white border-transparent shadow-lg shadow-violet-900/30"
                      : "bg-card border-white/10 text-muted-foreground hover:border-violet-700/40"
                  }`}
                >
                  <span>{cat.emoji}</span> {cat.label}
                </button>
              ))}
            </div>
          </motion.div>

          {/* Quest Card */}
          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
            {(loadingQuests || generatingSet) ? (
              <div className="bg-card border border-white/10 rounded-2xl p-8 flex flex-col items-center gap-3">
                <Loader2 className="w-7 h-7 text-violet-400 animate-spin" />
                <p className="text-xs text-muted-foreground">
                  {generatingSet ? "✨ Quest wird erstellt…" : "Laden…"}
                </p>
              </div>
            ) : quest ? (
              <div className={`rounded-2xl border p-5 space-y-4 ${tierStyle.bg} ${tierStyle.border}`}>
                {/* Tier Badge */}
                <div className="flex items-center justify-between">
                  <span className={`text-xs font-bold px-2.5 py-1 rounded-lg ${tierStyle.badge}`}>
                    {currentTier?.emoji} {currentTier?.label}
                  </span>
                  {quest.status === "completed" && (
                    <span className="text-xs font-bold text-emerald-400 bg-emerald-950/60 px-2.5 py-1 rounded-lg">✓ Erledigt</span>
                  )}
                  {quest.status === "in_progress" && (
                    <span className="text-xs font-bold text-violet-400 bg-violet-950/60 px-2.5 py-1 rounded-lg animate-pulse">● Aktiv</span>
                  )}
                </div>

                {/* Title & Description */}
                <div>
                  <h2 className={`text-xl font-black text-foreground leading-tight ${quest.status === "completed" ? "line-through opacity-50" : ""}`}>
                    {quest.title}
                  </h2>
                  <p className="text-sm text-muted-foreground mt-2 leading-relaxed">{quest.description}</p>
                </div>

                {/* Meta */}
                <div className="flex items-center gap-3 text-xs text-muted-foreground">
                  <span>⏱ {quest.duration_minutes} Min</span>
                  <span>🪙 {quest.coin_reward} Coins</span>
                  <span className="text-amber-400">⭐ {quest.xp_reward} XP</span>
                </div>

                {/* CTA */}
                {quest.status !== "completed" && (
                  <button
                    onClick={handleStart}
                    className="w-full py-3.5 rounded-xl font-black text-sm text-white bg-violet-600 hover:bg-violet-500 active:scale-95 transition-all shadow-lg shadow-violet-900/40"
                  >
                    {quest.status === "in_progress" ? "⚡ Fortfahren" : "🚀 Quest starten"}
                  </button>
                )}

                {quest.status === "completed" && (
                  <div className="text-center py-2 text-2xl">🎉</div>
                )}
              </div>
            ) : (
              <div className="bg-card border border-white/10 rounded-2xl p-8 text-center text-muted-foreground text-sm">
                Keine Quest gefunden.
              </div>
            )}
          </motion.div>

          {/* Tier-Übersicht */}
          <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}>
            <p className="text-xs font-bold text-muted-foreground uppercase tracking-widest mb-3">Schwierigkeitsstufen</p>
            <div className="space-y-2">
              {DIFFICULTY_TIERS.map(tier => {
                const style = TIER_STYLES[tier.key];
                const isUnlocked = totalXp >= tier.xpThreshold;
                const isCurrent = tier.key === currentDifficulty;
                return (
                  <div key={tier.key}
                    className={`flex items-center gap-3 px-4 py-2.5 rounded-xl border transition-all ${
                      isCurrent ? `${style.bg} ${style.border}` : "bg-card/40 border-white/5 opacity-50"
                    }`}>
                    <span className="text-base">{isUnlocked ? tier.emoji : "🔒"}</span>
                    <div className="flex-1">
                      <p className={`text-xs font-black ${isCurrent ? style.text : "text-muted-foreground"}`}>
                        {tier.label} {isCurrent && "← du bist hier"}
                      </p>
                      <p className="text-[10px] text-muted-foreground">{tier.description} · ab {tier.xpThreshold} XP</p>
                    </div>
                    {!isUnlocked && <Lock className="w-3 h-3 text-muted-foreground" />}
                  </div>
                );
              })}
            </div>
          </motion.div>
        </div>
      </PullToRefresh>

      {/* Floating Banner wenn aktiv aber Modal zu */}
      <AnimatePresence>
        {activeQuest && !timerOpen && (
          <motion.div
            initial={{ y: 80, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 80, opacity: 0 }}
            className="fixed bottom-[calc(100px+env(safe-area-inset-bottom,0px))] left-0 right-0 z-40 flex justify-center px-4 pointer-events-none"
          >
            <button onClick={() => setTimerOpen(true)}
              className="pointer-events-auto flex items-center gap-3 bg-violet-600 hover:bg-violet-500 text-white px-5 py-3 rounded-2xl shadow-xl shadow-violet-900/50 transition-all">
              <span className="w-2.5 h-2.5 rounded-full bg-white animate-pulse" />
              <div className="text-left">
                <p className="text-xs font-black leading-none">{activeQuest.title}</p>
                <p className="text-[10px] text-violet-200 mt-0.5">Quest läuft – tippen zum Fortfahren</p>
              </div>
              <Zap className="w-4 h-4 ml-1" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {activeQuest && timerOpen && (
          <QuestTimerModal
            quest={activeQuest}
            onComplete={handleTimerComplete}
            onClose={handleTimerClose}
          />
        )}
      </AnimatePresence>
    </>
  );
}