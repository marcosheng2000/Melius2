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
import { base44 } from "@/api/base44Client";
import { getCurrentWeekKey, generateWeeklyGoals } from "@/lib/weeklyGoals";
import { CompanionWidgetConnected } from "@/components/companion/CompanionWidget";

moment.locale("de");

function greeting() {
  const h = new Date().getHours();
  if (h < 12) return "Guten Morgen";
  if (h < 18) return "Guten Tag";
  return "Guten Abend";
}

export default function Home() {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [ownedChars, setOwnedChars] = useState([]);
  const [todayQuests, setTodayQuests] = useState([]);
  const [weeklyGoal, setWeeklyGoal] = useState(null);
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
      if (diff >= 2 && !prof.streak_shield_available) {
        await UserProfileRepo.update(prof.id, { current_streak: 0 });
        prof.current_streak = 0;
      }
      if (diff >= 2 && diff <= 14) {
        setComebackMsg(`${diff} Tage Pause – willkommen zurück.`);
      }
    }

    const [quests, chars] = await Promise.all([
      DailyChallengeRepo.filter({ user_email: u.email, date: today }),
      base44.entities.UserCharacter.filter({ user_email: u.email }),
    ]);
    setTodayQuests(quests);
    setOwnedChars(chars);

    // Wochenziel
    const week = getCurrentWeekKey();
    let wg = await base44.entities.WeeklyGoal.filter({ user_email: u.email, week });
    if (wg.length === 0 && prof) {
      const goals = generateWeeklyGoals({ user: u, profile: prof, category: prof?.goals?.[0] });
      const created = await Promise.all(goals.map(g => base44.entities.WeeklyGoal.create(g)));
      wg = created;
    }
    setWeeklyGoal(wg.find(g => g.status === "active") || wg[0] || null);
    setLoading(false);
  };

  const handleRefresh = async () => {
    if (!user) return;
    const [profiles, quests, chars] = await Promise.all([
      UserProfileRepo.filter({ created_by: user.email }),
      DailyChallengeRepo.filter({ user_email: user.email, date: today }),
      base44.entities.UserCharacter.filter({ user_email: user.email }),
    ]);
    if (profiles.length > 0) setProfile(profiles[0]);
    setTodayQuests(quests);
    setOwnedChars(chars);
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
  const nextQuest = todayQuests.find(q => q.status === "pending" || q.status === "in_progress") || null;

  return (
    <PullToRefresh onRefresh={handleRefresh}>
      <div className="max-w-lg mx-auto px-4 pt-7 pb-8 space-y-5">

        {/* Greeting */}
        <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }}>
          <p className="text-sm text-muted-foreground">
            {greeting()}{profile?.display_name ? `, ${profile.display_name}` : ""}
          </p>
          <h1 className="text-2xl font-black text-foreground mt-0.5">
            {allDone ? "Heute geschafft 🎉" : "Was steht heute an?"}
          </h1>
        </motion.div>

        {/* ── COMPANION ── */}
        <CompanionWidgetConnected
          profile={profile}
          ownedChars={ownedChars}
          completedToday={allDone}
        />

        {/* Comeback Banner */}
        <AnimatePresence>
          {comebackMsg && (
            <motion.div
              initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }}
              className="bg-card border border-white/10 rounded-2xl px-4 py-3 flex items-center gap-3 overflow-hidden"
            >
              <span className="text-base">👋</span>
              <p className="flex-1 text-sm text-muted-foreground">{comebackMsg}</p>
              <button onClick={() => setComebackMsg(null)} className="text-muted-foreground text-lg leading-none w-6 h-6 flex items-center justify-center">×</button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* ── PRIMARY: Quest-Status ── */}
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }}>
          <Link to="/Quests" className="block active:scale-[0.99] transition-transform">
            <div className={`rounded-3xl p-6 border ${
              allDone
                ? "bg-emerald-950/30 border-emerald-700/30"
                : "bg-card border-white/10 hover:border-violet-500/30"
            }`}>
              {/* Status Row */}
              <div className="flex items-start justify-between mb-5">
                <div>
                  <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1">
                    {allDone ? "Erledigt" : "Heute"}
                  </p>
                  <p className="text-xl font-black text-foreground leading-tight">
                    {totalQuests === 0
                      ? "Quests werden geladen"
                      : allDone
                      ? `Alle ${totalQuests} Quests done`
                      : nextQuest
                      ? nextQuest.title
                      : `${completedQuests} von ${totalQuests} erledigt`
                    }
                  </p>
                  {nextQuest && nextQuest.duration_minutes && (
                    <p className="text-xs text-muted-foreground mt-1.5">⏱ {nextQuest.duration_minutes} Min · {nextQuest.coin_reward} Coins</p>
                  )}
                </div>

                {/* Ring */}
                {totalQuests > 0 && (
                  <div className="relative w-14 h-14 shrink-0 ml-3">
                    <svg viewBox="0 0 44 44" className="w-full h-full -rotate-90">
                      <circle cx="22" cy="22" r="18" fill="none" strokeWidth="3.5" stroke="rgba(255,255,255,0.07)" />
                      <circle
                        cx="22" cy="22" r="18" fill="none" strokeWidth="3.5"
                        strokeDasharray={`${questPct * 1.131} 113.1`}
                        strokeLinecap="round"
                        stroke={allDone ? "#34d399" : "#7c3aed"}
                        style={{ transition: "stroke-dasharray 0.8s ease" }}
                      />
                    </svg>
                    <span className="absolute inset-0 flex items-center justify-center text-[11px] font-black text-foreground">
                      {questPct}%
                    </span>
                  </div>
                )}
              </div>

              {/* Progress Bar */}
              {totalQuests > 0 && (
                <div className="h-1.5 bg-white/8 rounded-full overflow-hidden mb-4">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${questPct}%` }}
                    transition={{ duration: 0.9, delay: 0.4, ease: "easeOut" }}
                    className={`h-full rounded-full ${allDone ? "bg-emerald-400" : "bg-violet-500"}`}
                  />
                </div>
              )}

              {/* CTA Row */}
              <div className="flex items-center justify-between">
                <span className="text-xs text-muted-foreground">
                  {allDone ? "Morgen kommen neue" : "Tippen zum Öffnen"}
                </span>
                <span className={`text-xs font-bold flex items-center gap-1 ${allDone ? "text-emerald-400" : "text-violet-400"}`}>
                  {allDone ? "Fertig für heute" : "Jetzt starten"}
                  <ArrowRight className="w-3 h-3" />
                </span>
              </div>
            </div>
          </Link>
        </motion.div>

        {/* ── SECONDARY: Level + Streak ── */}
        <motion.div
          initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}
          className="grid grid-cols-2 gap-3"
        >
          <div className="bg-card border border-white/10 rounded-2xl p-4">
            <div className="flex items-center gap-1.5 mb-3">
              <Zap className="w-3.5 h-3.5 text-violet-400" />
              <span className="text-xs font-semibold text-muted-foreground">Level {profile?.level || 1}</span>
            </div>
            <div className="h-1 bg-white/8 rounded-full overflow-hidden mb-2">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${xpPct}%` }}
                transition={{ duration: 0.8, delay: 0.5 }}
                className="h-full bg-violet-500 rounded-full"
              />
            </div>
            <p className="text-[11px] text-muted-foreground tabular-nums">{currentXP} / {xpForLevel} XP</p>
          </div>

          <div className="bg-card border border-white/10 rounded-2xl p-4">
            <div className="flex items-center gap-1.5 mb-1">
              <Flame className="w-3.5 h-3.5 text-orange-400" />
              <span className="text-xs font-semibold text-muted-foreground">Streak</span>
            </div>
            <p className="text-3xl font-black text-foreground mt-2 leading-none tabular-nums">
              {profile?.current_streak || 0}
            </p>
            <p className="text-[11px] text-muted-foreground mt-1.5">
              {(profile?.current_streak || 0) > 0 ? "Tage am Stück" : "Starte heute"}
            </p>
          </div>
        </motion.div>

        {/* ── TERTIARY: Wochenziel ── */}
        {weeklyGoal && (
          <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}>
            <div className="flex items-center justify-between mb-2">
              <p className="text-xs font-semibold text-muted-foreground flex items-center gap-1.5">
                <Target className="w-3 h-3" /> Wochenziel
              </p>
              <Link to="/Stats" className="text-xs text-violet-400 font-semibold hover:text-violet-300 transition-colors">
                Alle ansehen <ChevronRight className="w-3 h-3 inline" />
              </Link>
            </div>
            <div className="bg-card border border-white/10 rounded-2xl p-4">
              <div className="flex items-baseline justify-between mb-2.5">
                <p className="text-sm font-semibold text-foreground">{weeklyGoal.title}</p>
                <span className="text-xs text-muted-foreground tabular-nums">{weeklyGoal.progress || 0}/{weeklyGoal.target}</span>
              </div>
              <div className="h-1.5 bg-white/8 rounded-full overflow-hidden">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${Math.min(100, ((weeklyGoal.progress || 0) / weeklyGoal.target) * 100)}%` }}
                  transition={{ duration: 0.8, delay: 0.6 }}
                  className={`h-full rounded-full ${weeklyGoal.status === "completed" ? "bg-emerald-500" : "bg-violet-500"}`}
                />
              </div>
            </div>
          </motion.div>
        )}

      </div>
    </PullToRefresh>
  );
}