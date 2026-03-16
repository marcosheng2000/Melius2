import React, { useState, useEffect, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { base44 } from "@/api/base44Client";
import { Flame, Coins, Star, Trophy, Sparkles, RefreshCw } from "lucide-react";
import { motion } from "framer-motion";
import moment from "moment";
import "moment/locale/de";
import DailyProgress from "@/components/home/DailyProgress";
import StatPill from "@/components/home/StatPill";
import ExtraTimeSheet from "@/components/home/ExtraTimeSheet";
import ChallengeCard from "@/components/challenges/ChallengeCard";
import TimerModal from "@/components/challenges/TimerModal";

moment.locale("de");

const GREETINGS = [
  "Heute ist ein guter Tag für Fortschritt.",
  "Jeder kleine Schritt zählt.",
  "Du bist näher dran, als du denkst.",
  "Starte deinen Tag mit Intention.",
  "Bleib dran – deine beste Version wartet.",
];

export default function Home() {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [challenges, setChallenges] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeChallenge, setActiveChallenge] = useState(null);
  const [rerolling, setRerolling] = useState(false);
  const [extraTimeOpen, setExtraTimeOpen] = useState(false);
  const [todayMinutes, setTodayMinutes] = useState(null);

  const today = moment().format("YYYY-MM-DD");
  const greeting = useMemo(() => GREETINGS[new Date().getDay() % GREETINGS.length], []);

  useEffect(() => { init(); }, []);

  const init = async () => {
    const u = await base44.auth.me();
    setUser(u);

    const profiles = await base44.entities.UserProfile.filter({ created_by: u.email });
    if (!profiles.length) { navigate(createPageUrl("Onboarding")); return; }

    const prof = profiles[0];
    setProfile(prof);
    setTodayMinutes(prof.daily_minutes || 10);

    // Streak reset check
    if (prof.last_completed_date && prof.last_completed_date !== today) {
      const diff = moment(today).diff(moment(prof.last_completed_date), "days");
      if (diff > 1 && !prof.streak_shield_available) {
        await base44.entities.UserProfile.update(prof.id, { current_streak: 0 });
        prof.current_streak = 0;
      }
    }

    // Reroll date reset
    if (prof.reroll_date !== today) {
      await base44.entities.UserProfile.update(prof.id, { rerolls_today: 0, reroll_date: today });
      prof.rerolls_today = 0;
    }

    let todayChallenges = await base44.entities.DailyChallenge.filter({ user_email: u.email, date: today });

    if (todayChallenges.length === 0) {
      todayChallenges = await generateChallenges(u, prof, prof.daily_minutes || 10);
    }

    setChallenges(todayChallenges);
    setLoading(false);
  };

  const generateChallenges = async (u, prof, minutes) => {
    const templates = await base44.entities.ChallengeTemplate.filter({ active: true });

    // Build AI-personalized challenges if profile has personal_text and ai_analysis
    const hasAiData = prof.personal_text && prof.ai_analysis?.challenge_typen?.length > 0;

    if (hasAiData && templates.length < 6) {
      // Pure AI generation
      return await generateAiChallenges(u, prof);
    }

    if (hasAiData && templates.length >= 6) {
      // Hybrid: mix templates with AI-generated ones
      return await generateHybridChallenges(u, prof, templates);
    }

    // Fallback: template-only generation
    return await generateFromTemplates(u, prof, templates);
  };

  const generateFromTemplates = async (u, prof, templates) => {
    if (!templates.length) return [];
    const goals = prof.goals || [];
    const relevant = templates.filter(t => goals.includes(t.category));
    const pool = relevant.length >= 6 ? relevant : templates;

    const byDiff = { leicht: [], mittel: [], schwer: [] };
    pool.forEach(t => {
      if (byDiff[t.difficulty]) byDiff[t.difficulty].push(t);
      else byDiff.mittel.push(t);
    });

    const pick = (arr, n) => [...arr].sort(() => Math.random() - 0.5).slice(0, n);
    const selected = [
      ...pick(byDiff.leicht, 3),
      ...pick(byDiff.mittel, 3),
      ...pick(byDiff.schwer, 3),
    ];

    const diffMult = { leicht: 1, mittel: 1.5, schwer: 2.2 };
    const created = [];
    for (const t of selected) {
      const mult = diffMult[t.difficulty] || 1;
      const c = await base44.entities.DailyChallenge.create({
        user_email: u.email, date: today,
        template_id: t.id, title: t.title, description: t.description,
        category: t.category, estimated_minutes: t.estimated_minutes,
        difficulty: t.difficulty,
        coin_reward: Math.round((t.base_coin_reward || 10) * mult),
        xp_reward: Math.round((t.base_xp_reward || 15) * mult),
        status: "pending",
      });
      created.push(c);
    }
    return created;
  };

  const generateAiChallenges = async (u, prof) => {
    const analysis = prof.ai_analysis;
    const goals = prof.goals || [];
    const result = await base44.integrations.Core.InvokeLLM({
      prompt: `Du bist ein Persönlichkeits-Coach und erstellst tägliche Mini-Challenges auf Deutsch.

Nutzerprofil:
- Gewählte Bereiche: ${goals.join(", ")}
- Persönlicher Text: "${prof.personal_text}"
- Erkannte Ziele: ${analysis?.nutzerziele?.join(", ") || ""}
- Erkannte Probleme: ${analysis?.probleme?.join(", ") || ""}
- Präferierte Schwierigkeit: ${prof.difficulty || "mittel"}

Erstelle genau 9 Challenges: 3 leichte (leicht), 3 mittlere (mittel), 3 schwere (schwer).
Jede Challenge soll konkret, alltagsnah und direkt auf die Ziele des Nutzers zugeschnitten sein.
Leichte Challenges: 2-5 Minuten. Mittlere: 5-15 Minuten. Schwere: 15-30 Minuten.`,
      response_json_schema: {
        type: "object",
        properties: {
          challenges: {
            type: "array",
            items: {
              type: "object",
              properties: {
                title: { type: "string" },
                description: { type: "string" },
                category: { type: "string" },
                difficulty: { type: "string", enum: ["leicht", "mittel", "schwer"] },
                estimated_minutes: { type: "number" },
                coin_reward: { type: "number" },
                xp_reward: { type: "number" }
              }
            }
          }
        }
      }
    });

    const diffMult = { leicht: 1, mittel: 1.5, schwer: 2.2 };
    const created = [];
    for (const ch of (result?.challenges || [])) {
      const mult = diffMult[ch.difficulty] || 1;
      const c = await base44.entities.DailyChallenge.create({
        user_email: u.email, date: today,
        template_id: "ai_generated",
        title: ch.title, description: ch.description,
        category: ch.category || goals[0] || "produktivitaet",
        estimated_minutes: ch.estimated_minutes || 10,
        difficulty: ch.difficulty,
        coin_reward: Math.round((ch.coin_reward || 10) * mult),
        xp_reward: Math.round((ch.xp_reward || 15) * mult),
        status: "pending",
      });
      created.push(c);
    }
    return created;
  };

  const generateHybridChallenges = async (u, prof, templates) => {
    // Use 2 AI-generated + 1 template per difficulty bucket
    const analysis = prof.ai_analysis;
    const goals = prof.goals || [];

    const result = await base44.integrations.Core.InvokeLLM({
      prompt: `Du bist ein Persönlichkeits-Coach. Erstelle 6 personalisierte Mini-Challenges auf Deutsch.

Nutzerprofil:
- Bereiche: ${goals.join(", ")}
- Ziele: ${analysis?.nutzerziele?.join(", ") || ""}
- Probleme: ${analysis?.probleme?.join(", ") || ""}
- Persönlicher Text: "${prof.personal_text?.slice(0, 300)}"
- Schwierigkeit: ${prof.difficulty || "mittel"}

Erstelle genau 2 leichte, 2 mittlere, 2 schwere Challenges. Konkret und alltagsnah.`,
      response_json_schema: {
        type: "object",
        properties: {
          challenges: {
            type: "array",
            items: {
              type: "object",
              properties: {
                title: { type: "string" },
                description: { type: "string" },
                category: { type: "string" },
                difficulty: { type: "string", enum: ["leicht", "mittel", "schwer"] },
                estimated_minutes: { type: "number" },
                coin_reward: { type: "number" },
                xp_reward: { type: "number" }
              }
            }
          }
        }
      }
    });

    const aiChallenges = result?.challenges || [];

    // Fill remaining with templates
    const relevant = templates.filter(t => goals.includes(t.category));
    const pool = relevant.length >= 3 ? relevant : templates;
    const byDiff = { leicht: [], mittel: [], schwer: [] };
    pool.forEach(t => { if (byDiff[t.difficulty]) byDiff[t.difficulty].push(t); });

    const pick = (arr, n) => [...arr].sort(() => Math.random() - 0.5).slice(0, n);
    const templateSelected = [
      ...pick(byDiff.leicht, 1),
      ...pick(byDiff.mittel, 1),
      ...pick(byDiff.schwer, 1),
    ];

    const diffMult = { leicht: 1, mittel: 1.5, schwer: 2.2 };
    const created = [];

    for (const ch of aiChallenges) {
      const mult = diffMult[ch.difficulty] || 1;
      const c = await base44.entities.DailyChallenge.create({
        user_email: u.email, date: today,
        template_id: "ai_generated",
        title: ch.title, description: ch.description,
        category: ch.category || goals[0] || "produktivitaet",
        estimated_minutes: ch.estimated_minutes || 10,
        difficulty: ch.difficulty,
        coin_reward: Math.round((ch.coin_reward || 10) * mult),
        xp_reward: Math.round((ch.xp_reward || 15) * mult),
        status: "pending",
      });
      created.push(c);
    }

    for (const t of templateSelected) {
      const mult = diffMult[t.difficulty] || 1;
      const c = await base44.entities.DailyChallenge.create({
        user_email: u.email, date: today,
        template_id: t.id, title: t.title, description: t.description,
        category: t.category, estimated_minutes: t.estimated_minutes,
        difficulty: t.difficulty,
        coin_reward: Math.round((t.base_coin_reward || 10) * mult),
        xp_reward: Math.round((t.base_xp_reward || 15) * mult),
        status: "pending",
      });
      created.push(c);
    }
    return created;
  };

  const handleStart = (challenge) => {
    setActiveChallenge(challenge);
  };

  const handleTimerComplete = async () => {
    if (!activeChallenge || !profile) return;
    const ch = activeChallenge;

    const streakBonus = Math.min((profile.current_streak || 0) * 0.05, 0.5);
    const coins = Math.round(ch.coin_reward * (1 + streakBonus));
    const xp = ch.xp_reward;

    await base44.entities.DailyChallenge.update(ch.id, {
      status: "completed",
      completed_at: new Date().toISOString(),
      coin_reward: coins,
    });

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

    await base44.entities.Transaction.create({
      user_email: user.email,
      type: "earn",
      amount: coins,
      reason: `Challenge: ${ch.title}`,
      related_id: ch.id,
    });

    // Skill progress
    const sp = await base44.entities.SkillProgress.filter({ user_email: user.email, category: ch.category });
    if (sp.length > 0) {
      const newXp = (sp[0].xp || 0) + xp;
      await base44.entities.SkillProgress.update(sp[0].id, { xp: newXp, level: Math.floor(newXp / 100) });
    }

    setProfile(p => ({
      ...p,
      coin_balance: (p.coin_balance || 0) + coins,
      total_xp: (p.total_xp || 0) + xp,
      current_streak: newStreak,
    }));

    setChallenges(prev => prev.map(c => c.id === ch.id ? { ...c, status: "completed", coin_reward: coins } : c));
    setActiveChallenge(null);
  };

  const handleTimerClose = () => {
    setActiveChallenge(null);
  };

  const handleReroll = async () => {
    const maxRerolls = profile?.is_premium ? 3 : 2;
    if ((profile?.rerolls_today || 0) >= maxRerolls) return;
    setRerolling(true);

    const pending = challenges.filter(c => c.status === "pending");
    if (!pending.length) { setRerolling(false); return; }

    const target = pending[Math.floor(Math.random() * pending.length)];
    const templates = await base44.entities.ChallengeTemplate.filter({ active: true });
    const usedIds = challenges.map(c => c.template_id);
    const available = templates.filter(t => !usedIds.includes(t.id) && t.difficulty === target.difficulty);

    if (available.length > 0) {
      const newT = available[Math.floor(Math.random() * available.length)];
      const diffMult = { leicht: 1, mittel: 1.5, schwer: 2.2 };
      const mult = diffMult[newT.difficulty] || 1;

      await base44.entities.DailyChallenge.update(target.id, {
        template_id: newT.id,
        title: newT.title,
        description: newT.description,
        category: newT.category,
        estimated_minutes: newT.estimated_minutes,
        difficulty: newT.difficulty,
        coin_reward: Math.round((newT.base_coin_reward || 10) * mult),
        xp_reward: Math.round((newT.base_xp_reward || 15) * mult),
      });

      setChallenges(prev => prev.map(c => c.id === target.id ? {
        ...c, template_id: newT.id, title: newT.title, description: newT.description,
        category: newT.category, estimated_minutes: newT.estimated_minutes,
        coin_reward: Math.round((newT.base_coin_reward || 10) * mult),
        xp_reward: Math.round((newT.base_xp_reward || 15) * mult),
      } : c));
    }

    await base44.entities.UserProfile.update(profile.id, { rerolls_today: (profile.rerolls_today || 0) + 1 });
    setProfile(p => ({ ...p, rerolls_today: (p.rerolls_today || 0) + 1 }));
    setRerolling(false);
  };

  const handleExtraTime = async (extraMinutes) => {
    const newMinutes = todayMinutes + extraMinutes;
    setTodayMinutes(newMinutes);
    setExtraTimeOpen(false);
    await base44.entities.UserProfile.update(profile.id, { daily_minutes: newMinutes });

    // Generate extra challenges if under capacity
    const totalMinutes = challenges.reduce((s, c) => s + (c.estimated_minutes || 0), 0);
    if (totalMinutes < newMinutes) {
      const extra = await generateChallenges(user, { ...profile, daily_minutes: extraMinutes, goals: profile.goals }, extraMinutes);
      const uniqueExtra = extra.filter(e => !challenges.some(c => c.template_id === e.template_id));
      setChallenges(prev => [...prev, ...uniqueExtra.slice(0, 2)]);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[70vh]">
        <div className="w-8 h-8 border-2 border-violet-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  const completed = challenges.filter(c => c.status === "completed").length;
  const total = challenges.length;
  const minutesUsed = challenges.filter(c => c.status === "completed").reduce((s, c) => s + (c.estimated_minutes || 0), 0);
  const maxRerolls = profile?.is_premium ? 3 : 2;
  const rerollsLeft = maxRerolls - (profile?.rerolls_today || 0);

  // Group by difficulty
  const byDiff = {
    leicht: challenges.filter(c => c.difficulty === "leicht"),
    mittel: challenges.filter(c => c.difficulty === "mittel"),
    schwer: challenges.filter(c => c.difficulty === "schwer"),
  };

  const diffSections = [
    { key: "leicht", label: "Leicht", emoji: "🌱", color: "text-emerald-600", barColor: "bg-emerald-400" },
    { key: "mittel", label: "Mittel", emoji: "⚡️", color: "text-amber-600", barColor: "bg-amber-400" },
    { key: "schwer", label: "Schwer", emoji: "🔥", color: "text-red-500", barColor: "bg-red-400" },
  ];

  return (
    <>
      <div className="max-w-lg mx-auto px-4 pt-5 pb-6 space-y-5">

        {/* Header greeting */}
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}>
          <p className="text-xs font-semibold text-violet-400 uppercase tracking-widest">
            {moment().format("dddd, D. MMMM")}
          </p>
          <h1 className="text-xl font-bold text-slate-800 mt-1 leading-snug">
            {profile?.display_name ? `Hallo, ${profile.display_name} 👋` : "Guten Tag 👋"}
          </h1>
          <p className="text-sm text-slate-400 mt-1">{greeting}</p>
        </motion.div>

        {/* Stats row */}
        <motion.div
          initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }}
          className="flex gap-2 overflow-x-auto no-scrollbar"
        >
          <StatPill icon={Coins} value={(profile?.coin_balance || 0).toLocaleString()} label="Coins" color="amber" />
          <StatPill icon={Flame} value={profile?.current_streak || 0} label="Streak" color="orange" />
          <StatPill icon={Star} value={`Lv. ${profile?.level || 1}`} label="Level" color="violet" />
          <StatPill icon={Trophy} value={profile?.best_streak || 0} label="Rekord" color="emerald" />
        </motion.div>

        {/* Progress card */}
        <motion.div
          initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}
          className="bg-white rounded-2xl border border-slate-100 shadow-sm p-4"
        >
          <DailyProgress
            completed={completed}
            total={total}
            minutesUsed={minutesUsed}
            minutesTotal={todayMinutes}
          />
        </motion.div>

        {/* Extra time */}
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}>
          <ExtraTimeSheet
            currentMinutes={todayMinutes}
            onConfirm={handleExtraTime}
            open={extraTimeOpen}
            onToggle={() => setExtraTimeOpen(o => !o)}
          />
        </motion.div>

        {/* Reroll row */}
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-slate-800">Heutige Challenges</h2>
          <button
            onClick={handleReroll}
            disabled={rerolling || rerollsLeft <= 0}
            className="flex items-center gap-1.5 text-xs font-medium text-slate-400 hover:text-violet-500 disabled:opacity-40 transition-colors"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${rerolling ? "animate-spin" : ""}`} />
            Austauschen ({rerollsLeft})
          </button>
        </div>

        {/* Challenge sections */}
        {diffSections.map(({ key, label, emoji, color }) => {
          const items = byDiff[key];
          if (!items.length) return null;
          return (
            <div key={key} className="space-y-3">
              <div className="flex items-center gap-2">
                <span className="text-base">{emoji}</span>
                <h3 className={`text-sm font-bold ${color}`}>{label}</h3>
                <div className="flex-1 h-px bg-slate-100" />
                <span className="text-xs text-slate-400">
                  {items.filter(c => c.status === "completed").length}/{items.length}
                </span>
              </div>
              {items.map((ch, i) => (
                <ChallengeCard key={ch.id} challenge={ch} onStart={handleStart} index={i} />
              ))}
            </div>
          );
        })}

        {challenges.length === 0 && (
          <div className="text-center py-16 space-y-2">
            <Sparkles className="w-10 h-10 text-slate-200 mx-auto" />
            <p className="text-sm text-slate-400">Noch keine Challenges verfügbar.</p>
            <p className="text-xs text-slate-300">Ein Admin muss zuerst Vorlagen erstellen.</p>
          </div>
        )}
      </div>

      {/* Timer */}
      {activeChallenge && (
        <TimerModal
          challenge={activeChallenge}
          onComplete={handleTimerComplete}
          onClose={handleTimerClose}
        />
      )}
    </>
  );
}