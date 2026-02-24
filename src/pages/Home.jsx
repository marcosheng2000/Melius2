import React, { useState, useEffect } from "react";
import { useNavigate, Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import { RefreshCw, ChevronRight, Sparkles } from "lucide-react";
import { motion } from "framer-motion";
import StatsRow from "@/components/home/StatsRow";
import ChallengeCard from "@/components/challenges/ChallengeCard";
import CompletionModal from "@/components/challenges/CompletionModal";
import moment from "moment";

export default function Home() {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [challenges, setChallenges] = useState([]);
  const [loading, setLoading] = useState(true);
  const [completionTarget, setCompletionTarget] = useState(null);
  const [completing, setCompleting] = useState(false);
  const [rerolling, setRerolling] = useState(false);

  const today = moment().format("YYYY-MM-DD");

  useEffect(() => {
    init();
  }, []);

  const init = async () => {
    setLoading(true);
    const u = await base44.auth.me();
    setUser(u);

    const profiles = await base44.entities.UserProfile.filter({ created_by: u.email });
    if (profiles.length === 0) {
      navigate(createPageUrl("Onboarding"));
      return;
    }

    const prof = profiles[0];
    setProfile(prof);

    // Check streak reset
    if (prof.last_completed_date && prof.last_completed_date !== today) {
      const lastDate = moment(prof.last_completed_date);
      const diff = moment(today).diff(lastDate, "days");
      if (diff > 1 && !prof.streak_shield_available) {
        await base44.entities.UserProfile.update(prof.id, { current_streak: 0 });
        prof.current_streak = 0;
        setProfile({ ...prof });
      }
    }

    // Reset rerolls if new day
    if (prof.reroll_date !== today) {
      await base44.entities.UserProfile.update(prof.id, { rerolls_today: 0, reroll_date: today });
      prof.rerolls_today = 0;
      setProfile({ ...prof });
    }

    // Load or generate challenges
    let todayChallenges = await base44.entities.DailyChallenge.filter({
      user_email: u.email,
      date: today,
    });

    if (todayChallenges.length === 0) {
      todayChallenges = await generateDailyChallenges(u, prof);
    }

    setChallenges(todayChallenges);
    setLoading(false);
  };

  const generateDailyChallenges = async (u, prof) => {
    const templates = await base44.entities.ChallengeTemplate.filter({ active: true });
    if (templates.length === 0) return [];

    const userGoals = prof.goals || [];
    const relevant = templates.filter(t => userGoals.includes(t.category));
    const pool = relevant.length >= 3 ? relevant : templates;

    const shuffled = [...pool].sort(() => Math.random() - 0.5);
    const count = prof.is_premium ? 5 : 3;
    const selected = shuffled.slice(0, Math.min(count, shuffled.length));

    const diffMultiplier = { leicht: 1, mittel: 1.5, schwer: 2 };
    const mult = diffMultiplier[prof.difficulty] || 1;

    const created = [];
    for (const t of selected) {
      const c = await base44.entities.DailyChallenge.create({
        user_email: u.email,
        date: today,
        template_id: t.id,
        title: t.title,
        description: t.description,
        category: t.category,
        estimated_minutes: t.estimated_minutes,
        difficulty: t.difficulty || prof.difficulty,
        coin_reward: Math.round((t.base_coin_reward || 10) * mult),
        xp_reward: Math.round((t.base_xp_reward || 15) * mult),
        status: "pending",
      });
      created.push(c);
    }
    return created;
  };

  const handleComplete = async (note) => {
    if (!completionTarget) return;
    setCompleting(true);

    const ch = completionTarget;
    const streakBonus = Math.min((profile.current_streak || 0) * 0.05, 0.5);
    const boosterBonus = profile.active_booster === "coin_boost" && new Date(profile.booster_expires) > new Date() ? 0.2 : 0;
    const totalCoins = Math.round(ch.coin_reward * (1 + streakBonus + boosterBonus));

    await base44.entities.DailyChallenge.update(ch.id, {
      status: "completed",
      completed_at: new Date().toISOString(),
      note: note || "",
      coin_reward: totalCoins,
    });

    const allToday = challenges.map(c => c.id === ch.id ? { ...c, status: "completed" } : c);
    const allCompleted = allToday.every(c => c.status === "completed");

    const newStreak = (profile.last_completed_date === today)
      ? profile.current_streak
      : (profile.current_streak || 0) + 1;

    await base44.entities.UserProfile.update(profile.id, {
      coin_balance: (profile.coin_balance || 0) + totalCoins,
      total_xp: (profile.total_xp || 0) + ch.xp_reward,
      current_streak: newStreak,
      best_streak: Math.max(newStreak, profile.best_streak || 0),
      last_completed_date: today,
    });

    await base44.entities.Transaction.create({
      user_email: user.email,
      type: "earn",
      amount: totalCoins,
      reason: `Challenge: ${ch.title}`,
      related_id: ch.id,
    });

    // Update skill progress
    const existingProgress = await base44.entities.SkillProgress.filter({
      user_email: user.email,
      category: ch.category,
    });

    if (existingProgress.length > 0) {
      const sp = existingProgress[0];
      const newXp = (sp.xp || 0) + ch.xp_reward;
      const xpPerLevel = 100;
      const newLevel = Math.floor(newXp / xpPerLevel);
      await base44.entities.SkillProgress.update(sp.id, { xp: newXp, level: newLevel });
    }

    // Check coupon milestones
    if ([7, 30, 60, 100].includes(newStreak)) {
      const coupons = await base44.entities.Coupon.filter({ streak_requirement: newStreak, active: true });
      for (const coupon of coupons) {
        await base44.entities.UserCoupon.create({
          user_email: user.email,
          coupon_id: coupon.id,
          code: coupon.code,
          title: coupon.title,
          description: coupon.description,
          discount_percent: coupon.discount_percent,
          expires_at: coupon.expires_at,
          status: "active",
        });
      }
    }

    setProfile(prev => ({
      ...prev,
      coin_balance: (prev.coin_balance || 0) + totalCoins,
      total_xp: (prev.total_xp || 0) + ch.xp_reward,
      current_streak: newStreak,
      best_streak: Math.max(newStreak, prev.best_streak || 0),
      last_completed_date: today,
    }));

    setChallenges(allToday);
    setCompleting(false);
    setCompletionTarget(null);
  };

  const handleReroll = async () => {
    const maxRerolls = profile.is_premium ? 3 : 2;
    if ((profile.rerolls_today || 0) >= maxRerolls) return;

    setRerolling(true);
    const pending = challenges.filter(c => c.status === "pending");
    if (pending.length === 0) { setRerolling(false); return; }

    const target = pending[Math.floor(Math.random() * pending.length)];
    const templates = await base44.entities.ChallengeTemplate.filter({ active: true });
    const usedIds = challenges.map(c => c.template_id);
    const available = templates.filter(t => !usedIds.includes(t.id));

    if (available.length > 0) {
      const newT = available[Math.floor(Math.random() * available.length)];
      const diffMultiplier = { leicht: 1, mittel: 1.5, schwer: 2 };
      const mult = diffMultiplier[profile.difficulty] || 1;

      await base44.entities.DailyChallenge.update(target.id, {
        template_id: newT.id,
        title: newT.title,
        description: newT.description,
        category: newT.category,
        estimated_minutes: newT.estimated_minutes,
        difficulty: newT.difficulty || profile.difficulty,
        coin_reward: Math.round((newT.base_coin_reward || 10) * mult),
        xp_reward: Math.round((newT.base_xp_reward || 15) * mult),
      });

      setChallenges(prev => prev.map(c => c.id === target.id ? {
        ...c,
        template_id: newT.id,
        title: newT.title,
        description: newT.description,
        category: newT.category,
        estimated_minutes: newT.estimated_minutes,
        coin_reward: Math.round((newT.base_coin_reward || 10) * mult),
        xp_reward: Math.round((newT.base_xp_reward || 15) * mult),
      } : c));
    }

    await base44.entities.UserProfile.update(profile.id, {
      rerolls_today: (profile.rerolls_today || 0) + 1,
    });
    setProfile(prev => ({ ...prev, rerolls_today: (prev.rerolls_today || 0) + 1 }));
    setRerolling(false);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="w-8 h-8 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  const completedCount = challenges.filter(c => c.status === "completed").length;
  const maxRerolls = profile?.is_premium ? 3 : 2;

  return (
    <div className="max-w-lg mx-auto p-4 space-y-6">
      {/* Greeting */}
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
        <h1 className="text-2xl font-bold text-slate-800">
          Hallo, {profile?.display_name || "du"} 👋
        </h1>
        <p className="text-slate-500 mt-1">
          {completedCount === challenges.length && challenges.length > 0
            ? "Alle Challenges erledigt – großartig!"
            : "Heute schon einen kleinen Schritt gemacht?"}
        </p>
      </motion.div>

      {/* Stats */}
      <StatsRow profile={profile} />

      {/* Progress bar */}
      <div className="bg-white rounded-xl p-4 border border-slate-100">
        <div className="flex items-center justify-between mb-2">
          <span className="text-sm font-medium text-slate-600">Tagesfortschritt</span>
          <span className="text-sm font-bold text-indigo-600">{completedCount}/{challenges.length}</span>
        </div>
        <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
          <motion.div
            className="h-full bg-gradient-to-r from-indigo-500 to-violet-500 rounded-full"
            initial={{ width: 0 }}
            animate={{ width: challenges.length > 0 ? `${(completedCount / challenges.length) * 100}%` : "0%" }}
            transition={{ duration: 0.5 }}
          />
        </div>
      </div>

      {/* Challenges */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-semibold text-slate-800">Heutige Challenges</h2>
          <Button
            variant="ghost"
            size="sm"
            onClick={handleReroll}
            disabled={rerolling || (profile?.rerolls_today || 0) >= maxRerolls}
            className="text-slate-500 hover:text-indigo-500"
          >
            <RefreshCw className={`w-4 h-4 mr-1 ${rerolling ? "animate-spin" : ""}`} />
            Reroll ({maxRerolls - (profile?.rerolls_today || 0)})
          </Button>
        </div>
        <div className="space-y-3">
          {challenges.map(ch => (
            <ChallengeCard
              key={ch.id}
              challenge={ch}
              onComplete={() => setCompletionTarget(ch)}
            />
          ))}
          {challenges.length === 0 && (
            <div className="text-center py-12 text-slate-400">
              <Sparkles className="w-10 h-10 mx-auto mb-3 text-slate-300" />
              <p>Keine Challenges verfügbar.</p>
              <p className="text-sm mt-1">Ein Admin muss zuerst Challenge-Vorlagen erstellen.</p>
            </div>
          )}
        </div>
      </div>

      {/* Quick links */}
      <div className="grid grid-cols-2 gap-3">
        <Link to={createPageUrl("Wallet")} className="bg-white rounded-xl p-4 border border-slate-100 hover:border-slate-200 transition-all">
          <p className="text-sm font-medium text-slate-600">Wallet</p>
          <p className="text-xs text-slate-400 mt-1">Coins & Transaktionen</p>
        </Link>
        <Link to={createPageUrl("Coupons")} className="bg-white rounded-xl p-4 border border-slate-100 hover:border-slate-200 transition-all">
          <p className="text-sm font-medium text-slate-600">Coupons</p>
          <p className="text-xs text-slate-400 mt-1">Deine Gutscheine</p>
        </Link>
      </div>

      <CompletionModal
        open={!!completionTarget}
        onClose={() => setCompletionTarget(null)}
        challenge={completionTarget}
        onConfirm={handleComplete}
        loading={completing}
      />
    </div>
  );
}