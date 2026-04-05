import React, { useState, useEffect } from "react";
import { motion } from "framer-motion";
import {
  AreaChart, Area, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer
} from "recharts";
import { Flame, Coins, Zap, Target, Trophy, ArrowLeft } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import auth from "@/services/auth";
import { UserProfileRepo } from "@/services/db";
import AchievementsGrid from "@/components/achievements/AchievementsGrid";
import moment from "moment";
import "moment/locale/de";

moment.locale("de");

const PERIOD_OPTIONS = [
  { key: "week", label: "Woche" },
  { key: "month", label: "Monat" },
];

function buildWeeklyData(challenges, transactions) {
  const weeks = [];
  for (let i = 6; i >= 0; i--) {
    const weekStart = moment().subtract(i, "weeks").startOf("isoWeek");
    const weekEnd = moment(weekStart).endOf("isoWeek");
    const label = weekStart.format("D. MMM");

    const completed = challenges.filter(c =>
      c.status === "completed" && moment(c.completed_at || c.updated_date).isBetween(weekStart, weekEnd, null, "[]")
    ).length;

    const xpGained = challenges.filter(c =>
      c.status === "completed" && moment(c.completed_at || c.updated_date).isBetween(weekStart, weekEnd, null, "[]")
    ).reduce((sum, c) => sum + (c.xp_reward || 0), 0);

    const coinsEarned = transactions.filter(t =>
      t.type === "earn" && moment(t.created_date).isBetween(weekStart, weekEnd, null, "[]")
    ).reduce((sum, t) => sum + (t.amount || 0), 0);

    weeks.push({ label, completed, xp: xpGained, coins: coinsEarned });
  }
  return weeks;
}

function buildMonthlyData(challenges, transactions) {
  const months = [];
  for (let i = 5; i >= 0; i--) {
    const monthStart = moment().subtract(i, "months").startOf("month");
    const monthEnd = moment(monthStart).endOf("month");
    const label = monthStart.format("MMM");

    const completed = challenges.filter(c =>
      c.status === "completed" && moment(c.completed_at || c.updated_date).isBetween(monthStart, monthEnd, null, "[]")
    ).length;

    const xpGained = challenges.filter(c =>
      c.status === "completed" && moment(c.completed_at || c.updated_date).isBetween(monthStart, monthEnd, null, "[]")
    ).reduce((sum, c) => sum + (c.xp_reward || 0), 0);

    const coinsEarned = transactions.filter(t =>
      t.type === "earn" && moment(t.created_date).isBetween(monthStart, monthEnd, null, "[]")
    ).reduce((sum, t) => sum + (t.amount || 0), 0);

    months.push({ label, completed, xp: xpGained, coins: coinsEarned });
  }
  return months;
}

const CustomTooltip = ({ active, payload, label, valueLabel, color }) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-card border border-white/15 rounded-xl px-3 py-2 shadow-xl text-xs">
      <p className="text-muted-foreground mb-1">{label}</p>
      <p className="font-bold" style={{ color }}>{payload[0].value} {valueLabel}</p>
    </div>
  );
};

export default function Stats() {
  const navigate = useNavigate();
  const [period, setPeriod] = useState("week");
  const [challenges, setChallenges] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [profile, setProfile] = useState(null);
  const [achievements, setAchievements] = useState([]);
  const [weeklyGoals, setWeeklyGoals] = useState([]);
  const [loading, setLoading] = useState(true);
  const week = moment().format("GGGG-[W]WW");

  useEffect(() => { init(); }, []);

  const init = async () => {
    const u = await auth.me();
    const [profiles, chals, txs, ach, wg] = await Promise.all([
      UserProfileRepo.filter({ created_by: u.email }),
      base44.entities.DailyChallenge.filter({ user_email: u.email }, "-created_date", 200),
      base44.entities.Transaction.filter({ user_email: u.email }, "-created_date", 200),
      base44.entities.Achievement.filter({ user_email: u.email }),
      base44.entities.WeeklyGoal.filter({ user_email: u.email, week }),
    ]);
    if (profiles.length > 0) setProfile(profiles[0]);
    setChallenges(chals);
    setTransactions(txs);
    setAchievements(ach);
    setWeeklyGoals(wg);
    setLoading(false);
  };

  const data = period === "week"
    ? buildWeeklyData(challenges, transactions)
    : buildMonthlyData(challenges, transactions);

  const totalCompleted = challenges.filter(c => c.status === "completed").length;
  const totalXP = profile?.total_xp || 0;
  const totalCoins = profile?.coin_balance || 0;
  const currentStreak = profile?.current_streak || 0;

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[70vh]">
        <div className="w-8 h-8 border-2 border-violet-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="max-w-lg mx-auto px-4 pt-5 pb-6 space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3">
        <button
          onClick={() => navigate(-1)}
          aria-label="Zurück"
          className="flex items-center justify-center w-11 h-11 rounded-xl bg-white/5 hover:bg-white/10 transition-colors shrink-0"
        >
          <ArrowLeft className="w-5 h-5 text-foreground" strokeWidth={2.5} />
        </button>
        <div>
          <p className="text-xs font-bold text-violet-400 uppercase tracking-widest">Dein Fortschritt</p>
          <h1 className="text-2xl font-black text-foreground mt-1">Statistiken</h1>
        </div>
      </div>

      {/* Stats Overview */}
      <div className="grid grid-cols-2 gap-3">
        {[
          { label: "Quests abgeschlossen", value: totalCompleted, icon: Target, color: "text-violet-400", bg: "bg-violet-500/10 border-violet-500/20" },
          { label: "Aktueller Streak", value: `${currentStreak} Tage`, icon: Flame, color: "text-orange-400", bg: "bg-orange-500/10 border-orange-500/20" },
          { label: "Gesamt XP", value: totalXP.toLocaleString(), icon: Zap, color: "text-sky-400", bg: "bg-sky-500/10 border-sky-500/20" },
          { label: "Coin-Balance", value: totalCoins.toLocaleString(), icon: Coins, color: "text-amber-400", bg: "bg-amber-500/10 border-amber-500/20" },
        ].map((stat, i) => (
          <motion.div key={stat.label}
            initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.07 }}
            className={`rounded-2xl border p-4 space-y-2 ${stat.bg}`}>
            <stat.icon className={`w-5 h-5 ${stat.color}`} />
            <p className="text-xl font-black text-foreground tabular-nums">{stat.value}</p>
            <p className="text-[12px] text-muted-foreground leading-tight">{stat.label}</p>
          </motion.div>
        ))}
      </div>

      {/* Period Toggle */}
      <div className="flex bg-card border border-white/10 rounded-2xl p-1 gap-1">
        {PERIOD_OPTIONS.map(o => (
          <button key={o.key} onClick={() => setPeriod(o.key)}
            className={`flex-1 py-2 rounded-xl text-sm font-bold transition-all ${period === o.key ? "bg-violet-600 text-white" : "text-muted-foreground hover:text-foreground"}`}>
            {o.label}
          </button>
        ))}
      </div>

      {/* Chart: Abgeschlossene Quests */}
      <div className="bg-card border border-white/10 rounded-2xl p-4 space-y-3">
        <div className="flex items-center gap-2">
          <Target className="w-4 h-4 text-violet-400" />
          <p className="text-sm font-black text-foreground">Abgeschlossene Quests</p>
        </div>
        <ResponsiveContainer width="100%" height={160}>
          <BarChart data={data} margin={{ top: 4, right: 4, left: -28, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" />
            <XAxis dataKey="label" tick={{ fontSize: 10, fill: "#64748b" }} axisLine={false} tickLine={false} />
            <YAxis tick={{ fontSize: 10, fill: "#64748b" }} axisLine={false} tickLine={false} allowDecimals={false} />
            <Tooltip content={<CustomTooltip valueLabel="Quests" color="#a78bfa" />} cursor={{ fill: "rgba(139,92,246,0.06)" }} />
            <Bar dataKey="completed" fill="#7c3aed" radius={[6, 6, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Chart: XP-Wachstum */}
      <div className="bg-card border border-white/10 rounded-2xl p-4 space-y-3">
        <div className="flex items-center gap-2">
          <Zap className="w-4 h-4 text-sky-400" />
          <p className="text-sm font-black text-foreground">XP-Wachstum</p>
        </div>
        <ResponsiveContainer width="100%" height={160}>
          <AreaChart data={data} margin={{ top: 4, right: 4, left: -28, bottom: 0 }}>
            <defs>
              <linearGradient id="xpGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#38bdf8" stopOpacity={0.3} />
                <stop offset="95%" stopColor="#38bdf8" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" />
            <XAxis dataKey="label" tick={{ fontSize: 10, fill: "#64748b" }} axisLine={false} tickLine={false} />
            <YAxis tick={{ fontSize: 10, fill: "#64748b" }} axisLine={false} tickLine={false} allowDecimals={false} />
            <Tooltip content={<CustomTooltip valueLabel="XP" color="#38bdf8" />} />
            <Area type="monotone" dataKey="xp" stroke="#38bdf8" strokeWidth={2} fill="url(#xpGrad)" dot={{ fill: "#38bdf8", strokeWidth: 0, r: 3 }} />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      {/* Chart: Coin-Verlauf */}
      <div className="bg-card border border-white/10 rounded-2xl p-4 space-y-3">
        <div className="flex items-center gap-2">
          <Coins className="w-4 h-4 text-amber-400" />
          <p className="text-sm font-black text-foreground">Verdiente Coins</p>
        </div>
        <ResponsiveContainer width="100%" height={160}>
          <AreaChart data={data} margin={{ top: 4, right: 4, left: -28, bottom: 0 }}>
            <defs>
              <linearGradient id="coinsGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#fbbf24" stopOpacity={0.3} />
                <stop offset="95%" stopColor="#fbbf24" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" />
            <XAxis dataKey="label" tick={{ fontSize: 10, fill: "#64748b" }} axisLine={false} tickLine={false} />
            <YAxis tick={{ fontSize: 10, fill: "#64748b" }} axisLine={false} tickLine={false} allowDecimals={false} />
            <Tooltip content={<CustomTooltip valueLabel="Coins" color="#fbbf24" />} />
            <Area type="monotone" dataKey="coins" stroke="#fbbf24" strokeWidth={2} fill="url(#coinsGrad)" dot={{ fill: "#fbbf24", strokeWidth: 0, r: 3 }} />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      {/* Best Streak */}
      <div className="bg-gradient-to-br from-orange-950/60 to-amber-950/40 border border-orange-800/40 rounded-2xl p-4 flex items-center gap-4">
        <div className="w-12 h-12 rounded-2xl bg-orange-500/20 flex items-center justify-center">
          <Flame className="w-6 h-6 text-orange-400" />
        </div>
        <div>
          <p className="text-xs text-muted-foreground">Bester Streak aller Zeiten</p>
          <p className="text-2xl font-black text-orange-300">{profile?.best_streak || 0} <span className="text-base font-semibold">Tage</span></p>
        </div>
      </div>

      {/* Wochenziele */}
      {weeklyGoals.length > 0 && (
        <div className="bg-card border border-white/10 rounded-2xl p-4 space-y-3">
          <div className="flex items-center gap-2">
            <Target className="w-4 h-4 text-violet-400" />
            <p className="text-sm font-black text-foreground">Wochenziele</p>
          </div>
          <div className="space-y-4">
            {weeklyGoals.map((goal, i) => {
              const pct = Math.min(100, Math.round(((goal.progress || 0) / goal.target) * 100));
              const done = goal.status === "completed";
              return (
                <div key={goal.id} className={done ? "opacity-70" : ""}>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="font-bold text-foreground">{done ? "✓ " : ""}{goal.title}</span>
                    <span className="text-muted-foreground">{goal.progress || 0}/{goal.target}</span>
                  </div>
                  <div className="h-2 bg-white/10 rounded-full overflow-hidden">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${pct}%` }}
                      transition={{ duration: 0.7, delay: i * 0.1 }}
                      className={`h-full rounded-full ${done ? "bg-emerald-500" : "bg-violet-500"}`}
                    />
                  </div>
                  <p className="text-[10px] text-muted-foreground mt-1">{goal.description}</p>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Achievements */}
      <div className="bg-card border border-white/10 rounded-2xl p-4">
        <AchievementsGrid unlockedAchievements={achievements} />
      </div>
    </div>
  );
}