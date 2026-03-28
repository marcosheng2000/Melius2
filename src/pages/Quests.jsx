/**
 * QUESTS PAGE
 * Täglich generiertes Quest-System mit 4 Tiers × 3 Quests pro Kategorie.
 * Quests werden einmal täglich generiert und gespeichert – kein Re-Generate bei jedem Öffnen.
 */
import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Sparkles, Loader2, RefreshCw, Zap } from "lucide-react";
import moment from "moment";
import "moment/locale/de";
import auth from "@/services/auth";
import { UserProfileRepo, QuestRepo } from "@/services/db";
import { completeChallenge } from "@/lib/rewardHandler";
import { generateDailyQuestSet, generateSingleAiQuest, DIFFICULTY_TIERS } from "@/lib/questGenerator";
import TierSection from "@/components/quests/TierSection";
import QuestTimerModal from "@/components/quests/QuestTimerModal";
import PullToRefresh from "@/components/ui/PullToRefresh";

moment.locale("de");

const CATEGORIES = [
  { key: "fitness",       label: "Fitness",       emoji: "💪" },
  { key: "lernen",        label: "Lernen",         emoji: "📚" },
  { key: "produktivitaet",label: "Produktivität",  emoji: "⚡" },
  { key: "achtsamkeit",   label: "Achtsamkeit",    emoji: "🧘" },
  { key: "disziplin",     label: "Disziplin",      emoji: "🎯" },
  { key: "soziales",      label: "Soziales",       emoji: "🤝" },
  { key: "kochen",        label: "Kochen",         emoji: "🍳" },
  { key: "schule",        label: "Schule",         emoji: "🎓" },
  { key: "kreativitaet",  label: "Kreativität",    emoji: "🎨" },
  { key: "ernaehrung",    label: "Ernährung",      emoji: "🥗" },
];

const MAX_AI_QUESTS_PER_DAY = 5;

export default function Quests() {
  const queryClient = useQueryClient();
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [ready, setReady] = useState(false);
  const [activeCategory, setActiveCategory] = useState(null);
  const [activeQuest, setActiveQuest] = useState(null);
  const [timerOpen, setTimerOpen] = useState(false);
  const [generatingSet, setGeneratingSet] = useState(false);
  const [generatingAi, setGeneratingAi] = useState(false);

  const today = moment().format("YYYY-MM-DD");

  useEffect(() => { init(); }, []);

  const init = async () => {
    const u = await auth.me();
    setUser(u);
    const profiles = await UserProfileRepo.filter({ created_by: u.email });
    const prof = profiles[0] || null;
    setProfile(prof);

    // Default-Kategorie aus Nutzerprofil
    const firstGoal = prof?.goals?.[0] || "fitness";
    setActiveCategory(firstGoal);
    setReady(true);
  };

  // Quests für heute + aktive Kategorie laden
  const questsKey = ["quests", user?.email, today, activeCategory];
  const { data: quests = [], isLoading: loadingQuests } = useQuery({
    queryKey: questsKey,
    queryFn: () => QuestRepo.filter({ user_email: user.email, date: today, category: activeCategory }),
    enabled: !!user && !!activeCategory,
  });

  // Auto-generieren wenn noch keine Quests für heute
  useEffect(() => {
    if (ready && user && profile && activeCategory && !loadingQuests && quests.length === 0 && !generatingSet) {
      generateQuestSet();
    }
  }, [ready, user, profile, activeCategory, loadingQuests, quests.length]);

  const generateQuestSet = async () => {
    if (!user || !profile || generatingSet) return;
    setGeneratingSet(true);
    const generated = await generateDailyQuestSet({ user, profile, category: activeCategory });
    await Promise.all(generated.map(q => QuestRepo.create(q)));
    queryClient.invalidateQueries({ queryKey: questsKey });
    setGeneratingSet(false);
  };

  // AI Extra-Quest
  const aiQuestsToday = quests.filter(q => q.source === "ai").length;
  const canGenerateAi = aiQuestsToday < MAX_AI_QUESTS_PER_DAY;

  const handleGenerateAiQuest = async () => {
    if (!canGenerateAi || generatingAi) return;
    setGeneratingAi(true);
    const difficulty = DIFFICULTY_TIERS[Math.floor(Math.random() * DIFFICULTY_TIERS.length)].key;
    const q = await generateSingleAiQuest({ user, profile, category: activeCategory, difficulty });
    const created = await QuestRepo.create(q);
    queryClient.setQueryData(questsKey, old => [created, ...(old || [])]);
    setGeneratingAi(false);
  };

  // Start Quest
  const handleStart = (quest) => {
    if (quest.status === "completed") return;
    if (activeQuest && activeQuest.id === quest.id) { setTimerOpen(true); return; }
    setActiveQuest(quest);
    setTimerOpen(true);
    QuestRepo.update(quest.id, { status: "in_progress" });
    queryClient.setQueryData(questsKey, old =>
      (old || []).map(q => q.id === quest.id ? { ...q, status: "in_progress" } : q)
    );
  };

  // Complete Quest
  const completeMutation = useMutation({
    mutationFn: async ({ quest }) => {
      const challengeForReward = {
        id: quest.id,
        title: quest.title,
        status: quest.status,
        coin_reward: quest.coin_reward,
        xp_reward: quest.xp_reward,
        category: quest.category,
        estimated_minutes: quest.duration_minutes,
      };
      return completeChallenge({ challenge: challengeForReward, profile, user, today });
    },
    onMutate: async ({ quest }) => {
      queryClient.setQueryData(questsKey, old =>
        (old || []).map(q => q.id === quest.id ? { ...q, status: "completed" } : q)
      );
    },
    onSuccess: ({ updatedProfile }) => {
      setProfile(updatedProfile);
      queryClient.invalidateQueries({ queryKey: questsKey });
    },
  });

  const handleTimerComplete = () => {
    if (!activeQuest) return;
    completeMutation.mutate({ quest: activeQuest });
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

  // Quests nach Tier gruppieren
  const questsByTier = {};
  DIFFICULTY_TIERS.forEach(t => {
    questsByTier[t.key] = quests.filter(q => q.difficulty === t.key);
  });

  const completedCount = quests.filter(q => q.status === "completed").length;
  const userCategories = profile?.goals?.length > 0
    ? CATEGORIES.filter(c => profile.goals.includes(c.key))
    : CATEGORIES.slice(0, 5);

  if (!ready) {
    return (
      <div className="flex items-center justify-center min-h-[70vh]">
        <div className="w-8 h-8 border-2 border-violet-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  const activeCat = CATEGORIES.find(c => c.key === activeCategory);

  return (
    <>
      <PullToRefresh onRefresh={() => queryClient.invalidateQueries({ queryKey: questsKey })}>
        <div className="max-w-lg mx-auto px-4 pt-5 pb-36 space-y-5">

          {/* Header */}
          <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
            <p className="text-xs font-bold text-violet-400 uppercase tracking-widest">⚔ {moment().format("dddd, D. MMMM")}</p>
            <h1 className="text-2xl font-black text-foreground mt-1">Tägliche Quests</h1>
          </motion.div>

          {/* Kategorie-Tabs */}
          <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }}>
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

          {/* Fortschritt */}
          {quests.length > 0 && (
            <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.08 }}
              className="bg-card border border-white/10 rounded-2xl p-4 flex items-center gap-4">
              <div className="w-12 h-12 relative shrink-0">
                <svg viewBox="0 0 48 48" className="w-full h-full -rotate-90">
                  <circle cx="24" cy="24" r="20" fill="none" stroke="currentColor" strokeWidth="4" className="text-white/10" />
                  <circle cx="24" cy="24" r="20" fill="none" stroke="currentColor" strokeWidth="4"
                    strokeDasharray={`${quests.length > 0 ? (completedCount / quests.length) * 125.6 : 0} 125.6`}
                    strokeLinecap="round" className="text-violet-500 transition-all duration-700"
                  />
                </svg>
                <span className="absolute inset-0 flex items-center justify-center text-[10px] font-black text-foreground">
                  {quests.length > 0 ? Math.round((completedCount / quests.length) * 100) : 0}%
                </span>
              </div>
              <div className="flex-1">
                <p className="text-sm font-black text-foreground">{activeCat?.emoji} {activeCat?.label}</p>
                <p className="text-xs text-muted-foreground mt-0.5">
                  {completedCount} / {quests.length} Quests erledigt
                  {completedCount === quests.length && quests.length > 0 && " 🎉"}
                </p>
              </div>
              <button onClick={handleGenerateAiQuest} disabled={!canGenerateAi || generatingAi}
                className="flex items-center gap-1.5 text-xs font-bold text-violet-400 border border-violet-700/40 bg-violet-950/40 px-3 py-1.5 rounded-xl disabled:opacity-40 transition-all hover:border-violet-500">
                {generatingAi ? <Loader2 className="w-3 h-3 animate-spin" /> : <Sparkles className="w-3 h-3" />}
                AI ({MAX_AI_QUESTS_PER_DAY - aiQuestsToday} übrig)
              </button>
            </motion.div>
          )}

          {/* Quest-Sets nach Tier */}
          {(loadingQuests || generatingSet) ? (
            <div className="space-y-3">
              {[...Array(4)].map((_, i) => (
                <div key={i} className="h-16 bg-card border border-white/10 rounded-2xl animate-pulse" />
              ))}
              {generatingSet && (
                <div className="text-center py-4 space-y-2">
                  <Loader2 className="w-6 h-6 text-violet-400 mx-auto animate-spin" />
                  <p className="text-xs text-muted-foreground">✨ Deine Quests werden erstellt…</p>
                </div>
              )}
            </div>
          ) : (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.1 }}
              className="space-y-4">
              {DIFFICULTY_TIERS.map(tier => (
                <TierSection
                  key={tier.key}
                  tierKey={tier.key}
                  quests={questsByTier[tier.key] || []}
                  activeQuestId={activeQuest?.id}
                  onStart={handleStart}
                />
              ))}
            </motion.div>
          )}
        </div>
      </PullToRefresh>

      {/* Floating Banner */}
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

      {/* Timer Modal */}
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