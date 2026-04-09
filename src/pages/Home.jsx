import React, { useState, useEffect } from "react";
import { useNavigate, Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { UserProfileRepo, DailyChallengeRepo, UserCharacterRepo, WeeklyGoalRepo, AvatarRepo } from "@/services/db";
import { useAuth } from "@/lib/AuthContext";
import { Flame, Zap, Target, ArrowRight, Swords, ChevronRight, Star } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import moment from "moment";
import "moment/locale/de";
import PullToRefresh from "@/components/ui/PullToRefresh";
import { base44 } from "@/api/base44Client";
import { getCurrentWeekKey, generateWeeklyGoals } from "@/lib/weeklyGoals";
import { CompanionWidgetConnected } from "@/components/companion/CompanionWidget";
import { Sounds } from "@/lib/sounds";
import ProgressWorld from "@/components/home/ProgressWorld";
import AvatarWidget from "@/components/home/AvatarWidget";

moment.locale("de");

function greeting() {
  const h = new Date().getHours();
  if (h < 12) return "Guten Morgen";
  if (h < 18) return "Guten Tag";
  return "Guten Abend";
}

const DIFF_COLORS = {
  effortless: { bg: "from-emerald-900/60 to-emerald-950/40", border: "border-emerald-600/30", badge: "bg-emerald-900/70 text-emerald-300", btn: "bg-emerald-600 hover:bg-emerald-500 shadow-emerald-900/50" },
  everyday:   { bg: "from-sky-900/60 to-sky-950/40",     border: "border-sky-600/30",     badge: "bg-sky-900/70 text-sky-300",     btn: "bg-sky-600 hover:bg-sky-500 shadow-sky-900/50" },
  hard:       { bg: "from-orange-900/60 to-orange-950/40", border: "border-orange-600/30", badge: "bg-orange-900/70 text-orange-300", btn: "bg-orange-600 hover:bg-orange-500 shadow-orange-900/50" },
  unbreakable:{ bg: "from-red-900/60 to-red-950/40",    border: "border-red-600/30",    badge: "bg-red-900/70 text-red-300",    btn: "bg-red-600 hover:bg-red-500 shadow-red-900/50" },
};

const DIFF_LABELS = { effortless: "Leicht", everyday: "Normal", hard: "Schwer", unbreakable: "Unbreakable" };
const DIFF_EMOJI  = { effortless: "🌿", everyday: "⚡", hard: "🔥", unbreakable: "💀" };
const CAT_EMOJI   = { fitness: "💪", lernen: "📚", produktivitaet: "⚡", achtsamkeit: "🧘", disziplin: "🎯", soziales: "🤝", kochen: "🍳", schule: "🎓", kreativitaet: "🎨", ernaehrung: "🥗" };

export default function Home() {
  const navigate = useNavigate();
  const { user: authUser } = useAuth();
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [ownedChars, setOwnedChars] = useState([]);
  const [todayQuests, setTodayQuests] = useState([]);
  const [weeklyGoal, setWeeklyGoal] = useState(null);
  const [comebackMsg, setComebackMsg] = useState(null);
  const [myAvatar, setMyAvatar] = useState(null);
  const [loading, setLoading] = useState(true);

  const today = moment().format("YYYY-MM-DD");

  useEffect(() => { if (authUser) init(authUser); }, [authUser]);

  const init = async (u) => {
    setUser(u);

    const profiles = await UserProfileRepo.filter({ created_by: u.email });
    if (!profiles.length) { navigate(createPageUrl("Onboarding")); return; }

    const prof = profiles[0];
    setProfile(prof);

    if (prof.last_completed_date && prof.last_completed_date !== today) {
      const diff = moment(today).diff(moment(prof.last_completed_date), "days");
      if (diff >= 2 && !prof.streak_shield_available) {
        await UserProfileRepo.update(prof.id, { current_streak: 0 });
        prof.current_streak = 0;
      }
      if (diff >= 2 && diff <= 14) setComebackMsg(`${diff} Tage Pause – willkommen zurück.`);
    }

    const [quests, chars, avatars] = await Promise.all([
      DailyChallengeRepo.filter({ user_email: u.email, date: today }),
      UserCharacterRepo.filter({ user_email: u.email }),
      AvatarRepo.filter({ user_email: u.email }),
    ]);
    setTodayQuests(quests);
    setOwnedChars(chars);
    setMyAvatar(avatars[0] || null);

    const week = getCurrentWeekKey();
    let wg = await WeeklyGoalRepo.filter({ user_email: u.email, week });
    if (wg.length === 0 && prof) {
      const goals = generateWeeklyGoals({ user: u, profile: prof, category: prof?.goals?.[0] });
      const created = await Promise.all(goals.map(g => WeeklyGoalRepo.create(g)));
      wg = created;
    }
    setWeeklyGoal(wg.find(g => g.status === "active") || wg[0] || null);
    setLoading(false);
  };

  const handleRefresh = async () => {
    const u = user || authUser;
    if (!u) return;
    const [profiles, quests, chars] = await Promise.all([
      UserProfileRepo.filter({ created_by: u.email }),
      DailyChallengeRepo.filter({ user_email: user.email, date: today }),
      UserCharacterRepo.filter({ user_email: user.email }),
    ]);
    if (profiles.length > 0) setProfile(profiles[0]);
    setTodayQuests(quests);
    setOwnedChars(chars);
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[70vh] gap-4">
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
          className="w-10 h-10 border-3 border-violet-500/30 border-t-violet-500 rounded-full"
          style={{ borderWidth: 3 }}
        />
        <p className="text-xs text-muted-foreground font-semibold tracking-wider uppercase">Wird geladen…</p>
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

  // Hero quest = first pending/in_progress
  const heroQuest = todayQuests.find(q => q.status !== "completed") || null;
  const secondaryQuests = todayQuests.filter(q => q.id !== heroQuest?.id).slice(0, 3);
  const heroDiff = heroQuest?.difficulty || "everyday";
  const heroStyle = DIFF_COLORS[heroDiff] || DIFF_COLORS.everyday;

  return (
    <PullToRefresh onRefresh={handleRefresh}>
      <div className="max-w-lg mx-auto px-4 pt-5 pb-10 space-y-5">

        {/* ── STATUS BAR ── */}
        <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }}
          className="flex items-center justify-between">
          <div>
            <p className="text-xs text-muted-foreground font-medium">{greeting()}</p>
            <h1 className="text-xl font-black text-foreground leading-tight mt-0.5">
              {profile?.display_name || user?.full_name || "Held"}
              {allDone && <span className="ml-2 text-emerald-400">✓</span>}
            </h1>
          </div>
          <div className="flex items-center gap-3">
            {(profile?.current_streak || 0) > 0 && (
              <div className="flex flex-col items-center">
                <div className="flex items-center gap-0.5">
                  <Flame className="w-4 h-4 text-orange-400" />
                  <span className="text-base font-black text-foreground tabular-nums">{profile.current_streak}</span>
                </div>
                <span className="text-[9px] text-muted-foreground">Streak</span>
              </div>
            )}
            <div className="flex flex-col items-center min-w-[48px]">
              <div className="flex items-center gap-0.5">
                <Zap className="w-3.5 h-3.5 text-violet-400" />
                <span className="text-base font-black text-foreground">Lv.{profile?.level || 1}</span>
              </div>
              <div className="w-12 h-1 bg-white/10 rounded-full overflow-hidden mt-0.5">
                <motion.div
                  initial={{ width: 0 }} animate={{ width: `${xpPct}%` }}
                  transition={{ duration: 1, delay: 0.3 }}
                  className="h-full bg-violet-500 rounded-full"
                />
              </div>
            </div>
          </div>
        </motion.div>

        {/* Comeback Banner */}
        <AnimatePresence>
          {comebackMsg && (
            <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }}
              className="bg-card border border-white/10 rounded-2xl px-4 py-3 flex items-center gap-3 overflow-hidden">
              <span className="text-base">👋</span>
              <p className="flex-1 text-sm text-muted-foreground">{comebackMsg}</p>
              <button onClick={() => setComebackMsg(null)} className="text-muted-foreground text-lg w-6 h-6 flex items-center justify-center">×</button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* ── COMPANION ── */}
        <CompanionWidgetConnected profile={profile} ownedChars={ownedChars} completedToday={allDone} />

        {/* ── HERO QUEST CARD ── */}
        {heroQuest ? (
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.08 }}>
            <Link
              to="/Quests"
              onClick={() => Sounds.questStart()}
              className="block"
            >
              <div className={`relative rounded-3xl border overflow-hidden bg-gradient-to-br ${heroStyle.bg} ${heroStyle.border}`}>
                {/* Glow orb */}
                <div className="absolute -top-8 -right-8 w-40 h-40 rounded-full opacity-20 blur-3xl bg-violet-500 pointer-events-none" />

                <div className="relative p-6 space-y-4">
                  {/* Labels */}
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className={`text-[10px] font-black px-2.5 py-1 rounded-lg ${heroStyle.badge}`}>
                      {DIFF_EMOJI[heroDiff]} {DIFF_LABELS[heroDiff]}
                    </span>
                    <span className="text-[10px] font-semibold text-muted-foreground bg-white/8 px-2.5 py-1 rounded-lg">
                      {CAT_EMOJI[heroQuest.category] || "⭐"} {heroQuest.category}
                    </span>
                    <span className="text-[10px] text-muted-foreground bg-white/5 px-2 py-1 rounded-lg">
                      ⏱ {heroQuest.estimated_minutes || heroQuest.duration_minutes || "?"} Min
                    </span>
                  </div>

                  {/* Title */}
                  <div>
                    <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-widest mb-1">Hauptquest heute</p>
                    <h2 className="text-2xl font-black text-foreground leading-tight">{heroQuest.title}</h2>
                    {heroQuest.description && (
                      <p className="text-sm text-muted-foreground mt-2 leading-relaxed line-clamp-2">{heroQuest.description}</p>
                    )}
                    {heroQuest.coach_note && (
                      <p className="text-xs text-violet-300/80 mt-2 italic">"{heroQuest.coach_note}"</p>
                    )}
                  </div>

                  {/* Rewards */}
                  <div className="flex items-center gap-4">
                    <div className="flex items-center gap-1.5 bg-amber-900/30 border border-amber-700/30 px-3 py-1.5 rounded-xl">
                      <span className="text-sm">🪙</span>
                      <span className="text-sm font-black text-amber-300">{heroQuest.coin_reward}</span>
                    </div>
                    <div className="flex items-center gap-1.5 bg-violet-900/30 border border-violet-700/30 px-3 py-1.5 rounded-xl">
                      <Zap className="w-3.5 h-3.5 text-violet-400" />
                      <span className="text-sm font-black text-violet-300">{heroQuest.xp_reward} XP</span>
                    </div>
                  </div>

                  {/* CTA */}
                  <button className={`w-full py-4 rounded-2xl font-black text-base text-white flex items-center justify-center gap-2 shadow-lg transition-all active:scale-95 ${heroStyle.btn}`}>
                    <Swords className="w-5 h-5" />
                    Jetzt starten
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </Link>
          </motion.div>
        ) : totalQuests > 0 && allDone ? (
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.08 }}
            className="rounded-3xl border border-emerald-700/30 bg-gradient-to-br from-emerald-950/50 to-emerald-900/20 p-8 text-center space-y-3">
            <motion.div
              animate={{ scale: [1, 1.1, 1] }}
              transition={{ duration: 1.5, repeat: Infinity, ease: "easeInOut" }}
              className="text-5xl"
            >🏆</motion.div>
            <h2 className="text-xl font-black text-foreground">Alle Quests erledigt!</h2>
            <p className="text-sm text-muted-foreground">Du hast heute alles abgeschlossen.</p>
            <Link to="/Quests"
              className="inline-flex items-center gap-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold px-6 py-3 rounded-2xl text-sm mt-2 transition-all">
              Neue Quests generieren <ArrowRight className="w-4 h-4" />
            </Link>
          </motion.div>
        ) : (
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.08 }}>
            <Link to="/Quests" className="block rounded-3xl border border-white/10 bg-card p-6 text-center space-y-3">
              <Swords className="w-8 h-8 text-violet-400 mx-auto" />
              <p className="font-black text-foreground">Quests laden…</p>
              <p className="text-xs text-muted-foreground">Tippen für Quests</p>
            </Link>
          </motion.div>
        )}

        {/* ── SECONDARY QUESTS ── */}
        {secondaryQuests.length > 0 && (
          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.12 }}
            className="space-y-2.5">
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider px-1">Weitere Quests</p>
            {secondaryQuests.map((q, i) => {
              const isCompleted = q.status === "completed";
              const dStyle = DIFF_COLORS[q.difficulty] || DIFF_COLORS.everyday;
              return (
                <Link key={q.id} to="/Quests">
                  <motion.div
                    initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.15 + i * 0.05 }}
                    className={`rounded-2xl border p-4 flex items-center gap-4 transition-all active:scale-[0.99] ${
                      isCompleted ? "opacity-50 bg-card border-white/5" : `bg-gradient-to-r ${dStyle.bg} ${dStyle.border}`
                    }`}
                  >
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center text-lg shrink-0 ${isCompleted ? "bg-white/5" : "bg-white/10"}`}>
                      {isCompleted ? "✓" : (CAT_EMOJI[q.category] || "⭐")}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className={`text-sm font-black text-foreground leading-tight truncate ${isCompleted ? "line-through opacity-60" : ""}`}>
                        {q.title}
                      </p>
                      <div className="flex items-center gap-2 mt-0.5">
                        <span className="text-[10px] text-muted-foreground">⏱ {q.estimated_minutes || "?"} Min</span>
                        <span className="text-[10px] text-amber-400">🪙 {q.coin_reward}</span>
                      </div>
                    </div>
                    {!isCompleted && <ChevronRight className="w-4 h-4 text-muted-foreground shrink-0" />}
                  </motion.div>
                </Link>
              );
            })}
          </motion.div>
        )}

        {/* ── PROGRESS SECTION ── */}
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.18 }}
          className="space-y-3">
          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider px-1">Dein Fortschritt</p>

          {/* Daily progress + Weekly goal side by side */}
          <div className="grid grid-cols-2 gap-3">
            {/* Tagesfortschritt */}
            <div className="bg-card border border-white/10 rounded-2xl p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-muted-foreground">Heute</span>
                <span className="text-xs font-black text-foreground">{completedQuests}/{totalQuests}</span>
              </div>
              {/* Ring */}
              <div className="flex justify-center">
                <div className="relative w-16 h-16">
                  <svg viewBox="0 0 44 44" className="w-full h-full -rotate-90">
                    <circle cx="22" cy="22" r="17" fill="none" strokeWidth="3" stroke="rgba(255,255,255,0.07)" />
                    <circle cx="22" cy="22" r="17" fill="none" strokeWidth="3"
                      strokeDasharray={`${questPct * 1.069} 106.9`}
                      strokeLinecap="round"
                      stroke={allDone ? "#34d399" : "#7c3aed"}
                      style={{ transition: "stroke-dasharray 0.8s ease" }}
                    />
                  </svg>
                  <span className="absolute inset-0 flex items-center justify-center text-xs font-black text-foreground">
                    {questPct}%
                  </span>
                </div>
              </div>
            </div>

            {/* Level + XP */}
            <div className="bg-card border border-white/10 rounded-2xl p-4 space-y-2">
              <div className="flex items-center gap-1.5">
                <Zap className="w-3.5 h-3.5 text-violet-400" />
                <span className="text-xs font-semibold text-muted-foreground">Level {profile?.level || 1}</span>
              </div>
              <p className="text-2xl font-black text-foreground tabular-nums">{currentXP}<span className="text-xs text-muted-foreground font-normal"> XP</span></p>
              <div className="h-1.5 bg-white/8 rounded-full overflow-hidden">
                <motion.div
                  initial={{ width: 0 }} animate={{ width: `${xpPct}%` }}
                  transition={{ duration: 0.9, delay: 0.5 }}
                  className="h-full bg-violet-500 rounded-full"
                />
              </div>
              <p className="text-[10px] text-muted-foreground tabular-nums">Ziel: {xpForLevel} XP</p>
            </div>
          </div>

          {/* Weekly Goal */}
          {weeklyGoal && (
            <div className="bg-card border border-white/10 rounded-2xl p-4">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-1.5">
                  <Target className="w-3.5 h-3.5 text-emerald-400" />
                  <span className="text-xs font-semibold text-muted-foreground">Wochenziel</span>
                </div>
                <Link to="/Stats" className="text-xs text-violet-400 font-semibold flex items-center gap-0.5">
                  Details <ChevronRight className="w-3 h-3" />
                </Link>
              </div>
              <div className="flex items-baseline justify-between mb-2">
                <p className="text-sm font-bold text-foreground leading-tight">{weeklyGoal.title}</p>
                <span className="text-xs font-black text-foreground tabular-nums ml-2 shrink-0">
                  {weeklyGoal.progress || 0}/{weeklyGoal.target}
                </span>
              </div>
              <div className="h-2 bg-white/8 rounded-full overflow-hidden">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${Math.min(100, ((weeklyGoal.progress || 0) / weeklyGoal.target) * 100)}%` }}
                  transition={{ duration: 0.9, delay: 0.6 }}
                  className={`h-full rounded-full ${weeklyGoal.status === "completed" ? "bg-emerald-500" : "bg-violet-500"}`}
                />
              </div>
              {weeklyGoal.coin_reward > 0 && (
                <p className="text-[10px] text-amber-400/80 mt-1.5">🪙 {weeklyGoal.coin_reward} Bonus bei Abschluss</p>
              )}
            </div>
          )}
        </motion.div>

        {/* ── AVATAR ── */}
        <AvatarWidget avatar={myAvatar} profile={profile} />

        {/* ── PROGRESS WORLD ── */}
        <ProgressWorld
          profile={profile}
          todayQuests={todayQuests}
        />

      </div>
    </PullToRefresh>
  );
}