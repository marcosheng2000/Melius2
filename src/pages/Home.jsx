import React, { useState, useEffect } from "react";
import { useNavigate, Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { UserProfileRepo, DailyChallengeRepo } from "@/services/db";
import auth from "@/services/auth";
import { Flame, Zap, ChevronRight, Target, ArrowRight } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import moment from "moment";
import "moment/locale/de";
import PullToRefresh from "@/components/ui/PullToRefresh";
import ActiveCompanionCard from "@/components/companion/ActiveCompanionCard";
import { base44 } from "@/api/base44Client";
import { getCurrentWeekKey, generateWeeklyGoals } from "@/lib/weeklyGoals";

moment.locale("de");

export default function Home() {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [todayQuests, setTodayQuests] = useState([]);
  const [weeklyGoals, setWeeklyGoals] = useState([]);
  const [comebackMsg, setComebackMsg] = useState(null);
  const [loading, setLoading] = useState(true);

  const today = moment().format("YYYY-MM-DD");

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
      if (diff >= 2 && diff <= 14) {
        setComebackMsg(`${diff} Tage Pause — willkommen zurück.`);
      }
    }

    // Heutige Quests laden
    const quests = await DailyChallengeRepo.filter({ user_email: u.email, date: today });
    setTodayQuests(quests);

    // Wochenziele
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
    const [profiles, quests] = await Promise.all([
      UserProfileRepo.filter({ created_by: user.email }),
      DailyChallengeRepo.filter({ user_email: user.email, date: today }),
    ]);
    if (profiles.length > 0) setProfile(profiles[0]);
    setTodayQuests(quests);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[70vh]">
        <div className="w-6 h-6 border-2 border-violet-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  const xpForLevel = (profile?.level || 1) * 500;
  const currentXP = (profile?.total_xp || 0) % xpForLevel;
  const xpPct = Math.min(100, Math.round((currentXP / xpForLevel) * 100));

  const completedQuests = todayQuests.filter(q => q.status === "completed").length;
  const totalQuests = todayQuests.length;
  const allDone = totalQuests > 0 && completedQuests === totalQuests;
  const questPct = totalQuests > 0 ? Math.round((completedQuests / totalQuests) * 100) : 0;

  // Beste wochenziel für Preview
  const activeGoal = weeklyGoals.find(g => g.status === "active") || weeklyGoals[0];

  return (
    <PullToRefresh onRefresh={handleRefresh}>
      <div className="max-w-lg mx-auto px-4 pt-6 pb-8 space-y-6">

        {/* Greeting */}
        <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }}>
          <p className="text-xs text-muted-foreground font-medium">
            {moment().format("dddd, D. MMMM")}
          </p>
          <h1 className="text-2xl font-black text-foreground mt-1 leading-tight">
            {profile?.display_name ? `Hey, ${profile.display_name}` : "Hey 👋"}
          </h1>
        </motion.div>

        {/* Comeback Banner */}
        <AnimatePresence>
          {comebackMsg && (
            <motion.div
              initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
              className="bg-violet-950/40 border border-violet-700/30 rounded-2xl px-4 py-3 flex items-center gap-3"
            >
              <span className="text-lg">👋</span>
              <div className="flex-1">
                <p className="text-sm font-bold text-foreground">Willkommen zurück</p>
                <p className="text-xs text-violet-300 mt-0.5">{comebackMsg}</p>
              </div>
              <button onClick={() => setComebackMsg(null)} className="text-muted-foreground hover:text-foreground text-lg leading-none">×</button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* ── PRIMÄR: Heutige Quest ── */}
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }}>
          <Link to="/Quests" className="block">
            <div className={`rounded-2xl p-5 border transition-all active:scale-[0.99] ${
              allDone
                ? "bg-emerald-950/30 border-emerald-700/40"
                : totalQuests === 0
                ? "bg-card border-white/10"
                : "bg-card border-white/10 hover:border-violet-500/40"
            }`}>
              {/* Top row */}
              <div className="flex items-start justify-between mb-4">
                <div>
                  <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Heute</p>
                  <p className="text-lg font-black text-foreground mt-0.5">
                    {allDone ? "Alle Quests erledigt 🎉" : totalQuests === 0 ? "Quests laden…" : `${completedQuests} von ${totalQuests} erledigt`}
                  </p>
                </div>
                <div className="flex items-center justify-center">
                  {totalQuests > 0 ? (
                    <div className="relative w-12 h-12">
                      <svg viewBox="0 0 44 44" className="w-full h-full -rotate-90">
                        <circle cx="22" cy="22" r="18" fill="none" strokeWidth="3" className="stroke-white/10" />
                        <circle
                          cx="22" cy="22" r="18" fill="none" strokeWidth="3"
                          strokeDasharray={`${questPct * 1.131} 113.1`}
                          strokeLinecap="round"
                          className={allDone ? "stroke-emerald-400" : "stroke-violet-500"}
                          style={{ transition: "stroke-dasharray 0.7s ease" }}
                        />
                      </svg>
                      <span className="absolute inset-0 flex items-center justify-center text-[10px] font-black text-foreground">
                        {questPct}%
                      </span>
                    </div>
                  ) : (
                    <ChevronRight className="w-5 h-5 text-muted-foreground" />
                  )}
                </div>
              </div>

              {/* Progress bar */}
              {totalQuests > 0 && (
                <div className="h-1.5 bg-white/8 rounded-full overflow-hidden">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${questPct}%` }}
                    transition={{ duration: 0.8, delay: 0.3 }}
                    className={`h-full rounded-full ${allDone ? "bg-emerald-500" : "bg-violet-500"}`}
                  />
                </div>
              )}

              {/* CTA */}
              <div className="flex items-center justify-between mt-4">
                <p className="text-xs text-muted-foreground">
                  {allDone ? "Morgen neue Quests" : "Tippen zum Öffnen"}
                </p>
                <span className="text-xs font-bold text-violet-400 flex items-center gap-1">
                  {allDone ? "Super gemacht" : "Quests ansehen"} <ArrowRight className="w-3 h-3" />
                </span>
              </div>
            </div>
          </Link>
        </motion.div>

        {/* ── SEKUNDÄR: Level + Streak ── */}
        <motion.div
          initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}
          className="grid grid-cols-2 gap-3"
        >
          {/* XP / Level */}
          <div className="bg-card border border-white/10 rounded-2xl p-4">
            <div className="flex items-center gap-2 mb-3">
              <Zap className="w-4 h-4 text-violet-400" />
              <span className="text-xs font-bold text-muted-foreground">Level {profile?.level || 1}</span>
            </div>
            <div className="h-1.5 bg-white/8 rounded-full overflow-hidden mb-2">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${xpPct}%` }}
                transition={{ duration: 0.8, delay: 0.4 }}
                className="h-full bg-violet-500 rounded-full"
              />
            </div>
            <p className="text-[11px] text-muted-foreground">{currentXP} / {xpForLevel} XP</p>
          </div>

          {/* Streak */}
          <div className="bg-card border border-white/10 rounded-2xl p-4 flex flex-col">
            <div className="flex items-center gap-2 mb-1">
              <Flame className="w-4 h-4 text-orange-400" />
              <span className="text-xs font-bold text-muted-foreground">Streak</span>
            </div>
            <p className="text-3xl font-black text-foreground mt-auto leading-none">
              {profile?.current_streak || 0}
            </p>
            <p className="text-[11px] text-muted-foreground mt-1">
              {profile?.current_streak > 0 ? "Tage am Stück" : "Starte heute"}
            </p>
          </div>
        </motion.div>

        {/* ── TERTIÄR: Wochenziel ── */}
        {activeGoal && (
          <motion.div
            initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}
          >
            <div className="flex items-center justify-between mb-2">
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
                <Target className="w-3.5 h-3.5" /> Wochenziel
              </p>
              <Link to="/Stats" className="text-xs text-violet-400 font-semibold">Alle ansehen</Link>
            </div>
            <div className="bg-card border border-white/10 rounded-2xl p-4">
              <div className="flex justify-between items-baseline mb-2">
                <p className="text-sm font-bold text-foreground">{activeGoal.title}</p>
                <span className="text-xs text-muted-foreground">{activeGoal.progress || 0}/{activeGoal.target}</span>
              </div>
              <div className="h-1.5 bg-white/8 rounded-full overflow-hidden">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${Math.min(100, ((activeGoal.progress || 0) / activeGoal.target) * 100)}%` }}
                  transition={{ duration: 0.8, delay: 0.5 }}
                  className={`h-full rounded-full ${activeGoal.status === "completed" ? "bg-emerald-500" : "bg-violet-500"}`}
                />
              </div>
              {activeGoal.description && (
                <p className="text-[11px] text-muted-foreground mt-2">{activeGoal.description}</p>
              )}
            </div>
          </motion.div>
        )}

        {/* ── Begleiter ── */}
        <motion.div
          initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}
        >
          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Dein Begleiter</p>
          <ActiveCompanionCard profile={profile} />
        </motion.div>

      </div>
    </PullToRefresh>
  );
}