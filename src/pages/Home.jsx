import React, { useState, useEffect, useMemo, useRef } from "react";
import { useNavigate, Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { UserProfileRepo, DailyChallengeRepo } from "@/services/db";
import auth from "@/services/auth";
import { Flame, Coins, Star, Trophy, Sparkles, ChevronRight, Zap, TrendingUp, GitBranch, Swords } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import moment from "moment";
import "moment/locale/de";
import StatPill from "@/components/home/StatPill";
import ActiveCompanionCard from "@/components/companion/ActiveCompanionCard";
import PullToRefresh from "@/components/ui/PullToRefresh";
import WeeklyGoalCard from "@/components/home/WeeklyGoalCard";
import { useTabState } from "@/lib/TabStateContext";
import { base44 } from "@/api/base44Client";
import { getCurrentWeekKey, generateWeeklyGoals } from "@/lib/weeklyGoals";

moment.locale("de");

const GREETINGS = [
  "Heute ist ein guter Tag für Fortschritt.",
  "Jeder kleine Schritt zählt.",
  "Du bist näher dran, als du denkst.",
  "Starte deinen Tag mit Intention.",
  "Bleib dran – deine beste Version wartet.",
];

const CATEGORY_EMOJI = {
  fitness: "💪", lernen: "📚", achtsamkeit: "🧘", produktivitaet: "⚡", soziales: "🤝",
};

export default function Home() {
  const navigate = useNavigate();
  const { getScroll, setScroll } = useTabState();
  const containerRef = useRef(null);
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [todayStats, setTodayStats] = useState({ completed: 0, total: 0 });
  const [weeklyGoals, setWeeklyGoals] = useState([]);
  const [comebackBonus, setComebackBonus] = useState(null);
  const [loading, setLoading] = useState(true);

  const today = moment().format("YYYY-MM-DD");
  const greeting = useMemo(() => GREETINGS[new Date().getDay() % GREETINGS.length], []);

  useEffect(() => { init(); }, []);

  const init = async () => {
    const u = await auth.me();
    setUser(u);

    const profiles = await UserProfileRepo.filter({ created_by: u.email });
    if (!profiles.length) { navigate(createPageUrl("Onboarding")); return; }

    const prof = profiles[0];
    setProfile(prof);

    // Streak-Check
    if (prof.last_completed_date && prof.last_completed_date !== today) {
      const diff = moment(today).diff(moment(prof.last_completed_date), "days");
      if (diff > 1 && !prof.streak_shield_available) {
        await UserProfileRepo.update(prof.id, { current_streak: 0 });
        prof.current_streak = 0;
      }
    }

    // Heutige Quest-Stats
    const todayChallenges = await DailyChallengeRepo.filter({ user_email: u.email, date: today });
    setTodayStats({
      completed: todayChallenges.filter(c => c.status === "completed").length,
      total: todayChallenges.length,
    });

    // Comeback-Bonus: Nutzer war länger weg
    if (prof?.last_completed_date) {
      const daysSince = moment(today).diff(moment(prof.last_completed_date), "days");
      if (daysSince >= 2 && daysSince <= 14) {
        setComebackBonus(`Schön, dass du wieder da bist! 🙌 ${daysSince} Tage Pause – heute neu starten.`);
      }
    }

    // Wochenziele laden oder erstellen
    const week = getCurrentWeekKey();
    let wg = await base44.entities.WeeklyGoal.filter({ user_email: u.email, week });
    if (wg.length === 0 && prof) {
      const goals = generateWeeklyGoals({ user: u, profile: prof, category: prof?.goals?.[0] });
      const created = await Promise.all(goals.map(g => base44.entities.WeeklyGoal.create(g)));
      wg = created;
    }
    setWeeklyGoals(wg);

    setLoading(false);
  };

  const handleRefresh = async () => {
    if (!user) return;
    const [profiles, todayChallenges] = await Promise.all([
      UserProfileRepo.filter({ created_by: user.email }),
      DailyChallengeRepo.filter({ user_email: user.email, date: today }),
    ]);
    if (profiles.length > 0) setProfile(profiles[0]);
    setTodayStats({
      completed: todayChallenges.filter(c => c.status === "completed").length,
      total: todayChallenges.length,
    });
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[70vh]">
        <div className="w-8 h-8 border-2 border-violet-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  const xpForLevel = (profile?.level || 1) * 500;
  const currentXP = (profile?.total_xp || 0) % xpForLevel;
  const xpPct = Math.min(100, Math.round((currentXP / xpForLevel) * 100));

  return (
    <PullToRefresh onRefresh={handleRefresh}><div
      ref={containerRef}
      onScroll={e => setScroll("Home", e.currentTarget.scrollTop)}
      className="max-w-lg mx-auto px-4 pt-5 pb-6 space-y-5"
    >

      {/* Begrüßung */}
      <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
        <p className="text-xs font-bold text-violet-400 uppercase tracking-widest">
          ⚔ {moment().format("dddd, D. MMMM")}
        </p>
        <h1 className="text-xl font-black text-foreground mt-1 leading-snug">
          {profile?.display_name ? `Willkommen zurück, ${profile.display_name}!` : "Willkommen! ⚔"}
        </h1>
        <p className="text-sm text-slate-500 mt-1">{greeting}</p>
      </motion.div>

      {/* Stats */}
      <motion.div
        initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }}
        className="grid grid-cols-4 gap-2"
      >
        <StatPill icon={Coins} value={(profile?.coin_balance || 0).toLocaleString()} label="Gold" color="amber" />
        <StatPill icon={Flame} value={profile?.current_streak || 0} label="Streak" color="orange" />
        <StatPill icon={Star} value={`Lv.${profile?.level || 1}`} label="Level" color="violet" />
        <StatPill icon={Trophy} value={profile?.best_streak || 0} label="Rekord" color="emerald" />
      </motion.div>

      {/* XP Leiste */}
      <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.08 }}
        className="bg-card border border-white/10 rounded-2xl p-4 space-y-2">
        <div className="flex items-center justify-between text-xs">
          <span className="font-bold text-foreground flex items-center gap-1.5">
            <Zap className="w-3.5 h-3.5 text-violet-400" /> Level {profile?.level || 1}
          </span>
          <span className="text-muted-foreground">{currentXP} / {xpForLevel} XP</span>
        </div>
        <div className="h-2 bg-white/10 rounded-full overflow-hidden">
          <motion.div
            initial={{ width: 0 }} animate={{ width: `${xpPct}%` }} transition={{ duration: 0.8, delay: 0.3 }}
            className="h-full bg-gradient-to-r from-violet-500 to-indigo-400 rounded-full"
          />
        </div>
        <p className="text-[10px] text-muted-foreground">
          Noch {xpForLevel - currentXP} XP bis Level {(profile?.level || 1) + 1}
        </p>
      </motion.div>

      {/* Comeback-Bonus */}
      <AnimatePresence>
        {comebackBonus && (
          <motion.div
            initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
            className="bg-violet-950/50 border border-violet-700/40 rounded-2xl p-4 flex items-start gap-3"
          >
            <span className="text-2xl shrink-0">🦅</span>
            <div className="flex-1">
              <p className="text-sm font-black text-foreground">Comeback!</p>
              <p className="text-xs text-violet-300 mt-0.5">{comebackBonus}</p>
            </div>
            <button onClick={() => setComebackBonus(null)} className="text-muted-foreground text-lg leading-none">×</button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Heutige Quests – nur Zusammenfassung */}
      {todayStats.total > 0 && (
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
          <Link to={createPageUrl("Coach")}
            className="flex items-center justify-between bg-card border border-white/10 rounded-2xl p-4 hover:border-violet-500/40 transition-all group">
            <div>
              <p className="text-xs font-bold text-muted-foreground uppercase tracking-widest mb-1">Heutige Quests</p>
              <p className="text-lg font-black text-foreground">
                {todayStats.completed} / {todayStats.total} erledigt
              </p>
              {todayStats.completed === todayStats.total && (
                <p className="text-xs text-emerald-400 mt-0.5">🎉 Alle geschafft!</p>
              )}
            </div>
            <div className="flex flex-col items-end gap-2">
              <div className="w-14 h-14 relative">
                <svg viewBox="0 0 48 48" className="w-full h-full -rotate-90">
                  <circle cx="24" cy="24" r="20" fill="none" stroke="currentColor" strokeWidth="4" className="text-white/10" />
                  <circle
                    cx="24" cy="24" r="20" fill="none" stroke="currentColor" strokeWidth="4"
                    strokeDasharray={`${todayStats.total > 0 ? (todayStats.completed / todayStats.total) * 125.6 : 0} 125.6`}
                    strokeLinecap="round"
                    className="text-violet-500 transition-all duration-700"
                  />
                </svg>
                <span className="absolute inset-0 flex items-center justify-center text-[10px] font-black text-foreground">
                  {todayStats.total > 0 ? Math.round((todayStats.completed / todayStats.total) * 100) : 0}%
                </span>
              </div>
              <ChevronRight className="w-4 h-4 text-muted-foreground group-hover:text-violet-400 transition-colors" />
            </div>
          </Link>
        </motion.div>
      )}

      {/* Tägliche Quests CTA */}
      <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.11 }}>
        <Link to="/Quests"
          className="flex items-center gap-4 bg-gradient-to-r from-violet-600/20 to-indigo-600/20 border border-violet-500/40 rounded-2xl p-4 hover:border-violet-400/60 transition-all group">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-violet-500 to-indigo-600 flex items-center justify-center shrink-0 shadow-lg shadow-violet-900/40">
            <Swords className="w-6 h-6 text-white" />
          </div>
          <div className="flex-1">
            <p className="text-sm font-black text-foreground">Tägliche Quests</p>
            <p className="text-xs text-muted-foreground mt-0.5">4 Tiers × 3 Quests pro Kategorie</p>
          </div>
          <ChevronRight className="w-4 h-4 text-muted-foreground group-hover:text-violet-400 transition-colors" />
        </Link>
      </motion.div>

      {/* Wochenziele */}
      {weeklyGoals.length > 0 && (
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.115 }}>
          <WeeklyGoalCard goals={weeklyGoals} />
        </motion.div>
      )}

      {/* Aktiver Begleiter */}
      <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.12 }}>
        <p className="text-xs font-bold text-muted-foreground uppercase tracking-widest mb-2">Dein Begleiter</p>
        <ActiveCompanionCard profile={profile} />
      </motion.div>

      {/* Stats CTA */}
      <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.13 }}>
        <Link to={createPageUrl("Stats")}
          className="flex items-center gap-4 bg-gradient-to-r from-sky-600/10 to-indigo-600/10 border border-sky-500/20 rounded-2xl p-4 hover:border-sky-500/40 transition-all group">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-sky-500 to-indigo-500 flex items-center justify-center shrink-0">
            <TrendingUp className="w-6 h-6 text-white" />
          </div>
          <div className="flex-1">
            <p className="text-sm font-black text-foreground">Statistiken</p>
            <p className="text-xs text-muted-foreground mt-0.5">Dein Fortschritt über Zeit</p>
          </div>
          <ChevronRight className="w-4 h-4 text-muted-foreground group-hover:text-sky-400 transition-colors" />
        </Link>
      </motion.div>

      {/* Skill Tree CTA */}
      <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.14 }}>
        <Link to={createPageUrl("SkillTree")}
          className="flex items-center gap-4 bg-gradient-to-r from-emerald-600/10 to-teal-600/10 border border-emerald-500/20 rounded-2xl p-4 hover:border-emerald-500/40 transition-all group">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-500 flex items-center justify-center shrink-0">
            <GitBranch className="w-6 h-6 text-white" />
          </div>
          <div className="flex-1">
            <p className="text-sm font-black text-foreground">Skill Tree</p>
            <p className="text-xs text-muted-foreground mt-0.5">Deine freigeschalteten Fähigkeiten</p>
          </div>
          <ChevronRight className="w-4 h-4 text-muted-foreground group-hover:text-emerald-400 transition-colors" />
        </Link>
      </motion.div>

      {/* Coach CTA */}
      <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}>
        <Link to={createPageUrl("Coach")}
          className="flex items-center gap-4 bg-gradient-to-r from-violet-600/20 to-indigo-600/20 border border-violet-500/30 rounded-2xl p-4 hover:border-violet-500/60 transition-all group">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-violet-500 to-indigo-600 flex items-center justify-center shrink-0 shadow-lg shadow-violet-900/30">
            <Sparkles className="w-6 h-6 text-white" />
          </div>
          <div className="flex-1">
            <p className="text-sm font-black text-foreground">KI-Coach</p>
            <p className="text-xs text-muted-foreground mt-0.5">Personalisierte Quests für dich</p>
          </div>
          <ChevronRight className="w-4 h-4 text-muted-foreground group-hover:text-violet-400 transition-colors" />
        </Link>
      </motion.div>

      {/* Interessen-Kategorien */}
      {(profile?.goals || []).length > 0 && (
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}
          className="bg-card border border-white/10 rounded-2xl p-4 space-y-3">
          <p className="text-xs font-bold text-muted-foreground uppercase tracking-widest">Deine Bereiche</p>
          <div className="flex flex-wrap gap-2">
            {profile.goals.map(g => (
              <span key={g}
                className="flex items-center gap-1.5 text-xs font-semibold bg-white/5 border border-white/10 px-3 py-1.5 rounded-full text-foreground">
                {CATEGORY_EMOJI[g] || "🎯"} {g}
              </span>
            ))}
          </div>
        </motion.div>
      )}
    </div></PullToRefresh>
  );
}