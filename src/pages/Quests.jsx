/**
 * QUESTS PAGE
 * - 2 Quests pro Tag: 1 reguläre (Template) + 1 adaptive (KI)
 * - Schwierigkeit basiert auf XP
 * - Max. 3 Rerolls für adaptive Quest
 * - Abschluss-Animation via QuestCompletionScreen
 */
import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Loader2, Zap, Star, RefreshCw, Lock, Sparkles, Calendar } from "lucide-react";
import moment from "moment";
import "moment/locale/de";
import auth from "@/services/auth";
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
  effortless:  { bg: "bg-emerald-950/40", border: "border-emerald-700/40", text: "text-emerald-400", bar: "bg-emerald-500", badge: "bg-emerald-900/60 text-emerald-300" },
  everyday:    { bg: "bg-sky-950/40",     border: "border-sky-700/40",     text: "text-sky-400",     bar: "bg-sky-500",     badge: "bg-sky-900/60 text-sky-300" },
  hard:        { bg: "bg-orange-950/40",  border: "border-orange-700/40",  text: "text-orange-400",  bar: "bg-orange-500",  badge: "bg-orange-900/60 text-orange-300" },
  unbreakable: { bg: "bg-red-950/40",     border: "border-red-700/40",     text: "text-red-400",     bar: "bg-red-500",     badge: "bg-red-900/60 text-red-300" },
};

const XP_NEXT = { effortless: 200, everyday: 700, hard: 2000, unbreakable: null };
const MAX_REROLLS = 3;

// Alle möglichen Kategorien mit Mapping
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
  zeitmanagement: { label: "Zeitmanagement", emoji: "⏰" },
  lesen:          { label: "Lesen",          emoji: "📖" },
  meditation:     { label: "Meditation",     emoji: "🌸" },
  selbstbewusstsein: { label: "Selbstbewusstsein", emoji: "💎" },
  ordnung:        { label: "Ordnung",        emoji: "📋" },
  finanzen:       { label: "Finanzen",       emoji: "💰" },
  hobbys:         { label: "Hobbys",         emoji: "🌟" },
  persoenliche_ziele: { label: "Pers. Ziele", emoji: "🧭" },
};

export default function Quests() {
  const queryClient = useQueryClient();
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

  useEffect(() => { init(); }, []);

  const init = async () => {
    const u = await auth.me();
    setUser(u);
    const profiles = await UserProfileRepo.filter({ created_by: u.email });
    const prof = profiles[0] || null;
    setProfile(prof);
    if (prof?.reroll_date === today) {
      setRerollsToday(prof.rerolls_today || 0);
    }
    // Aktiven Vorbereitungsplan laden
    const plans = await EventPrepPlanRepo.filter({ user_email: u.email, status: "active" }, "-created_date", 5);
    const todayPlan = plans.find(p => {
      const start = p.prep_start_date;
      const end = p.prep_end_date;
      return today >= start && today <= end;
    });
    setActivePrepPlan(todayPlan || null);
    if (todayPlan) {
      const todayQuests = (todayPlan.quest_plan || []).filter(q => q.date === today);
      setPrepPlanQuests(todayQuests);
    }
    // Heutige Kalender-Einträge laden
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
    enabled: !!user && !!activeCategory,
  });

  // Auto-generieren: nur wenn noch KEINE Quests für heute existieren (erste Generierung)
  useEffect(() => {
    if (!ready || !user || !profile || !activeCategory || loadingQuests || generatingSet) return;
    // Noch nie Quests für heute → automatisch starten
    if (quests.length === 0) {
      handleGenerate();
    }
  }, [ready, user, profile, activeCategory, loadingQuests]);

  const allDone = quests.length > 0 && quests.every(q => q.status === "completed");

  const handleGenerate = async () => {
    if (!user || !profile || generatingSet) return;
    setGeneratingSet(true);
    // Löscht bestehende offene Quests (verhindert Duplikate bei erstem Aufruf)
    const existing = await QuestRepo.filter({ user_email: user.email, date: today, category: activeCategory });
    await Promise.all(
      existing.filter(q => q.status !== "completed").map(q => QuestRepo.delete(q.id))
    );
    const generated = await generateDailyQuestSet({ user, profile, category: activeCategory });
    await Promise.all(generated.map(q => QuestRepo.create(q)));
    queryClient.invalidateQueries({ queryKey: questsKey });
    setGeneratingSet(false);
  };

  // Reroll: ersetzt die aktive (nicht abgeschlossene) Quest
  const handleReroll = async () => {
    if (rerolling || rerollsToday >= MAX_REROLLS) return;
    // Ersetze die reguläre Quest (oder die erste offene)
    const questToReplace = quests.find(q => q.status !== "completed");
    if (!questToReplace) return;
    setRerolling(true);

    const difficulty = getDifficultyForXp(profile?.total_xp || 0);
    const newQuest = await generateAdaptiveQuest({ user, profile, category: activeCategory, difficulty, today });
    await QuestRepo.update(questToReplace.id, {
      title: newQuest.title,
      description: newQuest.description,
      duration_minutes: newQuest.duration_minutes,
      coin_reward: newQuest.coin_reward,
      xp_reward: newQuest.xp_reward,
      status: "pending",
    });

    const newRerolls = rerollsToday + 1;
    setRerollsToday(newRerolls);
    await UserProfileRepo.update(profile.id, { rerolls_today: newRerolls, reroll_date: today });

    queryClient.invalidateQueries({ queryKey: questsKey });
    setRerolling(false);
  };

  const regularQuest = quests.find(q => !q.is_adaptive) || null;
  const adaptiveQuest = quests.find(q => q.is_adaptive) || null;

  const handleStart = (quest) => {
    if (quest.status === "completed") return;
    if (activeQuest?.id === quest.id) { setTimerOpen(true); return; }
    setActiveQuest(quest);
    setTimerOpen(true);
    QuestRepo.update(quest.id, { status: "in_progress" });
    queryClient.setQueryData(questsKey, old =>
      (old || []).map(q => q.id === quest.id ? { ...q, status: "in_progress" } : q)
    );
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
        quest: activeQuest,
        coinsEarned,
        xpEarned,
        streak: updatedProfile.current_streak || 0,
        newLevel: newLevel > (oldLevel || 0) ? newLevel : null,
        oldLevel,
        newAchievements: newAchievements || [],
        rareBonus,
      });
    },
  });

  const handleTimerComplete = () => {
    if (!activeQuest) return;
    completeMutation.mutate({ quest: activeQuest });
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

  // Nur die ersten 3 Nutzer-Kategorien anzeigen
  const userGoals = profile?.goals || ["fitness", "lernen", "achtsamkeit"];
  const tabCategories = userGoals.slice(0, 3).map(key => ({
    key,
    label: ALL_CAT_MAP[key]?.label || key,
    emoji: ALL_CAT_MAP[key]?.emoji || "⭐",
  }));
  // Routine-Tab immer anzeigen wenn Kalendereinträge ODER aktiver Plan heute
  const hasRoutineToday = prepPlanQuests.length > 0 || todayCalendarGoals.length > 0;

  const activeCat = ALL_CAT_MAP[activeCategory];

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
        <div className="max-w-lg mx-auto px-4 pt-6 pb-36 space-y-5">

          {/* Header */}
          <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
            <p className="text-xs text-muted-foreground font-medium">{moment().format("dddd, D. MMMM")}</p>
            <h1 className="text-2xl font-black text-foreground mt-0.5">Deine Quests</h1>
          </motion.div>

          {/* Tier + Streak kompakt */}
          <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.04 }}
            className="bg-card border border-white/10 rounded-2xl p-4 flex items-center gap-4">
            <div className="flex-1">
              <div className="flex items-center gap-1.5 mb-2">
                <span className="text-sm">{currentTier?.emoji}</span>
                <span className={`text-xs font-bold ${tierStyle.text}`}>{currentTier?.label}</span>
              </div>
              <div className="h-1.5 rounded-full bg-white/8 overflow-hidden">
                <div className={`h-full rounded-full transition-all duration-700 ${tierStyle.bar}`}
                  style={{ width: `${nextXp ? Math.min((totalXp / nextXp) * 100, 100) : 100}%` }} />
              </div>
              <p className="text-[10px] text-muted-foreground mt-1.5">{totalXp}{nextXp ? ` / ${nextXp} XP` : " XP"}</p>
            </div>
            <div className="flex flex-col items-center px-4 border-l border-white/8">
              <span className="text-xl leading-none mb-0.5">🔥</span>
              <span className="text-lg font-black text-foreground leading-tight">{profile?.current_streak || 0}</span>
              <span className="text-[10px] text-muted-foreground">Streak</span>
            </div>
          </motion.div>

          {/* Kategorie-Tabs: 3 Nutzer-Kategorien + optionale Routine */}
          <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.06 }}>
            <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
              {tabCategories.map(cat => (
                <button key={cat.key} onClick={() => setActiveCategory(cat.key)}
                  className={`flex-shrink-0 flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold border transition-all ${
                    activeCategory === cat.key
                      ? "bg-violet-600 text-white border-transparent shadow-lg shadow-violet-900/30"
                      : "bg-card border-white/10 text-muted-foreground hover:border-violet-700/40"
                  }`}>
                  <span>{cat.emoji}</span> {cat.label}
                </button>
              ))}
              {/* Routine-Tab: nur wenn heute ein aktiver Kalender-Plan läuft */}
              {hasRoutineToday && (
                <button onClick={() => setActiveCategory("__routine__")}
                  className={`flex-shrink-0 flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold border transition-all ${
                    activeCategory === "__routine__"
                      ? "bg-gradient-to-r from-amber-500 to-orange-500 text-white border-transparent shadow-lg shadow-amber-900/30"
                      : "bg-gradient-to-r from-amber-950/40 to-orange-950/40 border-amber-700/50 text-amber-300 hover:border-amber-500/60"
                  }`}>
                  <Calendar className="w-3 h-3" />
                  Routine
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse ml-0.5" />
                </button>
              )}
            </div>
          </motion.div>

          {/* Quests */}
          {activeCategory === "__routine__" ? (
            /* ── Routine-Quests (aus Kalender-Plan) ── */
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-4">
              <div className="flex items-center gap-2 bg-gradient-to-r from-amber-950/40 to-orange-950/40 border border-amber-700/40 rounded-2xl p-4">
                <Calendar className="w-5 h-5 text-amber-400 shrink-0" />
                <div>
                  <p className="text-xs font-black text-amber-300">{activePrepPlan?.goal_title}</p>
                  <p className="text-[10px] text-amber-400/70 mt-0.5">
                    Vorbereitungsplan · {activePrepPlan?.completed_quest_count || 0}/{activePrepPlan?.total_quest_count || 0} Quests abgeschlossen
                  </p>
                </div>
              </div>
              {prepPlanQuests.map((q, i) => (
                <motion.div key={`prep_${i}`} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}
                  className="rounded-2xl border p-5 space-y-4 bg-gradient-to-br from-amber-950/40 to-orange-950/30 border-amber-700/40">
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-black px-2.5 py-1 rounded-lg bg-amber-900/60 text-amber-300">
                      📅 Vorbereitung
                    </span>
                    <span className="text-[10px] text-muted-foreground">{q.category} · {q.duration_minutes} Min</span>
                  </div>
                  <div>
                    <h2 className="text-base font-black text-foreground leading-tight">{q.title}</h2>
                    {q.description && <p className="text-xs text-muted-foreground mt-1.5 leading-relaxed">{q.description}</p>}
                  </div>
                  <div className="flex items-center gap-3 text-xs text-muted-foreground">
                    <span>⏱ {q.duration_minutes} Min</span>
                    <span className="text-amber-300 font-semibold">🪙 {Math.round(300 + i * 50)}</span>
                  </div>
                  <button
                    onClick={() => {
                      const fakeQuest = {
                        id: `prep_${activePrepPlan?.id}_${i}`,
                        ...q, status: "pending", coin_reward: Math.round(300 + i * 50), xp_reward: 30,
                        user_email: user?.email, date: today,
                      };
                      setActiveQuest(fakeQuest);
                      setTimerOpen(true);
                    }}
                    className="w-full py-3 rounded-xl font-black text-sm text-white bg-gradient-to-r from-amber-600 to-orange-600 hover:from-amber-500 hover:to-orange-500 active:scale-95 transition-all shadow-lg shadow-amber-900/40"
                  >
                    🚀 Starten
                  </button>
                </motion.div>
              ))}

              {/* Heutige Kalender-Termine */}
              {todayCalendarGoals.map((goal, i) => (
                <motion.div key={`cal_${goal.id}`} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: (prepPlanQuests.length + i) * 0.05 }}
                  className="rounded-2xl border p-5 space-y-3 bg-gradient-to-br from-sky-950/40 to-indigo-950/30 border-sky-700/40">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-[10px] font-black px-2.5 py-1 rounded-lg bg-sky-900/60 text-sky-300">
                      🗓 Heute
                    </span>
                    {goal.time && <span className="text-[10px] text-muted-foreground">⏰ {goal.time} Uhr</span>}
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-lg ${
                      goal.priority === "hoch" ? "bg-red-900/50 text-red-300" :
                      goal.priority === "mittel" ? "bg-orange-900/50 text-orange-300" :
                      "bg-slate-900/50 text-slate-400"
                    }`}>{goal.priority}</span>
                  </div>
                  <div>
                    <h2 className="text-base font-black text-foreground leading-tight">{goal.title}</h2>
                    {goal.description && <p className="text-xs text-muted-foreground mt-1.5 leading-relaxed">{goal.description}</p>}
                  </div>
                </motion.div>
              ))}

              {/* Leer-Zustand */}
              {prepPlanQuests.length === 0 && todayCalendarGoals.length === 0 && (
                <div className="text-center py-14">
                  <p className="text-3xl mb-2">📅</p>
                  <p className="text-sm font-bold text-foreground">Keine Routine heute</p>
                  <p className="text-xs text-muted-foreground mt-1">Füge Termine im Kalender hinzu</p>
                </div>
              )}
            </motion.div>
          ) : (loadingQuests || generatingSet) ? (
            <div className="space-y-3">
              {[0, 1].map(i => (
                <div key={i} className="h-44 bg-card border border-white/10 rounded-2xl animate-pulse" />
              ))}
              {generatingSet && (
                <div className="text-center py-4">
                  <Loader2 className="w-6 h-6 text-violet-400 mx-auto animate-spin" />
                  <p className="text-xs text-muted-foreground mt-2">Quests werden erstellt…</p>
                </div>
              )}
            </div>
          ) : (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.1 }}
              className="space-y-4">

              {/* Reguläre Quest */}
              {regularQuest && (
                <div className="relative">
                  <QuestCard quest={regularQuest} tierStyle={tierStyle} currentTier={currentTier} activeQuest={activeQuest} onStart={handleStart} />
                  {regularQuest.status !== "completed" && (
                    <div className="absolute top-3 right-3">
                      <button
                        onClick={handleReroll}
                        disabled={rerolling || rerollsToday >= MAX_REROLLS}
                        title={`${MAX_REROLLS - rerollsToday} Rerolls übrig`}
                        className="flex items-center gap-1 text-[10px] font-bold text-violet-400 bg-violet-950/60 border border-violet-700/40 px-2 py-1 rounded-lg disabled:opacity-40 hover:border-violet-500 transition-all"
                      >
                        {rerolling ? <Loader2 className="w-2.5 h-2.5 animate-spin" /> : <RefreshCw className="w-2.5 h-2.5" />}
                        {MAX_REROLLS - rerollsToday}×
                      </button>
                    </div>
                  )}
                </div>
              )}

              {/* Adaptive Quest */}
              {adaptiveQuest && (
                <QuestCard
                  quest={adaptiveQuest}
                  tierStyle={tierStyle}
                  currentTier={currentTier}
                  activeQuest={activeQuest}
                  onStart={handleStart}
                  isAdaptive
                />
              )}

              {/* Alle erledigt → neue Quests generieren */}
              {allDone && (
                <motion.div
                  initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
                  className="bg-emerald-950/30 border border-emerald-700/30 rounded-2xl p-5 text-center space-y-3"
                >
                  <p className="text-2xl">🎉</p>
                  <p className="font-bold text-foreground text-sm">Alle Quests erledigt!</p>
                  <p className="text-xs text-muted-foreground">Du hast heute alles abgeschlossen. Möchtest du weitere Quests?</p>
                  <button
                    onClick={handleGenerate}
                    disabled={generatingSet}
                    className="flex items-center gap-2 mx-auto bg-violet-600 hover:bg-violet-500 disabled:opacity-50 text-white font-black text-sm px-5 py-2.5 rounded-xl transition-all shadow-lg shadow-violet-900/40"
                  >
                    {generatingSet ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                    Neue Quests generieren
                  </button>
                </motion.div>
              )}
            </motion.div>
          )}

          {/* Fortschritts-Stufen kompakt */}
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
                    isCurrent ? `${style.bg} ${style.border}` : "border-white/5 opacity-40"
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

      {/* Floating Banner */}
      <AnimatePresence>
        {activeQuest && !timerOpen && !completionData && (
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
        {activeQuest && timerOpen && !completionData && (
          <QuestTimerModal quest={activeQuest} onComplete={handleTimerComplete} onClose={handleTimerClose} />
        )}
      </AnimatePresence>

      {/* Completion Screen */}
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
            onContinue={() => {
              setCompletionData(null);
              setActiveQuest(null);
            }}
          />
        )}
      </AnimatePresence>
    </>
  );
}

// ─── Quest Card ─────────────────────────────────────────────────────────────

function QuestCard({ quest, tierStyle, currentTier, activeQuest, onStart, isAdaptive = false }) {
  const isActive = activeQuest?.id === quest.id;
  const isCompleted = quest.status === "completed";

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className={`rounded-2xl border p-5 space-y-4 transition-all ${
        isAdaptive
          ? "bg-gradient-to-br from-violet-950/60 to-indigo-950/40 border-violet-700/50"
          : `${tierStyle.bg} ${tierStyle.border}`
      } ${isCompleted ? "opacity-60" : ""}`}
    >
      {/* Badges */}
      <div className="flex items-center gap-2 flex-wrap">
        <span className={`text-[10px] font-black px-2.5 py-1 rounded-lg ${tierStyle.badge}`}>
          {currentTier?.emoji} {currentTier?.label}
        </span>
        {isAdaptive && (
          <span className="flex items-center gap-1 text-[10px] font-black text-violet-300 bg-violet-950/60 border border-violet-600/40 px-2.5 py-1 rounded-lg">
            <Sparkles className="w-2.5 h-2.5" /> Adaptiv
          </span>
        )}
        {isCompleted && <span className="text-[10px] font-bold text-emerald-400 bg-emerald-950/60 px-2 py-1 rounded-lg">✓ Erledigt</span>}
        {isActive && <span className="text-[10px] font-black text-white bg-violet-500/40 border border-violet-400/50 px-2 py-1 rounded-lg animate-pulse">● LÄUFT</span>}
      </div>

      {/* Title & Description */}
      <div>
        <h2 className={`text-base font-black text-foreground leading-tight ${isCompleted ? "line-through opacity-50" : ""}`}>
          {quest.title}
        </h2>
        {quest.description && (
          <p className="text-xs text-muted-foreground mt-1.5 leading-relaxed">{quest.description}</p>
        )}
      </div>

      {/* Meta */}
      <div className="flex items-center gap-3 text-xs text-muted-foreground">
        <span>⏱ {quest.duration_minutes} Min</span>
        <span className="text-amber-300 font-semibold">🪙 {quest.coin_reward}</span>
        <span className="text-violet-300 font-semibold">⚡ {quest.xp_reward} XP</span>
      </div>

      {/* CTA */}
      {!isCompleted && (
        <button
          onClick={() => onStart(quest)}
          className={`w-full py-3 rounded-xl font-black text-sm text-white active:scale-95 transition-all shadow-lg ${
            isAdaptive
              ? "bg-violet-600 hover:bg-violet-500 shadow-violet-900/40"
              : "bg-white/15 hover:bg-white/25 shadow-black/20"
          }`}
        >
          {isActive ? "⚡ Fortfahren" : "🚀 Starten"}
        </button>
      )}
    </motion.div>
  );
}