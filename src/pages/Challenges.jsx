import React, { useState, useEffect } from "react";
import { DailyChallengeRepo, UserProfileRepo, TransactionRepo } from "@/services/db";
import auth from "@/services/auth";
import { motion, AnimatePresence } from "framer-motion";
import { Calendar, ChevronDown, ChevronUp } from "lucide-react";
import ChallengeCard from "@/components/challenges/ChallengeCard";
import TimerModal from "@/components/challenges/TimerModal";
import moment from "moment";
import "moment/locale/de";
moment.locale("de");

const ALL_CATEGORIES = [
  { id: "fitness", label: "Fitness", emoji: "💪" },
  { id: "gesundheit", label: "Gesundheit", emoji: "❤️" },
  { id: "ernaehrung", label: "Ernährung", emoji: "🥗" },
  { id: "schlaf", label: "Schlaf", emoji: "🌙" },
  { id: "lernen", label: "Lernen", emoji: "📚" },
  { id: "schule", label: "Schule", emoji: "🎓" },
  { id: "produktivitaet", label: "Produktivität", emoji: "⚡" },
  { id: "fokus", label: "Fokus", emoji: "🎯" },
  { id: "zeitmanagement", label: "Zeit", emoji: "⏰" },
  { id: "lesen", label: "Lesen", emoji: "📖" },
  { id: "kreativitaet", label: "Kreativität", emoji: "🎨" },
  { id: "achtsamkeit", label: "Achtsamkeit", emoji: "🧘" },
  { id: "meditation", label: "Meditation", emoji: "🌸" },
  { id: "soziales", label: "Soziales", emoji: "🤝" },
  { id: "selbstbewusstsein", label: "Selbstbewusstsein", emoji: "💎" },
  { id: "disziplin", label: "Disziplin", emoji: "🔥" },
  { id: "ordnung", label: "Ordnung", emoji: "📋" },
  { id: "finanzen", label: "Finanzen", emoji: "💰" },
  { id: "hobbys", label: "Hobbys", emoji: "🌟" },
  { id: "persoenliche_ziele", label: "Ziele", emoji: "🧭" },
];

export default function Challenges() {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [challenges, setChallenges] = useState([]);
  const [activeTab, setActiveTab] = useState("alle");
  const [loading, setLoading] = useState(true);
  const [activeChallenge, setActiveChallenge] = useState(null);
  const [showPast, setShowPast] = useState(false);

  const today = moment().format("YYYY-MM-DD");

  useEffect(() => { loadData(); }, []);

  const loadData = async () => {
    const u = await auth.me();
    setUser(u);
    const profiles = await UserProfileRepo.filter({ created_by: u.email });
    if (profiles.length > 0) setProfile(profiles[0]);
    const chs = await DailyChallengeRepo.filter({ user_email: u.email }, "-date", 50);
    setChallenges(chs);
    setLoading(false);
  };

  const handleTimerComplete = async () => {
    if (!activeChallenge || !profile) return;
    const ch = activeChallenge;
    const coins = ch.coin_reward;
    const xp = ch.xp_reward;

    await DailyChallengeRepo.update(ch.id, { status: "completed", completed_at: new Date().toISOString() });
    const newStreak = profile.last_completed_date === today
      ? profile.current_streak
      : (profile.current_streak || 0) + 1;

    await UserProfileRepo.update(profile.id, {
      coin_balance: (profile.coin_balance || 0) + coins,
      total_xp: (profile.total_xp || 0) + xp,
      current_streak: newStreak,
      best_streak: Math.max(newStreak, profile.best_streak || 0),
      last_completed_date: today,
    });
    await TransactionRepo.create({ user_email: user.email, type: "earn", amount: coins, reason: `Challenge: ${ch.title}` });

    setChallenges(prev => prev.map(c => c.id === ch.id ? { ...c, status: "completed" } : c));
    setProfile(p => ({ ...p, coin_balance: (p.coin_balance || 0) + coins, current_streak: newStreak }));
    setActiveChallenge(null);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[70vh]">
        <div className="w-8 h-8 border-2 border-violet-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  const todayChallenges = challenges.filter(c => c.date === today);
  const userGoals = profile?.goals || [];

  // Categories that appear in today's challenges or are in user goals
  const presentCategories = [...new Set(todayChallenges.map(c => c.category))];
  const tabCategories = ALL_CATEGORIES.filter(cat =>
    presentCategories.includes(cat.id) || userGoals.includes(cat.id)
  );
  const tabs = [{ id: "alle", label: "Alle", emoji: "✨" }, ...tabCategories];

  // For "alle": show all challenges grouped by category
  // For a specific category: show only that category's challenges grouped by difficulty
  const filteredForTab = activeTab === "alle"
    ? todayChallenges
    : todayChallenges.filter(c => c.category === activeTab);

  // Categories with challenges for the "alle" view
  const categoriesWithChallenges = tabCategories.filter(cat =>
    todayChallenges.some(c => c.category === cat.id)
  );

  const DIFFS = [
    { key: "leicht", label: "Leicht", emoji: "🌱", color: "text-emerald-500" },
    { key: "mittel", label: "Mittel", emoji: "⚡️", color: "text-amber-500" },
    { key: "schwer", label: "Schwer", emoji: "🔥", color: "text-red-400" },
  ];

  const pastDays = [...new Set(challenges.filter(c => c.date !== today).map(c => c.date))].sort().reverse().slice(0, 5);

  return (
    <>
      <div className="max-w-lg mx-auto px-4 pt-5 pb-6 space-y-5">
        {/* Header */}
        <div>
          <p className="text-xs font-semibold text-violet-400 uppercase tracking-widest">{moment().format("dddd, D. MMMM")}</p>
          <h1 className="text-2xl font-bold text-foreground mt-1">Challenges</h1>
        </div>

        {/* Category Tabs */}
        <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
          {tabs.map(tab => {
            const tabChs = tab.id === "alle" ? todayChallenges : todayChallenges.filter(c => c.category === tab.id);
            const done = tabChs.filter(c => c.status === "completed").length;
            const total = tabChs.length;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-semibold whitespace-nowrap transition-all shrink-0 ${
                  isActive
                    ? "bg-violet-500 text-white shadow-sm"
                    : "bg-card border border-white/10 text-muted-foreground hover:border-violet-500/40"
                }`}
              >
                <span>{tab.emoji}</span>
                <span>{tab.label}</span>
                {total > 0 && (
                  <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full ${
                    isActive ? "bg-white/20 text-white" : "bg-white/10 text-muted-foreground"
                  }`}>
                    {done}/{total}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <AnimatePresence mode="wait">
          {/* ALLE-Ansicht: jede Kategorie als eigene Sektion */}
          {activeTab === "alle" ? (
            <motion.div key="alle" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="space-y-6">
              {categoriesWithChallenges.length === 0 && (
                <div className="text-center py-16">
                  <p className="text-4xl mb-3">🔍</p>
                  <p className="text-sm text-muted-foreground">Heute noch keine Challenges verfügbar.</p>
                </div>
              )}
              {categoriesWithChallenges.map(cat => {
                const catChs = todayChallenges.filter(c => c.category === cat.id);
                const done = catChs.filter(c => c.status === "completed").length;
                return (
                  <div key={cat.id} className="space-y-3">
                    {/* Kategorie-Header */}
                    <div className="flex items-center gap-2">
                      <span className="text-lg">{cat.emoji}</span>
                      <h3 className="text-sm font-black text-foreground">{cat.label}</h3>
                      <div className="flex-1 h-px bg-white/10" />
                      <span className="text-xs text-muted-foreground">{done}/{catChs.length}</span>
                    </div>
                    {catChs.map((ch, i) => (
                      <ChallengeCard key={ch.id} challenge={ch} onStart={() => setActiveChallenge(ch)} index={i} />
                    ))}
                  </div>
                );
              })}
            </motion.div>
          ) : (
            /* Einzelne Kategorie-Ansicht: gruppiert nach Schwierigkeit */
            <motion.div key={activeTab} initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -10 }} className="space-y-5">
              {/* Kategorie-Header */}
              {(() => {
                const cat = tabs.find(t => t.id === activeTab);
                const catChs = filteredForTab;
                const done = catChs.filter(c => c.status === "completed").length;
                return (
                  <div className="bg-card border border-white/10 rounded-2xl p-4 flex items-center gap-3">
                    <span className="text-3xl">{cat?.emoji}</span>
                    <div className="flex-1">
                      <h2 className="font-bold text-foreground">{cat?.label}</h2>
                      <p className="text-xs text-muted-foreground mt-0.5">{done} von {catChs.length} abgeschlossen</p>
                    </div>
                    {catChs.length > 0 && (
                      <div className="text-right">
                        <div className="w-12 h-1.5 bg-white/10 rounded-full overflow-hidden">
                          <div className="h-full bg-violet-500 rounded-full transition-all" style={{ width: `${Math.round((done / catChs.length) * 100)}%` }} />
                        </div>
                        <p className="text-xs text-violet-400 font-bold mt-1">{Math.round((done / catChs.length) * 100)}%</p>
                      </div>
                    )}
                  </div>
                );
              })()}

              {/* Challenges nach Schwierigkeit */}
              {DIFFS.map(({ key, label, emoji, color }) => {
                const items = filteredForTab.filter(c => c.difficulty === key);
                if (!items.length) return null;
                return (
                  <div key={key} className="space-y-3">
                    <div className="flex items-center gap-2">
                      <span>{emoji}</span>
                      <h3 className={`text-sm font-bold ${color}`}>{label}</h3>
                      <div className="flex-1 h-px bg-white/10" />
                      <span className="text-xs text-muted-foreground">{items.filter(c => c.status === "completed").length}/{items.length}</span>
                    </div>
                    {items.map((ch, i) => (
                      <ChallengeCard key={ch.id} challenge={ch} onStart={() => setActiveChallenge(ch)} index={i} />
                    ))}
                  </div>
                );
              })}

              {filteredForTab.length === 0 && (
                <div className="text-center py-16">
                  <p className="text-4xl mb-3">🔍</p>
                  <p className="text-sm text-muted-foreground">Keine Challenges in dieser Kategorie heute.</p>
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Past challenges accordion */}
        {pastDays.length > 0 && (
          <div>
            <button
              onClick={() => setShowPast(s => !s)}
              className="w-full flex items-center justify-between text-sm font-semibold text-muted-foreground hover:text-foreground py-2 transition-colors"
            >
              <span className="flex items-center gap-2"><Calendar className="w-4 h-4" />Vergangene Tage</span>
              {showPast ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </button>
            {showPast && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-4 mt-2">
                {pastDays.map(date => {
                  const dayChs = challenges.filter(c => c.date === date);
                  const doneCount = dayChs.filter(c => c.status === "completed").length;
                  return (
                    <div key={date}>
                      <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">
                        {moment(date).format("dddd, D. MMMM")} · {doneCount}/{dayChs.length}
                      </p>
                      <div className="space-y-2 opacity-60">
                        {dayChs.map((ch, i) => <ChallengeCard key={ch.id} challenge={ch} index={i} />)}
                      </div>
                    </div>
                  );
                })}
              </motion.div>
            )}
          </div>
        )}
      </div>

      {activeChallenge && (
        <TimerModal challenge={activeChallenge} onComplete={handleTimerComplete} onClose={() => setActiveChallenge(null)} />
      )}
    </>
  );
}