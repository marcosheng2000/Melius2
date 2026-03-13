import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { motion } from "framer-motion";
import { Calendar, ChevronDown, ChevronUp } from "lucide-react";
import ChallengeCard from "@/components/challenges/ChallengeCard";
import TimerModal from "@/components/challenges/TimerModal";
import moment from "moment";
import "moment/locale/de";
moment.locale("de");

const categories = [
  { id: "all", label: "Alle" },
  { id: "fitness", label: "Fitness" },
  { id: "lernen", label: "Lernen" },
  { id: "achtsamkeit", label: "Achtsamkeit" },
  { id: "produktivitaet", label: "Produktivität" },
  { id: "soziales", label: "Soziales" },
];

export default function Challenges() {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [challenges, setChallenges] = useState([]);
  const [filter, setFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [activeChallenge, setActiveChallenge] = useState(null);
  const [showPast, setShowPast] = useState(false);

  const today = moment().format("YYYY-MM-DD");

  useEffect(() => { loadData(); }, []);

  const loadData = async () => {
    const u = await base44.auth.me();
    setUser(u);
    const profiles = await base44.entities.UserProfile.filter({ created_by: u.email });
    if (profiles.length > 0) setProfile(profiles[0]);
    const chs = await base44.entities.DailyChallenge.filter({ user_email: u.email }, "-date", 50);
    setChallenges(chs);
    setLoading(false);
  };

  const handleTimerComplete = async () => {
    if (!activeChallenge || !profile) return;
    const ch = activeChallenge;
    const coins = ch.coin_reward;
    const xp = ch.xp_reward;

    await base44.entities.DailyChallenge.update(ch.id, { status: "completed", completed_at: new Date().toISOString() });
    const newStreak = profile.last_completed_date === today
      ? profile.current_streak
      : (profile.current_streak || 0) + 1;

    await base44.entities.UserProfile.update(profile.id, {
      coin_balance: (profile.coin_balance || 0) + coins,
      total_xp: (profile.total_xp || 0) + xp,
      current_streak: newStreak,
      best_streak: Math.max(newStreak, profile.best_streak || 0),
      last_completed_date: today,
    });

    await base44.entities.Transaction.create({ user_email: user.email, type: "earn", amount: coins, reason: `Challenge: ${ch.title}` });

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
  const filtered = filter === "all" ? todayChallenges : todayChallenges.filter(c => c.category === filter);
  const pastDays = [...new Set(challenges.filter(c => c.date !== today).map(c => c.date))].sort().reverse().slice(0, 5);

  return (
    <>
      <div className="max-w-lg mx-auto px-4 pt-5 pb-6 space-y-5">
        {/* Header */}
        <div>
          <p className="text-xs font-semibold text-violet-400 uppercase tracking-widest">{moment().format("dddd, D. MMMM")}</p>
          <h1 className="text-2xl font-bold text-slate-800 mt-1">Challenges</h1>
        </div>

        {/* Category filter */}
        <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
          {categories.map(cat => (
            <button
              key={cat.id}
              onClick={() => setFilter(cat.id)}
              className={`px-4 py-2 rounded-full text-xs font-semibold whitespace-nowrap transition-all ${
                filter === cat.id
                  ? "bg-violet-500 text-white shadow-sm shadow-violet-200"
                  : "bg-white border border-slate-100 text-slate-500 hover:border-slate-200"
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>

        {/* Difficulty sections */}
        {[
          { key: "leicht", label: "Leicht", emoji: "🌱", color: "text-emerald-600" },
          { key: "mittel", label: "Mittel", emoji: "⚡️", color: "text-amber-600" },
          { key: "schwer", label: "Schwer", emoji: "🔥", color: "text-red-500" },
        ].map(({ key, label, emoji, color }) => {
          const items = filtered.filter(c => c.difficulty === key);
          if (!items.length) return null;
          return (
            <div key={key} className="space-y-3">
              <div className="flex items-center gap-2">
                <span>{emoji}</span>
                <h3 className={`text-sm font-bold ${color}`}>{label}</h3>
                <div className="flex-1 h-px bg-slate-100" />
                <span className="text-xs text-slate-400">{items.filter(c => c.status === "completed").length}/{items.length}</span>
              </div>
              {items.map((ch, i) => (
                <ChallengeCard key={ch.id} challenge={ch} onStart={() => setActiveChallenge(ch)} index={i} />
              ))}
            </div>
          );
        })}

        {filtered.length === 0 && (
          <div className="text-center py-16">
            <p className="text-slate-300 text-4xl mb-3">🔍</p>
            <p className="text-sm text-slate-400">Keine Challenges in dieser Kategorie.</p>
          </div>
        )}

        {/* Past challenges accordion */}
        {pastDays.length > 0 && (
          <div>
            <button
              onClick={() => setShowPast(s => !s)}
              className="w-full flex items-center justify-between text-sm font-semibold text-slate-500 hover:text-slate-700 py-2 transition-colors"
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
                      <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
                        {moment(date).format("dddd, D. MMMM")} · {doneCount}/{dayChs.length}
                      </p>
                      <div className="space-y-2 opacity-70">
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