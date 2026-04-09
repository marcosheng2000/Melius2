/**
 * QUESTS PAGE — Game Lobby Feel
 * Hero-Card + secondary cards, category tabs, sounds
 */
import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Loader2, Zap, RefreshCw, Sparkles, Calendar, Swords, ChevronRight } from "lucide-react";
import moment from "moment";
import "moment/locale/de";
import { useAuth } from "@/lib/AuthContext";
import { UserProfileRepo, QuestRepo, EventPrepPlanRepo, CalendarGoalRepo } from "@/services/db";
import { completeChallenge } from "@/lib/rewardHandler";
import {
  generateDailyQuestSet,
  generateAdaptiveQuest,
  getDifficultyForXp,
  DIFFICULTY_TIERS,
} from "@/lib/questGenerator";
import QuestTimerModal from "@/components/quests/QuestTimerModal";
import QuestCompletionScreen from "@/components/quests/QuestCompletionScreen";
import PullToRefresh from "@/components/ui/PullToRefresh";
import { Sounds } from "@/lib/sounds";

moment.locale("de");

const TIER_STYLES = {
  effortless:  { bg: "from-emerald-950/60 to-emerald-900/20", border: "border-emerald-700/40", text: "text-emerald-400", bar: "bg-emerald-500", badge: "bg-emerald-900/70 text-emerald-300", btn: "bg-emerald-600 hover:bg-emerald-500 shadow-emerald-900/40" },
  everyday:    { bg: "from-sky-950/60 to-sky-900/20",         border: "border-sky-700/40",     text: "text-sky-400",     bar: "bg-sky-500",     badge: "bg-sky-900/70 text-sky-300",     btn: "bg-sky-600 hover:bg-sky-500 shadow-sky-900/40" },
  hard:        { bg: "from-orange-950/60 to-orange-900/20",   border: "border-orange-700/40",  text: "text-orange-400",  bar: "bg-orange-500",  badge: "bg-orange-900/70 text-orange-300", btn: "bg-orange-600 hover:bg-orange-500 shadow-orange-900/40" },
  unbreakable: { bg: "from-red-950/60 to-red-900/20",         border: "border-red-700/40",     text: "text-red-400",     bar: "bg-red-500",     badge: "bg-red-900/70 text-red-300",     btn: "bg-red-600 hover:bg-red-500 shadow-red-900/40" },
};

const ALL_CAT_MAP = {
  fitness:        { label: "Fitness",       emoji: "💪" },
  lernen:         { label: "Lernen",         emoji: "📚" },
  produktivitaet: { label: "Produktivität",  emoji: "⚡" },
  achtsamkeit:    { label: "Achtsamkeit",    emoji: "🧘" },
  disziplin:      { label: "Disziplin",      emoji: "🎯" },
  soziales:       { label: "Soziales",       emoji: "🤝" },
  kochen:         { label: "Kochen",         emoji: "🍳" },
  schule:         { label: "Schule",         emoji: "🎓" },
  kreativitaet:   { label: "Kreativität",    emoji: "🎨" },
  ernaehrung:     { label: "Ernährung",      emoji: "🥗" },
  gesundheit:     { label: "Gesundheit",     emoji: "❤️" },
  schlaf:         { label: "Schlaf",         emoji: "🌙" },
  fokus:          { label: "Fokus",          emoji: "🔍" },
};

const XP_NEXT = { effortless: 200, everyday: 700, hard: 2000, unbreakable: null };
const MAX_REROLLS = 3;

export default function Quests() {
  const queryClient = useQueryClient();
  const { user: authUser } = useAuth();
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [ready, setReady] = useState(false);
  const [activeCategory, setActiveCategory] = useState(null);
  const [activeQuest, setActiveQuest] = useState(null);
  const [timerOpen, setTimerOpen] = useState(false);
  const [generatingSet, setGeneratingSet] = useState(false);
  const [rerolling, setRerolling] = useState(false);
  const [rerollsToday, setRerollsToday] = useState(0);
  const [completionData, setCompletionData] = useState(null);
  const [activePrepPlan, setActivePrepPlan] = useState(null);
  const [prepPlanQuests, setPrepPlanQuests] = useState([]);
  const [todayCalendarGoals, setTodayCalendarGoals] = useState([]);

  const today = moment().format("YYYY-MM-DD");

  useEffect(() => { if (authUser) init(authUser); }, [authUser]);

  const init = async (u) => {
    setUser(u);
    const profiles = await UserProfileRepo.filter({ created_by: u.email });
    const prof = profiles[0] || null;
    setProfile(prof);
    if (prof?.reroll_date === today) setRerollsToday(prof.rerolls_today || 0);

    const plans = await EventPrepPlanRepo.filter({ user_email: u.email, status: "active" }, "-created_date", 5);
    const todayPlan = plans.find(p => today >= p.prep_start_date && today <= p.prep_end_date);
    setActivePrepPlan(todayPlan || null);
    if (todayPlan) {
      setPrepPlanQuests((todayPlan.quest_plan || []).filter(q => q.date === today));
    }

    const calGoals = await CalendarGoalRepo.filter({ user_email: u.email, date: today });
    setTodayCalendarGoals(calGoals);

    const firstGoal = prof?.goals?.[0] || "fitness";
    setActiveCategory(firstGoal);
    setReady(true);
  };

  const questsKey = ["quests", user?.email, today, activeCategory];
  const { data: quests = [], isLoading: loadingQuests } = useQuery({
    queryKey: questsKey,
    queryFn: () => QuestRepo.filter({ user_email: user.email, date: today, category: activeCategory }),
    enabled: !!user && !!activeCategory && activeCategory !== "__routine__",
  });

  useEffect(() => {
    if (!ready || !user || !profile || !activeCategory || activeCategory === "__routine__" || loadingQuests || generatingSet) return;
    if (quests.length === 0) handleGenerate();
  }, [ready, user, profile, activeCategory, loadingQuests]);

  const allDone = quests.length > 0 && quests.every(q => q.status === "completed");

  const handleGenerate = async () => {
    if (!user || !profile || generatingSet) return;
    setGeneratingSet(true);
    const existing = await QuestRepo.filter({ user_email: user.email, date: today, category: activeCategory });
    await Promise.all(existing.filter(q => q.status !== "completed").map(q => QuestRepo.delete(q.id)));
    const generated = await generateDailyQuestSet({ user, profile, category: activeCategory });
    await Promise.all(generated.map(q => QuestRepo.create(q)));
    queryClient.invalidateQueries({ queryKey: questsKey });
    setGeneratingSet(false);
  };

  const handleReroll = async () => {
    if (rerolling || rerollsToday >= MAX_REROLLS) return;
    const questToReplace = quests.find(q => q.status !== "completed");
    if (!questToReplace) return;
    setRerolling(true);
    Sounds.reroll();
    const difficulty = getDifficultyForXp(profile?.total_xp || 0);
    const newQuest = await generateAdaptiveQuest({ user, profile, category: activeCategory, difficulty, today });
    await QuestRepo.update(questToReplace.id, {
      title: newQuest.title, description: newQuest.description,
      duration_minutes: newQuest.duration_minutes, coin_reward: newQuest.coin_reward,
      xp_reward: newQuest.xp_reward, status: "pending",
    });
    const newRerolls = rerollsToday + 1;
    setRerollsToday(newRerolls);
    await UserProfileRepo.update(profile.id, { rerolls_today: newRerolls, reroll_date: today });
    queryClient.invalidateQueries({ queryKey: questsKey });
    setRerolling(false);
  };

  // Adaptive Quest ist die HERO-Quest (oben, prominent)
  const adaptiveQuest = quests.find(q => q.is_adaptive) || null;
  const regularQuest = quests.find(q => !q.is_adaptive) || null;

  const isPrepQuest = (id) => typeof id === "string" && id.startsWith("prep_");

  const handleStart = (quest) => {
    if (quest.status === "completed") return;
    Sounds.questStart();
    if (activeQuest?.id === quest.id) { setTimerOpen(true); return; }
    setActiveQuest(quest);
    setTimerOpen(true);
    if (!isPrepQuest(quest.id)) {
      QuestRepo.update(quest.id, { status: "in_progress" });
      queryClient.setQueryData(questsKey, old =>
        (old || []).map(q => q.id === quest.id ? { ...q, status: "in_progress" } : q)
      );
    }
  };

  const completeMutation = useMutation({
    mutationFn: async ({ quest }) => {
      const challengeForReward = {
        id: quest.id, title: quest.title, status: quest.status,
        coin_reward: quest.coin_reward, xp_reward: quest.xp_reward,
        category: quest.category, estimated_minutes: quest.duration_minutes,
        difficulty: quest.difficulty, _source: "quest",
      };
      return completeChallenge({ challenge: challengeForReward, profile, user, today });
    },
    onMutate: async ({ quest }) => {
      queryClient.setQueryData(questsKey, old =>
        (old || []).map(q => q.id === quest.id ? { ...q, status: "completed" } : q)
      );
    },
    onSuccess: ({ updatedProfile, coinsEarned, xpEarned, newLevel, oldLevel, newAchievements, rareBonus }) => {
      setProfile(updatedProfile);
      queryClient.invalidateQueries({ queryKey: questsKey });
      setCompletionData({
        quest: activeQuest, coinsEarned, xpEarned,
        streak: updatedProfile.current_streak || 0,
        newLevel: newLevel > (oldLevel || 0) ? newLevel : null,
        oldLevel, newAchievements: newAchievements || [], rareBonus,
      });
    },
  });

  const handleTimerComplete = () => {
    if (!activeQuest) return;
    completeMutation.mutate({ quest: activeQuest });
    setTimerOpen(false);
  };

  // Direct complete for non-timer quests
  const handleDirectComplete = (quest) => {
    if (quest.status === "completed") return;
    Sounds.questComplete?.() || Sounds.levelUp?.();
    setActiveQuest(quest);
    completeMutation.mutate({ quest });
  };

  const handleTimerClose = () => {
    if (activeQuest && !isPrepQuest(activeQuest.id)) {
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
  const tierStyle = TIER_STYLES[currentDifficulty] || TIER_STYLES.everyday;
  const nextXp = XP_NEXT[currentDifficulty];

  const userGoals = profile?.goals || ["fitness", "lernen", "achtsamkeit"];
  const tabCategories = userGoals.slice(0, 3).map(key => ({
    key, label: ALL_CAT_MAP[key]?.label || key, emoji: ALL_CAT_MAP[key]?.emoji || "⭐",
  }));
  const hasRoutineToday = prepPlanQuests.length > 0 || todayCalendarGoals.length > 0;

  if (!ready) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[70vh] gap-4">
        <motion.div animate={{ rotate: 360 }} transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
          className="w-10 h-10 rounded-full border-t-violet-500" style={{ border: "3px solid rgba(139,92,246,0.2)", borderTopColor: "#7c3aed" }} />
        <p className="text-xs text-muted-foreground tracking-wider uppercase">Quests laden…</p>
      </div>
    );
  }

  return (
    <>
      <PullToRefresh onRefresh={() => queryClient.invalidateQueries({ queryKey: questsKey })}>
        <div className="max-w-lg mx-auto px-4 pt-5 pb-36 space-y-5">

          {/* Header */}
          <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
            <p className="text-xs text-muted-foreground font-medium">{moment().format("dddd, D. MMMM")}</p>
            <h1 className="text-2xl font-black text-foreground mt-0.5">Deine Quests</h1>
          </motion.div>

          {/* Tier + Streak compact */}
          <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.04 }}
            className="bg-card border border-white/10 rounded-2xl p-4 flex items-center gap-4">
            <div className="flex-1">
              <div className="flex items-center gap-1.5 mb-2">
                <span className="text-base">{currentTier?.emoji}</span>
                <span className={`text-xs font-black ${tierStyle.text}`}>{currentTier?.label}</span>
              </div>
              <div className="h-1.5 rounded-full bg-white/8 overflow-hidden">
                <motion.div
                  initial={{ width: 0 }} animate={{ width: `${nextXp ? Math.min((totalXp / nextXp) * 100, 100) : 100}%` }}
                  transition={{ duration: 0.9, delay: 0.2 }}
                  className={`h-full rounded-full ${tierStyle.bar}`}
                />
              </div>
              <p className="text-[10px] text-muted-foreground mt-1">{totalXp}{nextXp ? ` / ${nextXp} XP` : " XP"}</p>
            </div>
            <div className="flex flex-col items-center px-4 border-l border-white/8">
              <span className="text-xl leading-none mb-0.5">🔥</span>
              <span className="text-lg font-black text-foreground">{profile?.current_streak || 0}</span>
              <span className="text-[10px] text-muted-foreground">Streak</span>
            </div>
          </motion.div>

          {/* Category Tabs */}
          <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.06 }}>
            <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
              {tabCategories.map(cat => (
                <button key={cat.key}
                  onClick={() => { setActiveCategory(cat.key); Sounds.tabClick(); }}
                  className={`flex-shrink-0 flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-black border transition-all ${
                    activeCategory === cat.key
                      ? "bg-violet-600 text-white border-transparent shadow-lg shadow-violet-900/30"
                      : "bg-card border-white/10 text-muted-foreground hover:border-violet-700/40"
                  }`}>
                  <span className="text-base leading-none">{cat.emoji}</span> {cat.label}
                </button>
              ))}
              {hasRoutineToday && (
                <button onClick={() => { setActiveCategory("__routine__"); Sounds.tabClick(); }}
                  className={`flex-shrink-0 flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-black border transition-all ${
                    activeCategory === "__routine__"
                      ? "bg-gradient-to-r from-amber-500 to-orange-500 text-white border-transparent shadow-lg shadow-amber-900/30"
                      : "bg-gradient-to-r from-amber-950/40 to-orange-950/40 border-amber-700/50 text-amber-300"
                  }`}>
                  <Calendar className="w-3.5 h-3.5" />
                  Routine
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse" />
                </button>
              )}
            </div>
          </motion.div>

          {/* Quest Content */}
          {activeCategory === "__routine__" ? (
            <RoutineSection
              activePrepPlan={activePrepPlan}
              prepPlanQuests={prepPlanQuests}
              todayCalendarGoals={todayCalendarGoals}
              user={user}
              today={today}
              onStart={(fakeQuest) => { setActiveQuest(fakeQuest); setTimerOpen(true); Sounds.questStart(); }}
            />
          ) : (loadingQuests || generatingSet) ? (
            <QuestSkeleton generating={generatingSet} />
          ) : (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.08 }}
              className="space-y-4">

              {/* HERO: Adaptive Quest (KI-personalisiert, oben prominent) */}
              {adaptiveQuest && (
                <HeroQuestCard
                  quest={adaptiveQuest}
                  tierStyle={TIER_STYLES[adaptiveQuest.difficulty] || tierStyle}
                  currentTier={currentTier}
                  isActive={activeQuest?.id === adaptiveQuest.id}
                  onStart={handleStart}
                  onComplete={handleDirectComplete}
                  onReroll={handleReroll}
                  rerolling={rerolling}
                  rerollsLeft={MAX_REROLLS - rerollsToday}
                  isAdaptive
                />
              )}

              {/* Secondary: Reguläre Quest */}
              {regularQuest && (
                <SmallQuestCard
                  quest={regularQuest}
                  tierStyle={TIER_STYLES[regularQuest.difficulty] || tierStyle}
                  isActive={activeQuest?.id === regularQuest.id}
                  onStart={handleStart}
                  onComplete={handleDirectComplete}
                />
              )}

              {/* All Done */}
              {allDone && (
                <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
                  className="bg-emerald-950/30 border border-emerald-700/30 rounded-2xl p-6 text-center space-y-3">
                  <motion.div animate={{ scale: [1, 1.1, 1] }} transition={{ duration: 1.5, repeat: Infinity }}>
                    <span className="text-4xl">🏆</span>
                  </motion.div>
                  <p className="font-black text-foreground">Alle Quests erledigt!</p>
                  <p className="text-xs text-muted-foreground">Möchtest du weitere Quests?</p>
                  <button onClick={handleGenerate} disabled={generatingSet}
                    className="flex items-center gap-2 mx-auto bg-violet-600 hover:bg-violet-500 disabled:opacity-50 text-white font-black text-sm px-5 py-2.5 rounded-xl transition-all shadow-lg shadow-violet-900/40">
                    {generatingSet ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                    Neue Quests
                  </button>
                </motion.div>
              )}
            </motion.div>
          )}

          {/* Tier Overview */}
          <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}
            className="bg-card border border-white/10 rounded-2xl p-4">
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3">Quest-Stufen</p>
            <div className="grid grid-cols-4 gap-2">
              {DIFFICULTY_TIERS.map(tier => {
                const style = TIER_STYLES[tier.key];
                const isUnlocked = totalXp >= tier.xpThreshold;
                const isCurrent = tier.key === currentDifficulty;
                return (
                  <div key={tier.key} className={`text-center p-2.5 rounded-xl border transition-all ${
                    isCurrent ? `bg-gradient-to-b ${style.bg} ${style.border}` : "border-white/5 opacity-40"
                  }`}>
                    <span className="text-lg block mb-1">{isUnlocked ? tier.emoji : "🔒"}</span>
                    <p className={`text-[10px] font-bold leading-tight ${isCurrent ? style.text : "text-muted-foreground"}`}>{tier.label}</p>
                    {!isUnlocked && <p className="text-[9px] text-muted-foreground mt-0.5">{tier.xpThreshold} XP</p>}
                  </div>
                );
              })}
            </div>
          </motion.div>
        </div>
      </PullToRefresh>

      {/* Floating Active Banner */}
      <AnimatePresence>
        {activeQuest && !timerOpen && !completionData && (
          <motion.div
            initial={{ y: 80, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 80, opacity: 0 }}
            className="fixed bottom-[calc(100px+env(safe-area-inset-bottom,0px))] left-0 right-0 z-40 flex justify-center px-4 pointer-events-none"
          >
            <button onClick={() => setTimerOpen(true)}
              className="pointer-events-auto flex items-center gap-3 bg-violet-600 hover:bg-violet-500 text-white px-5 py-3 rounded-2xl shadow-xl shadow-violet-900/50 transition-all active:scale-95">
              <span className="w-2 h-2 rounded-full bg-white animate-pulse" />
              <div className="text-left">
                <p className="text-xs font-black leading-none">{activeQuest.title}</p>
                <p className="text-[10px] text-violet-200 mt-0.5">Quest läuft – tippen</p>
              </div>
              <Zap className="w-4 h-4 ml-1" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {activeQuest && timerOpen && !completionData && (
          <QuestTimerModal quest={activeQuest} onComplete={handleTimerComplete} onClose={handleTimerClose} />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {completionData && (
          <QuestCompletionScreen
            quest={completionData.quest}
            coinsEarned={completionData.coinsEarned}
            xpEarned={completionData.xpEarned}
            streak={completionData.streak}
            newLevel={completionData.newLevel}
            oldLevel={completionData.oldLevel}
            newAchievements={completionData.newAchievements}
            rareBonus={completionData.rareBonus}
            onContinue={() => { setCompletionData(null); setActiveQuest(null); }}
          />
        )}
      </AnimatePresence>
    </>
  );
}

// ─── HERO QUEST CARD ────────────────────────────────────────────────────────

function HeroQuestCard({ quest, tierStyle, currentTier, isActive, onStart, onComplete, onReroll, rerolling, rerollsLeft, isAdaptive = false }) {
  const isCompleted = quest.status === "completed";
  const hasTimer = quest.has_timer !== false; // default true for old quests
  const questTypeLabel = quest.quest_type === "opportunity" ? "Bei der nächsten Gelegenheit" : "Im Laufe des Tages";

  return (
    <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}
      className={`relative rounded-3xl border overflow-hidden bg-gradient-to-br ${tierStyle.bg} ${tierStyle.border} ${isCompleted ? "opacity-60" : ""}`}>
      <div className="absolute -top-10 -right-10 w-44 h-44 rounded-full opacity-15 blur-3xl bg-violet-500 pointer-events-none" />

      <div className="relative p-6 space-y-5">
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-2 flex-wrap">
            <span className={`text-[10px] font-black px-2.5 py-1 rounded-lg ${tierStyle.badge}`}>
              {currentTier?.emoji} {currentTier?.label}
            </span>
            {!hasTimer && (
              <span className="text-[10px] font-bold px-2.5 py-1 rounded-lg bg-emerald-900/50 text-emerald-300 border border-emerald-700/30">
                🌿 {questTypeLabel}
              </span>
            )}
            {isActive && hasTimer && (
              <span className="flex items-center gap-1 text-[10px] font-black text-white bg-violet-500/50 border border-violet-400/50 px-2.5 py-1 rounded-lg">
                <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />LÄUFT
              </span>
            )}
            {isCompleted && <span className="text-[10px] font-bold text-emerald-400 bg-emerald-950/60 px-2.5 py-1 rounded-lg">✓ Erledigt</span>}
          </div>
          {!isCompleted && hasTimer && rerollsLeft > 0 && (
            <button onClick={onReroll} disabled={rerolling}
              className="flex items-center gap-1 text-[10px] font-bold text-muted-foreground bg-white/8 border border-white/10 px-2 py-1 rounded-lg disabled:opacity-40 hover:border-white/20 transition-all shrink-0">
              {rerolling ? <Loader2 className="w-2.5 h-2.5 animate-spin" /> : <RefreshCw className="w-2.5 h-2.5" />}
              {rerollsLeft}×
            </button>
          )}
        </div>

        <div>
          <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-widest mb-1.5">
            {isAdaptive ? (
              <span className="flex items-center gap-1"><Sparkles className="w-3 h-3 text-violet-400" /> KI-Quest heute</span>
            ) : "Hauptquest"}
          </p>
          <h2 className={`text-2xl font-black text-foreground leading-tight ${isCompleted ? "line-through opacity-50" : ""}`}>
            {quest.title}
          </h2>
          {quest.description && (
            <p className="text-sm text-muted-foreground mt-2 leading-relaxed">{quest.description}</p>
          )}
        </div>

        <div className="flex items-center gap-3 text-xs flex-wrap">
          {hasTimer && (
            <span className="flex items-center gap-1 bg-white/8 px-3 py-1.5 rounded-xl text-muted-foreground">
              ⏱ <span className="font-bold text-foreground">{quest.duration_minutes} Min</span>
            </span>
          )}
          <span className="flex items-center gap-1 bg-amber-900/30 border border-amber-700/30 px-3 py-1.5 rounded-xl text-amber-300 font-bold">
            🪙 {quest.coin_reward}
          </span>
          <span className="flex items-center gap-1 bg-violet-900/30 border border-violet-700/30 px-3 py-1.5 rounded-xl text-violet-300 font-bold">
            <Zap className="w-3 h-3" />{quest.xp_reward} XP
          </span>
        </div>

        {!isCompleted && hasTimer && (
          <button onClick={() => onStart(quest)}
            className={`w-full py-4 rounded-2xl font-black text-base text-white flex items-center justify-center gap-2.5 shadow-xl active:scale-95 transition-all ${tierStyle.btn}`}>
            <Swords className="w-5 h-5" />
            {isActive ? "⚡ Fortfahren" : "Starten"}
            <ChevronRight className="w-4 h-4" />
          </button>
        )}
        {!isCompleted && !hasTimer && (
          <button onClick={() => onComplete(quest)}
            className="w-full py-4 rounded-2xl font-black text-base text-white flex items-center justify-center gap-2.5 shadow-xl active:scale-95 transition-all bg-emerald-600 hover:bg-emerald-500 shadow-emerald-900/40">
            ✓ Als erledigt markieren
          </button>
        )}
      </div>
    </motion.div>
  );
}

// ─── SMALL QUEST CARD ───────────────────────────────────────────────────────

function SmallQuestCard({ quest, tierStyle, isActive, onStart, onComplete, isAdaptive = false }) {
  const isCompleted = quest.status === "completed";
  const hasTimer = quest.has_timer !== false;
  const questTypeLabel = quest.quest_type === "opportunity" ? "Bei der nächsten Gelegenheit" : "Im Laufe des Tages";

  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.06 }}
      className={`rounded-2xl border p-5 space-y-4 bg-gradient-to-br transition-all ${
        isAdaptive
          ? "from-violet-950/70 to-indigo-950/50 border-violet-700/50"
          : `${tierStyle.bg} ${tierStyle.border}`
      } ${isCompleted ? "opacity-60" : ""}`}>

      <div className="flex items-center gap-2 flex-wrap">
        {isAdaptive && (
          <span className="flex items-center gap-1 text-[10px] font-black text-violet-300 bg-violet-950/60 border border-violet-600/40 px-2.5 py-1 rounded-lg">
            <Sparkles className="w-2.5 h-2.5" /> KI-Quest
          </span>
        )}
        {!hasTimer && (
          <span className="text-[10px] font-bold px-2.5 py-1 rounded-lg bg-emerald-900/50 text-emerald-300 border border-emerald-700/30">
            🌿 {questTypeLabel}
          </span>
        )}
        {isCompleted && <span className="text-[10px] font-bold text-emerald-400 bg-emerald-950/60 px-2.5 py-1 rounded-lg">✓ Erledigt</span>}
        {isActive && hasTimer && <span className="text-[10px] font-black text-white bg-violet-500/40 border border-violet-400/50 px-2.5 py-1 rounded-lg animate-pulse">● LÄUFT</span>}
      </div>

      <div>
        <h3 className={`text-base font-black text-foreground leading-tight ${isCompleted ? "line-through opacity-50" : ""}`}>
          {quest.title}
        </h3>
        {quest.description && (
          <p className="text-xs text-muted-foreground mt-1.5 leading-relaxed line-clamp-2">{quest.description}</p>
        )}
      </div>

      <div className="flex items-center gap-3 text-xs">
        {hasTimer && <span className="text-muted-foreground">⏱ {quest.duration_minutes} Min</span>}
        <span className="text-amber-300 font-bold">🪙 {quest.coin_reward}</span>
        <span className="text-violet-300 font-bold">⚡ {quest.xp_reward} XP</span>
      </div>

      {!isCompleted && hasTimer && (
        <button onClick={() => onStart(quest)}
          className={`w-full py-3 rounded-xl font-black text-sm text-white active:scale-95 transition-all shadow-lg ${
            isAdaptive ? "bg-violet-600 hover:bg-violet-500 shadow-violet-900/40" : `${tierStyle.btn}`
          }`}>
          {isActive ? "⚡ Fortfahren" : "🚀 Starten"}
        </button>
      )}
      {!isCompleted && !hasTimer && (
        <button onClick={() => onComplete(quest)}
          className="w-full py-3 rounded-xl font-black text-sm text-white active:scale-95 transition-all shadow-lg bg-emerald-600 hover:bg-emerald-500 shadow-emerald-900/40">
          ✓ Als erledigt markieren
        </button>
      )}
    </motion.div>
  );
}

// ─── ROUTINE SECTION ────────────────────────────────────────────────────────

function RoutineSection({ activePrepPlan, prepPlanQuests, todayCalendarGoals, user, today, onStart }) {
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-4">
      {activePrepPlan && (
        <div className="flex items-center gap-3 bg-gradient-to-r from-amber-950/40 to-orange-950/40 border border-amber-700/40 rounded-2xl p-4">
          <Calendar className="w-5 h-5 text-amber-400 shrink-0" />
          <div>
            <p className="text-xs font-black text-amber-300">{activePrepPlan.goal_title}</p>
            <p className="text-[10px] text-amber-400/70 mt-0.5">
              Vorbereitungsplan · {activePrepPlan.completed_quest_count || 0}/{activePrepPlan.total_quest_count || 0} abgeschlossen
            </p>
          </div>
        </div>
      )}

      {prepPlanQuests.map((q, i) => (
        <motion.div key={`prep_${i}`} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}
          className="rounded-2xl border p-5 space-y-4 bg-gradient-to-br from-amber-950/40 to-orange-950/30 border-amber-700/40">
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-black px-2.5 py-1 rounded-lg bg-amber-900/60 text-amber-300">📅 Vorbereitung</span>
            <span className="text-[10px] text-muted-foreground">{q.category} · {q.duration_minutes} Min</span>
          </div>
          <div>
            <h2 className="text-base font-black text-foreground leading-tight">{q.title}</h2>
            {q.description && <p className="text-xs text-muted-foreground mt-1.5 leading-relaxed">{q.description}</p>}
          </div>
          <div className="flex items-center gap-3 text-xs">
            <span className="text-muted-foreground">⏱ {q.duration_minutes} Min</span>
            <span className="text-amber-300 font-bold">🪙 {Math.round(300 + i * 50)}</span>
          </div>
          <button
            onClick={() => onStart({ id: `prep_${activePrepPlan?.id}_${i}`, ...q, status: "pending", coin_reward: Math.round(300 + i * 50), xp_reward: 30, user_email: user?.email, date: today })}
            className="w-full py-3 rounded-xl font-black text-sm text-white bg-gradient-to-r from-amber-600 to-orange-600 hover:from-amber-500 hover:to-orange-500 active:scale-95 transition-all shadow-lg shadow-amber-900/40">
            🚀 Starten
          </button>
        </motion.div>
      ))}

      {todayCalendarGoals.map((goal, i) => (
        <motion.div key={`cal_${goal.id}`} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: (prepPlanQuests.length + i) * 0.05 }}
          className="rounded-2xl border p-5 space-y-3 bg-gradient-to-br from-sky-950/40 to-indigo-950/30 border-sky-700/40">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-[10px] font-black px-2.5 py-1 rounded-lg bg-sky-900/60 text-sky-300">🗓 Heute</span>
            {goal.time && <span className="text-[10px] text-muted-foreground">⏰ {goal.time} Uhr</span>}
            <span className={`text-[10px] font-bold px-2 py-0.5 rounded-lg ${goal.priority === "hoch" ? "bg-red-900/50 text-red-300" : goal.priority === "mittel" ? "bg-orange-900/50 text-orange-300" : "bg-slate-900/50 text-slate-400"}`}>
              {goal.priority}
            </span>
          </div>
          <div>
            <h2 className="text-base font-black text-foreground leading-tight">{goal.title}</h2>
            {goal.description && <p className="text-xs text-muted-foreground mt-1.5 leading-relaxed">{goal.description}</p>}
          </div>
        </motion.div>
      ))}

      {prepPlanQuests.length === 0 && todayCalendarGoals.length === 0 && (
        <div className="text-center py-14">
          <p className="text-3xl mb-2">📅</p>
          <p className="text-sm font-bold text-foreground">Keine Routine heute</p>
          <p className="text-xs text-muted-foreground mt-1">Füge Termine im Kalender hinzu</p>
        </div>
      )}
    </motion.div>
  );
}

// ─── SKELETON ───────────────────────────────────────────────────────────────

function QuestSkeleton({ generating }) {
  return (
    <div className="space-y-4">
      <div className="h-64 bg-card border border-white/10 rounded-3xl animate-pulse" />
      <div className="h-44 bg-card border border-white/10 rounded-2xl animate-pulse" />
      {generating && (
        <div className="text-center py-4">
          <Loader2 className="w-6 h-6 text-violet-400 mx-auto animate-spin" />
          <p className="text-xs text-muted-foreground mt-2">KI erstellt deine Quests…</p>
        </div>
      )}
    </div>
  );
}