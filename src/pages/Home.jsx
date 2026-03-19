import React, { useState, useEffect, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { UserProfileRepo, DailyChallengeRepo, ChallengeTemplateRepo } from "@/services/db";
import auth from "@/services/auth";
import { Flame, Coins, Star, Trophy, Sparkles, RefreshCw, Loader2 } from "lucide-react";
import { motion } from "framer-motion";
import moment from "moment";
import "moment/locale/de";
import DailyProgress from "@/components/home/DailyProgress";
import StatPill from "@/components/home/StatPill";
import ExtraTimeSheet from "@/components/home/ExtraTimeSheet";
import ChallengeCard from "@/components/challenges/ChallengeCard";
import TimerModal from "@/components/challenges/TimerModal";
import { generateDailyChallenges, generateExtraChallenges } from "@/lib/challengeGenerator";
import { completeChallenge, startChallenge } from "@/lib/rewardHandler";

moment.locale("de");

const GREETINGS = [
  "Heute ist ein guter Tag für Fortschritt.",
  "Jeder kleine Schritt zählt.",
  "Du bist näher dran, als du denkst.",
  "Starte deinen Tag mit Intention.",
  "Bleib dran – deine beste Version wartet.",
];

const DIFF_SECTIONS = [
  { key: "leicht", label: "Leicht", emoji: "🌱", color: "text-emerald-600" },
  { key: "mittel", label: "Mittel", emoji: "⚡️", color: "text-amber-600" },
  { key: "schwer", label: "Schwer", emoji: "🔥", color: "text-red-500" },
];

export default function Home() {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [challenges, setChallenges] = useState([]);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [activeChallenge, setActiveChallenge] = useState(null);
  const [rerolling, setRerolling] = useState(false);
  const [extraTimeOpen, setExtraTimeOpen] = useState(false);
  const [todayMinutes, setTodayMinutes] = useState(10);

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

    // Streak-Reset: wenn gestern nicht abgeschlossen und kein Shield
    if (prof.last_completed_date && prof.last_completed_date !== today) {
      const diff = moment(today).diff(moment(prof.last_completed_date), "days");
      if (diff > 1 && !prof.streak_shield_available) {
        await base44.entities.UserProfile.update(prof.id, { current_streak: 0 });
        prof.current_streak = 0;
      }
    }

    // Reroll-Zähler täglich zurücksetzen
    if (prof.reroll_date !== today) {
      await base44.entities.UserProfile.update(prof.id, { rerolls_today: 0, reroll_date: today });
      prof.rerolls_today = 0;
    }

    // Heutige Challenges laden oder neu generieren
    let todayChallenges = await base44.entities.DailyChallenge.filter({
      user_email: u.email,
      date: today,
    });

    if (todayChallenges.length === 0) {
      setGenerating(true);
      todayChallenges = await generateDailyChallenges(u, prof, today);
      setGenerating(false);
    }

    setChallenges(todayChallenges);
    setLoading(false);
  };

  // Challenge starten: Status → in_progress, Timer öffnen
  const handleStart = async (challenge) => {
    if (challenge.status === "completed") return;
    await startChallenge(challenge.id);
    setChallenges(prev => prev.map(c =>
      c.id === challenge.id ? { ...c, status: "in_progress" } : c
    ));
    setActiveChallenge({ ...challenge, status: "in_progress" });
  };

  // Timer abgeschlossen: Belohnungen vergeben
  const handleTimerComplete = async () => {
    if (!activeChallenge || !profile) return;
    const ch = activeChallenge;

    const { updatedProfile, coinsEarned } = await completeChallenge({
      challenge: ch,
      profile,
      user,
      today,
    });

    setProfile(updatedProfile);
    setChallenges(prev => prev.map(c =>
      c.id === ch.id ? { ...c, status: "completed", coin_reward: coinsEarned } : c
    ));
    setActiveChallenge(null);
  };

  const handleTimerClose = async () => {
    // Timer abgebrochen: Status zurück auf pending
    if (activeChallenge) {
      await base44.entities.DailyChallenge.update(activeChallenge.id, { status: "pending" });
      setChallenges(prev => prev.map(c =>
        c.id === activeChallenge.id ? { ...c, status: "pending" } : c
      ));
    }
    setActiveChallenge(null);
  };

  // Reroll: eine zufällige pending-Challenge durch Template ersetzen
  const handleReroll = async () => {
    const maxRerolls = profile?.is_premium ? 3 : 2;
    if ((profile?.rerolls_today || 0) >= maxRerolls) return;
    setRerolling(true);

    const pending = challenges.filter(c => c.status === "pending");
    if (!pending.length) { setRerolling(false); return; }

    const target = pending[Math.floor(Math.random() * pending.length)];
    const templates = await base44.entities.ChallengeTemplate.filter({ active: true });
    const usedIds = new Set(challenges.map(c => c.template_id).filter(id => id && id !== "ai_generated"));
    const available = templates.filter(t =>
      !usedIds.has(t.id) && t.difficulty === target.difficulty
    );

    if (available.length > 0) {
      const newT = available[Math.floor(Math.random() * available.length)];
      const mult = { leicht: 1, mittel: 1.5, schwer: 2.2 }[newT.difficulty] || 1;
      const updated = {
        template_id: newT.id,
        title: newT.title,
        description: newT.description,
        category: newT.category,
        estimated_minutes: newT.estimated_minutes,
        difficulty: newT.difficulty,
        coin_reward: Math.round((newT.base_coin_reward || 10) * mult),
        xp_reward: Math.round((newT.base_xp_reward || 15) * mult),
      };
      await base44.entities.DailyChallenge.update(target.id, updated);
      setChallenges(prev => prev.map(c => c.id === target.id ? { ...c, ...updated } : c));
    }

    await base44.entities.UserProfile.update(profile.id, {
      rerolls_today: (profile.rerolls_today || 0) + 1,
    });
    setProfile(p => ({ ...p, rerolls_today: (p.rerolls_today || 0) + 1 }));
    setRerolling(false);
  };

  // Mehr Zeit: Budget erhöhen + Extra-Challenges generieren
  const handleExtraTime = async (extraMinutes) => {
    const newMinutes = todayMinutes + extraMinutes;
    setTodayMinutes(newMinutes);
    setExtraTimeOpen(false);
    await base44.entities.UserProfile.update(profile.id, { daily_minutes: newMinutes });

    const extra = await generateExtraChallenges(user, profile, today, challenges, 2);
    if (extra.length > 0) {
      setChallenges(prev => [...prev, ...extra]);
    }
  };

  // --- Render ---
  if (loading || generating) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[70vh] gap-3">
        <div className="w-8 h-8 border-2 border-violet-500 border-t-transparent rounded-full animate-spin" />
        {generating && (
          <p className="text-sm text-slate-400 animate-pulse">
            ✨ Deine persönlichen Challenges werden erstellt…
          </p>
        )}
      </div>
    );
  }

  const completed = challenges.filter(c => c.status === "completed").length;
  const total = challenges.length;
  const minutesUsed = challenges
    .filter(c => c.status === "completed")
    .reduce((s, c) => s + (c.estimated_minutes || 0), 0);
  const maxRerolls = profile?.is_premium ? 3 : 2;
  const rerollsLeft = maxRerolls - (profile?.rerolls_today || 0);

  const byDiff = {
    leicht: challenges.filter(c => c.difficulty === "leicht"),
    mittel: challenges.filter(c => c.difficulty === "mittel"),
    schwer: challenges.filter(c => c.difficulty === "schwer"),
  };

  return (
    <>
      <div className="max-w-lg mx-auto px-4 pt-5 pb-6 space-y-5">

        {/* Begrüßung */}
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
          <p className="text-xs font-bold text-violet-400 uppercase tracking-widest">
            ⚔ {moment().format("dddd, D. MMMM")}
          </p>
          <h1 className="text-xl font-black text-foreground mt-1 leading-snug">
            {profile?.display_name ? `Willkommen zurück, ${profile.display_name}!` : "Willkommen, Held! ⚔"}
          </h1>
          <p className="text-sm text-slate-500 mt-1">{greeting}</p>
        </motion.div>

        {/* Stats */}
        <motion.div
          initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }}
          className="flex gap-2 overflow-x-auto no-scrollbar"
        >
            <StatPill icon={Coins} value={(profile?.coin_balance || 0).toLocaleString()} label="Gold" color="amber" />
          <StatPill icon={Flame} value={profile?.current_streak || 0} label="Streak" color="orange" />
          <StatPill icon={Star} value={`Lv. ${profile?.level || 1}`} label="Level" color="violet" />
          <StatPill icon={Trophy} value={profile?.best_streak || 0} label="Rekord" color="emerald" />
        </motion.div>

        {/* Fortschritt */}
        <motion.div
          initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}
          className="bg-card rounded-2xl border border-white/5 shadow-sm p-4"
        >
          <DailyProgress
            completed={completed}
            total={total}
            minutesUsed={minutesUsed}
            minutesTotal={todayMinutes}
          />
        </motion.div>

        {/* Mehr Zeit */}
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}>
          <ExtraTimeSheet
            currentMinutes={todayMinutes}
            onConfirm={handleExtraTime}
            open={extraTimeOpen}
            onToggle={() => setExtraTimeOpen(o => !o)}
          />
        </motion.div>

        {/* Challenges Header */}
        <div className="flex items-center justify-between">
          <h2 className="text-base font-black text-foreground">⚔ Tägliche Quests</h2>
          <button
            onClick={handleReroll}
            disabled={rerolling || rerollsLeft <= 0}
            className="flex items-center gap-1.5 text-xs font-medium text-slate-400 hover:text-violet-500 disabled:opacity-40 transition-colors"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${rerolling ? "animate-spin" : ""}`} />
            Austauschen ({rerollsLeft})
          </button>
        </div>

        {/* Challenge-Sektionen */}
        {DIFF_SECTIONS.map(({ key, label, emoji, color }) => {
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
            <p className="text-xs text-slate-300">Bitte erstelle zuerst Challenge-Templates im Admin-Bereich.</p>
          </div>
        )}
      </div>

      {/* Timer Modal */}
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