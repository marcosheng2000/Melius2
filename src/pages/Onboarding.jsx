import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { base44 } from "@/api/base44Client";
import { motion, AnimatePresence } from "framer-motion";
import { Dumbbell, BookOpen, Brain, Briefcase, Users, ChevronRight, ChevronLeft, Clock, Check, Flame } from "lucide-react";

const goals = [
  { id: "fitness", label: "Fitness", desc: "Sport, Bewegung, Gesundheit", icon: Dumbbell, color: "from-rose-400 to-pink-500" },
  { id: "lernen", label: "Lernen", desc: "Sprachen, Wissen, Skills", icon: BookOpen, color: "from-blue-400 to-indigo-500" },
  { id: "achtsamkeit", label: "Achtsamkeit", desc: "Meditation, Ruhe, Mindfulness", icon: Brain, color: "from-teal-400 to-emerald-500" },
  { id: "produktivitaet", label: "Produktivität", desc: "Fokus, Ziele, Effizienz", icon: Briefcase, color: "from-amber-400 to-orange-500" },
  { id: "soziales", label: "Soziales", desc: "Kontakte, Empathie, Gemeinschaft", icon: Users, color: "from-violet-400 to-purple-500" },
];

const timeOptions = [
  { val: 5, label: "5 Min", desc: "Micro-Habits" },
  { val: 10, label: "10 Min", desc: "Entspannt" },
  { val: 20, label: "20 Min", desc: "Ausgewogen" },
  { val: 30, label: "30 Min", desc: "Ambitioniert" },
];

const diffOptions = [
  { id: "leicht", label: "Sanft starten", desc: "Kleine Aufgaben, leichter Einstieg", emoji: "🌱" },
  { id: "mittel", label: "Ausgeglichen", desc: "Gute Balance aus Leicht und Herausforderung", emoji: "⚡️" },
  { id: "schwer", label: "Volle Kraft", desc: "Größte Herausforderungen, beste Belohnungen", emoji: "🔥" },
];

export default function Onboarding() {
  const navigate = useNavigate();
  const [step, setStep] = useState(0);
  const [user, setUser] = useState(null);
  const [data, setData] = useState({ display_name: "", goals: [], daily_minutes: 10, difficulty: "mittel" });
  const [saving, setSaving] = useState(false);
  const [dir, setDir] = useState(1);

  useEffect(() => {
    base44.auth.me().then(u => {
      setUser(u);
      setData(d => ({ ...d, display_name: u.full_name?.split(" ")[0] || "" }));
    });
  }, []);

  const steps = [
    {
      title: "Willkommen 👋",
      sub: "Lass uns deinen persönlichen Plan erstellen. Das dauert nur 1 Minute.",
      content: (
        <div className="space-y-4">
          <label className="block">
            <span className="text-sm font-medium text-slate-600 mb-2 block">Wie soll ich dich nennen?</span>
            <input
              type="text"
              value={data.display_name}
              onChange={e => setData({ ...data, display_name: e.target.value })}
              placeholder="Dein Vorname"
              className="w-full px-4 py-3.5 rounded-2xl border border-slate-200 bg-white text-slate-800 text-base font-medium focus:outline-none focus:ring-2 focus:ring-violet-300 focus:border-transparent transition-all"
            />
          </label>
        </div>
      ),
      valid: data.display_name.trim().length > 0,
    },
    {
      title: "Was möchtest du verbessern?",
      sub: "Wähle ein oder mehrere Bereiche – du kannst es jederzeit ändern.",
      content: (
        <div className="space-y-2.5">
          {goals.map(g => {
            const sel = data.goals.includes(g.id);
            return (
              <button
                key={g.id}
                onClick={() => setData({ ...data, goals: sel ? data.goals.filter(x => x !== g.id) : [...data.goals, g.id] })}
                className={`w-full flex items-center gap-4 p-4 rounded-2xl border-2 transition-all text-left ${
                  sel ? "border-violet-400 bg-violet-50" : "border-slate-100 bg-white hover:border-slate-200"
                }`}
              >
                <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${g.color} flex items-center justify-center shrink-0`}>
                  <g.icon className="w-5 h-5 text-white" strokeWidth={1.75} />
                </div>
                <div className="flex-1">
                  <p className="font-semibold text-slate-800 text-sm">{g.label}</p>
                  <p className="text-xs text-slate-400 mt-0.5">{g.desc}</p>
                </div>
                <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center transition-all ${
                  sel ? "bg-violet-500 border-violet-500" : "border-slate-200"
                }`}>
                  {sel && <Check className="w-3 h-3 text-white" strokeWidth={3} />}
                </div>
              </button>
            );
          })}
        </div>
      ),
      valid: data.goals.length > 0,
    },
    {
      title: "Wie viel Zeit pro Tag?",
      sub: "Auch 5 Minuten täglich machen einen Unterschied.",
      content: (
        <div className="grid grid-cols-2 gap-3">
          {timeOptions.map(t => (
            <button
              key={t.val}
              onClick={() => setData({ ...data, daily_minutes: t.val })}
              className={`p-5 rounded-2xl border-2 flex flex-col items-center gap-2 transition-all ${
                data.daily_minutes === t.val ? "border-violet-400 bg-violet-50" : "border-slate-100 bg-white hover:border-slate-200"
              }`}
            >
              <Clock className={`w-6 h-6 ${data.daily_minutes === t.val ? "text-violet-500" : "text-slate-300"}`} />
              <span className="text-xl font-bold text-slate-800">{t.label}</span>
              <span className="text-xs text-slate-400">{t.desc}</span>
            </button>
          ))}
        </div>
      ),
      valid: true,
    },
    {
      title: "Dein Startniveau?",
      sub: "Keine Sorge – du kannst es jederzeit anpassen.",
      content: (
        <div className="space-y-3">
          {diffOptions.map(d => (
            <button
              key={d.id}
              onClick={() => setData({ ...data, difficulty: d.id })}
              className={`w-full p-4 rounded-2xl border-2 flex items-center gap-4 text-left transition-all ${
                data.difficulty === d.id ? "border-violet-400 bg-violet-50" : "border-slate-100 bg-white hover:border-slate-200"
              }`}
            >
              <span className="text-2xl">{d.emoji}</span>
              <div>
                <p className="font-semibold text-slate-800 text-sm">{d.label}</p>
                <p className="text-xs text-slate-400 mt-0.5">{d.desc}</p>
              </div>
              {data.difficulty === d.id && (
                <div className="ml-auto w-5 h-5 rounded-full bg-violet-500 flex items-center justify-center">
                  <Check className="w-3 h-3 text-white" strokeWidth={3} />
                </div>
              )}
            </button>
          ))}
        </div>
      ),
      valid: true,
    },
  ];

  const currentStep = steps[step];

  const go = (direction) => {
    setDir(direction);
    setStep(s => s + direction);
  };

  const handleFinish = async () => {
    setSaving(true);
    await base44.entities.UserProfile.create({
      ...data,
      onboarding_complete: true,
      coin_balance: 50,
      current_streak: 0,
      best_streak: 0,
      level: 1,
      total_xp: 0,
    });
    await base44.entities.Transaction.create({
      user_email: user.email,
      type: "earn",
      amount: 50,
      reason: "Willkommensbonus 🎉",
    });
    navigate(createPageUrl("Home"));
  };

  return (
    <div className="min-h-screen flex flex-col" style={{ background: "rgb(248 247 255)" }}>
      {/* Progress dots */}
      <div className="pt-12 px-6 flex justify-center gap-2">
        {steps.map((_, i) => (
          <div
            key={i}
            className={`transition-all rounded-full ${
              i === step ? "w-6 h-2 bg-violet-500" : i < step ? "w-2 h-2 bg-violet-300" : "w-2 h-2 bg-slate-200"
            }`}
          />
        ))}
      </div>

      {/* Step content */}
      <div className="flex-1 flex flex-col justify-center px-6 py-8 max-w-md mx-auto w-full">
        <AnimatePresence mode="wait">
          <motion.div
            key={step}
            initial={{ opacity: 0, x: dir * 30 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -dir * 30 }}
            transition={{ duration: 0.22, ease: "easeOut" }}
            className="space-y-6"
          >
            <div>
              <h1 className="text-2xl font-bold text-slate-800">{currentStep.title}</h1>
              <p className="text-slate-400 text-sm mt-2 leading-relaxed">{currentStep.sub}</p>
            </div>
            {currentStep.content}
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Navigation */}
      <div className="px-6 pb-10 max-w-md mx-auto w-full space-y-3">
        <button
          disabled={!currentStep.valid || saving}
          onClick={() => step < steps.length - 1 ? go(1) : handleFinish()}
          className="w-full py-4 rounded-2xl text-base font-semibold transition-all flex items-center justify-center gap-2
            bg-gradient-to-r from-violet-500 to-indigo-600 text-white shadow-sm shadow-violet-200
            disabled:opacity-40 disabled:cursor-not-allowed hover:opacity-90 active:scale-[0.98]"
        >
          {saving ? "Wird vorbereitet..." : step < steps.length - 1 ? (
            <><span>Weiter</span><ChevronRight className="w-4 h-4" /></>
          ) : (
            <><Flame className="w-4 h-4" /><span>App starten</span></>
          )}
        </button>
        {step > 0 && (
          <button
            onClick={() => go(-1)}
            className="w-full py-3 rounded-2xl text-sm font-medium text-slate-400 hover:text-slate-600 transition-colors flex items-center justify-center gap-1"
          >
            <ChevronLeft className="w-4 h-4" /> Zurück
          </button>
        )}
      </div>
    </div>
  );
}