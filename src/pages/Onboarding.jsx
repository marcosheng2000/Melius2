import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { base44 } from "@/api/base44Client";
import { UserProfileRepo, TransactionRepo, AvatarRepo } from "@/services/db";
import { analyzeImprovementDirection } from "@/services/ai";
import AvatarCreator from "@/components/avatar/AvatarCreator";
import { motion, AnimatePresence } from "framer-motion";
import {
  Dumbbell, Heart, Apple, Moon, BookOpen, GraduationCap, Briefcase,
  Target, Clock, BookMarked, Palette, Brain, Flower2, Users, Shield,
  Sword, LayoutGrid, Wallet, Star, Compass,
  ChevronRight, ChevronLeft, Check, Flame, Sparkles, Loader2
} from "lucide-react";

const ALL_CATEGORIES = [
  { id: "fitness", label: "Fitness", emoji: "💪" },
  { id: "gesundheit", label: "Gesundheit", emoji: "❤️" },
  { id: "ernaehrung", label: "Ernährung", emoji: "🥗" },
  { id: "schlaf", label: "Schlaf", emoji: "🌙" },
  { id: "lernen", label: "Lernen", emoji: "📚" },
  { id: "schule", label: "Schule / Uni", emoji: "🎓" },
  { id: "produktivitaet", label: "Produktivität", emoji: "⚡" },
  { id: "fokus", label: "Fokus", emoji: "🎯" },
  { id: "zeitmanagement", label: "Zeitmanagement", emoji: "⏰" },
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
  { id: "persoenliche_ziele", label: "Pers. Ziele", emoji: "🧭" },
];

const timeOptions = [
  { val: 5, label: "5 Min", desc: "Micro-Habits" },
  { val: 10, label: "10 Min", desc: "Entspannt" },
  { val: 20, label: "20 Min", desc: "Ausgewogen" },
  { val: 30, label: "30 Min", desc: "Ambitioniert" },
];

const diffOptions = [
  { id: "leicht", label: "Sanft starten", desc: "Kleine Aufgaben, leichter Einstieg", emoji: "🌱" },
  { id: "mittel", label: "Ausgeglichen", desc: "Eine gute Balance aus Leicht und Herausfordernd", emoji: "⚡" },
  { id: "schwer", label: "Volle Kraft", desc: "Anspruchsvolle Aufgaben, größte Belohnungen", emoji: "🔥" },
];

// ─── Steps ────────────────────────────────────────────────────────────────────

function StepName({ data, setData }) {
  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-black text-foreground">Wie heißt du?</h1>
        <p className="text-muted-foreground text-sm mt-2">Nur dein Vorname reicht.</p>
      </div>
      <input
        type="text"
        value={data.display_name}
        onChange={e => setData(d => ({ ...d, display_name: e.target.value }))}
        placeholder="Dein Vorname"
        className="w-full px-4 py-4 rounded-2xl border border-white/10 bg-card text-foreground text-lg font-semibold focus:outline-none focus:ring-2 focus:ring-violet-500 transition-all placeholder:text-muted-foreground/50"
        autoFocus
      />
    </div>
  );
}

function StepCategories({ data, setData }) {
  const toggle = (id) => {
    setData(d => ({
      ...d,
      goals: d.goals.includes(id) ? d.goals.filter(x => x !== id) : [...d.goals, id]
    }));
  };
  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-black text-foreground">Was interessiert dich?</h1>
        <p className="text-muted-foreground text-sm mt-2">
          {data.goals.length === 0 ? "Wähle mindestens einen Bereich." : `${data.goals.length} gewählt`}
        </p>
      </div>
      <div className="grid grid-cols-2 gap-2">
        {ALL_CATEGORIES.map(cat => {
          const sel = data.goals.includes(cat.id);
          return (
            <button
              key={cat.id}
              onClick={() => toggle(cat.id)}
              className={`flex items-center gap-2.5 p-3 rounded-2xl border-2 transition-all text-left ${
                sel ? "border-violet-500 bg-violet-950/40" : "border-white/8 bg-card"
              }`}
            >
              <span className="text-lg">{cat.emoji}</span>
              <span className={`text-xs font-semibold leading-snug ${sel ? "text-violet-300" : "text-foreground"}`}>
                {cat.label}
              </span>
              {sel && (
                <div className="ml-auto w-4 h-4 rounded-full bg-violet-500 flex items-center justify-center shrink-0">
                  <Check className="w-2.5 h-2.5 text-white" strokeWidth={3} />
                </div>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function StepTime({ data, setData }) {
  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-black text-foreground">Wie viel Zeit hast du?</h1>
        <p className="text-muted-foreground text-sm mt-2">Auch 5 Minuten am Tag machen einen Unterschied.</p>
      </div>
      <div className="grid grid-cols-2 gap-3">
        {timeOptions.map(t => (
          <button
            key={t.val}
            onClick={() => setData(d => ({ ...d, daily_minutes: t.val }))}
            className={`p-5 rounded-2xl border-2 flex flex-col items-start gap-1.5 transition-all ${
              data.daily_minutes === t.val ? "border-violet-500 bg-violet-950/40" : "border-white/8 bg-card"
            }`}
          >
            <span className={`text-xl font-black ${data.daily_minutes === t.val ? "text-violet-300" : "text-foreground"}`}>{t.label}</span>
            <span className="text-xs text-muted-foreground">{t.desc}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

function StepDifficulty({ data, setData }) {
  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-black text-foreground">Dein Startniveau?</h1>
        <p className="text-muted-foreground text-sm mt-2">Keine Sorge — du kannst das jederzeit ändern.</p>
      </div>
      <div className="space-y-3">
        {diffOptions.map(d => (
          <button
            key={d.id}
            onClick={() => setData(prev => ({ ...prev, difficulty: d.id }))}
            className={`w-full p-4 rounded-2xl border-2 flex items-center gap-4 text-left transition-all ${
              data.difficulty === d.id ? "border-violet-500 bg-violet-950/40" : "border-white/8 bg-card"
            }`}
          >
            <span className="text-2xl w-8">{d.emoji}</span>
            <div className="flex-1">
              <p className="font-semibold text-foreground text-sm">{d.label}</p>
              <p className="text-xs text-muted-foreground mt-0.5 leading-snug">{d.desc}</p>
            </div>
            {data.difficulty === d.id && (
              <div className="w-5 h-5 rounded-full bg-violet-500 flex items-center justify-center shrink-0">
                <Check className="w-3 h-3 text-white" strokeWidth={3} />
              </div>
            )}
          </button>
        ))}
      </div>
    </div>
  );
}

function StepPersonalGoals({ data, setData }) {
  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-black text-foreground">Deine persönlichen Ziele?</h1>
        <p className="text-muted-foreground text-sm mt-2">
          Was möchtest du erreichen? Was hält dich zurück? Je mehr du schreibst, desto besser werden deine Quests. <span className="text-violet-400">(optional)</span>
        </p>
      </div>
      <textarea
        value={data.personal_text || ""}
        onChange={e => setData(d => ({ ...d, personal_text: e.target.value }))}
        placeholder="z.B. Ich möchte mehr Sport machen, aber mir fehlt die Motivation. Ich bin Student und lerne für Prüfungen..."
        rows={6}
        className="w-full px-4 py-4 rounded-2xl border border-white/10 bg-card text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-violet-500 transition-all placeholder:text-muted-foreground/50 resize-none leading-relaxed"
      />
      <div className="flex items-start gap-3 bg-violet-950/30 border border-violet-700/30 rounded-2xl p-3">
        <Sparkles className="w-4 h-4 text-violet-400 shrink-0 mt-0.5" />
        <p className="text-xs text-violet-300 leading-relaxed">
          Die KI analysiert deine Eingabe einmalig, um dir wirklich passende Quests zu erstellen.
        </p>
      </div>
    </div>
  );
}

// ─── Main ─────────────────────────────────────────────────────────────────────

export default function Onboarding() {
  const navigate = useNavigate();
  const [step, setStep] = useState(0);
  const [user, setUser] = useState(null);
  const [data, setData] = useState({
    display_name: "",
    goals: [],
    daily_minutes: 10,
    difficulty: "mittel",
  });
  const [saving, setSaving] = useState(false);
  const [dir, setDir] = useState(1);

  useEffect(() => {
    base44.auth.me().then(u => {
      setUser(u);
      setData(d => ({ ...d, display_name: u.full_name?.split(" ")[0] || "" }));
    });
  }, []);

  const steps = [
    { content: <StepName data={data} setData={setData} />, valid: data.display_name.trim().length > 0 },
    { content: <StepCategories data={data} setData={setData} />, valid: data.goals.length > 0 },
    { content: <StepTime data={data} setData={setData} />, valid: true },
    { content: <StepDifficulty data={data} setData={setData} />, valid: true },
    { content: <StepPersonalGoals data={data} setData={setData} />, valid: true },
    {
      content: (
        <AvatarCreator
          onComplete={(av) => {
            setData(d => ({ ...d, _avatar: av }));
            // Jump directly to finish
            setSaving(true);
            handleFinishWithAvatar(av);
          }}
        />
      ),
      valid: true,
      isAvatarStep: true,
    },
  ];

  const go = (direction) => {
    setDir(direction);
    setStep(s => s + direction);
  };

  const handleFinishWithAvatar = async (avatarData) => {
    const generatedId = data.display_name.toLowerCase().replace(/\s+/g, "") + Math.floor(1000 + Math.random() * 9000);
    let ai_analysis = null;
    if (data.personal_text?.trim()) {
      ai_analysis = await analyzeImprovementDirection(data.personal_text, data.goals);
    }
    const profile = await UserProfileRepo.create({
      display_name: data.display_name,
      user_id: generatedId,
      goals: data.goals,
      daily_minutes: data.daily_minutes,
      difficulty: data.difficulty,
      personal_text: data.personal_text || "",
      ai_analysis: ai_analysis || {},
      onboarding_complete: true,
      coin_balance: 50,
      current_streak: 0,
      best_streak: 0,
      level: 1,
      total_xp: 0,
    });
    await Promise.all([
      AvatarRepo.create({ ...avatarData, user_email: user.email, level: 1, total_xp: 0, evolution_stage: 1 }),
      TransactionRepo.create({ user_email: user.email, type: "earn", amount: 50, reason: "Willkommensbonus" }),
    ]);
    navigate(createPageUrl("Home"));
  };

  const handleFinish = async () => {
    setSaving(true);
    // If last real step → go to avatar step
    go(1);
    setSaving(false);
    return;

    // (unreachable – kept for reference)
    const generatedId = data.display_name.toLowerCase().replace(/\s+/g, "") + Math.floor(1000 + Math.random() * 9000);

    // KI-Analyse via services/ai.js → OpenAI (niemals Base44-LLM)
    let ai_analysis = null;
    if (data.personal_text?.trim()) {
      ai_analysis = await analyzeImprovementDirection(data.personal_text, data.goals);
    }

    await UserProfileRepo.create({
      display_name: data.display_name,
      user_id: generatedId,
      goals: data.goals,
      daily_minutes: data.daily_minutes,
      difficulty: data.difficulty,
      personal_text: data.personal_text || "",
      ai_analysis: ai_analysis || {},
      onboarding_complete: true,
      coin_balance: 50,
      current_streak: 0,
      best_streak: 0,
      level: 1,
      total_xp: 0,
    });
    await TransactionRepo.create({
      user_email: user.email,
      type: "earn",
      amount: 50,
      reason: "Willkommensbonus",
    });
    navigate(createPageUrl("Home"));
  };

  const currentStep = steps[step];
  const isAvatarStep = steps[step]?.isAvatarStep;
  const isLast = step === steps.length - 1;

  return (
    <div className="min-h-screen flex flex-col bg-background">

      {/* Progress */}
      <div className="pt-12 px-6 max-w-md mx-auto w-full">
        <div className="flex gap-1.5">
          {steps.map((_, i) => (
            <div
              key={i}
              className={`h-1 flex-1 rounded-full transition-all duration-400 ${
                i <= step ? "bg-violet-500" : "bg-white/15"
              }`}
            />
          ))}
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 flex flex-col px-6 pt-8 pb-6 max-w-md mx-auto w-full overflow-y-auto">
        <AnimatePresence mode="wait">
          <motion.div
            key={step}
            initial={{ opacity: 0, x: dir * 24 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -dir * 24 }}
            transition={{ duration: 0.2, ease: "easeOut" }}
            className="flex-1"
          >
            {currentStep.content}
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Navigation */}
      <div className="px-6 pb-10 max-w-md mx-auto w-full space-y-2.5 shrink-0">
        {!isAvatarStep && (
          <button
            disabled={!currentStep.valid || saving}
            onClick={() => isLast ? handleFinish() : go(1)}
            className="w-full py-4 rounded-2xl text-base font-bold flex items-center justify-center gap-2
              bg-violet-600 text-white disabled:opacity-40 hover:bg-violet-500 active:scale-[0.98] transition-all"
          >
            {saving ? (
              <><Loader2 className="w-4 h-4 animate-spin" /> Wird eingerichtet…</>
            ) : isLast ? (
              <><Flame className="w-4 h-4" /> App starten</>
            ) : (
              <>Weiter <ChevronRight className="w-4 h-4" /></>
            )}
          </button>
        )}
        {step > 0 && (
          <button
            onClick={() => go(-1)}
            className="w-full py-3 rounded-2xl text-sm font-medium text-muted-foreground hover:text-foreground transition-colors flex items-center justify-center gap-1"
          >
            <ChevronLeft className="w-4 h-4" /> Zurück
          </button>
        )}
      </div>
    </div>
  );
}