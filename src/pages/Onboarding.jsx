import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import { motion, AnimatePresence } from "framer-motion";
import { Dumbbell, BookOpen, Brain, Briefcase, Users, ChevronRight, ChevronLeft, Clock, Gauge, Flame, Check } from "lucide-react";

const goalOptions = [
  { id: "fitness", label: "Fitness", icon: Dumbbell, color: "bg-rose-50 text-rose-500 border-rose-200" },
  { id: "lernen", label: "Lernen", icon: BookOpen, color: "bg-blue-50 text-blue-500 border-blue-200" },
  { id: "achtsamkeit", label: "Achtsamkeit", icon: Brain, color: "bg-emerald-50 text-emerald-500 border-emerald-200" },
  { id: "produktivitaet", label: "Produktivität", icon: Briefcase, color: "bg-amber-50 text-amber-500 border-amber-200" },
  { id: "soziales", label: "Soziales", icon: Users, color: "bg-violet-50 text-violet-500 border-violet-200" },
];

const timeOptions = [5, 10, 20, 30];
const difficultyOptions = [
  { id: "leicht", label: "Leicht", desc: "Sanfter Einstieg" },
  { id: "mittel", label: "Mittel", desc: "Gute Balance" },
  { id: "schwer", label: "Schwer", desc: "Maximale Challenge" },
];

export default function Onboarding() {
  const navigate = useNavigate();
  const [step, setStep] = useState(0);
  const [user, setUser] = useState(null);
  const [data, setData] = useState({
    display_name: "",
    goals: [],
    daily_minutes: 10,
    difficulty: "mittel",
    reminder_time: "08:00",
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    loadUser();
  }, []);

  const loadUser = async () => {
    const u = await base44.auth.me();
    setUser(u);
    setData(d => ({ ...d, display_name: u.full_name || "" }));
  };

  const steps = [
    // Step 0: Name
    () => (
      <div className="space-y-6">
        <h2 className="text-2xl font-bold text-slate-800">Willkommen! 👋</h2>
        <p className="text-slate-500">Wie möchtest du genannt werden?</p>
        <input
          type="text"
          value={data.display_name}
          onChange={e => setData({ ...data, display_name: e.target.value })}
          placeholder="Dein Name"
          className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100 outline-none text-lg"
        />
      </div>
    ),
    // Step 1: Goals
    () => (
      <div className="space-y-6">
        <h2 className="text-2xl font-bold text-slate-800">Was möchtest du verbessern?</h2>
        <p className="text-slate-500">Wähle ein oder mehrere Ziele.</p>
        <div className="grid grid-cols-1 gap-3">
          {goalOptions.map(g => {
            const selected = data.goals.includes(g.id);
            return (
              <button
                key={g.id}
                onClick={() => {
                  setData({
                    ...data,
                    goals: selected
                      ? data.goals.filter(x => x !== g.id)
                      : [...data.goals, g.id],
                  });
                }}
                className={`flex items-center gap-4 p-4 rounded-xl border-2 transition-all ${
                  selected ? "border-indigo-400 bg-indigo-50" : "border-slate-100 bg-white hover:border-slate-200"
                }`}
              >
                <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${g.color}`}>
                  <g.icon className="w-5 h-5" />
                </div>
                <span className="font-medium text-slate-700">{g.label}</span>
                {selected && <Check className="w-5 h-5 text-indigo-500 ml-auto" />}
              </button>
            );
          })}
        </div>
      </div>
    ),
    // Step 2: Time
    () => (
      <div className="space-y-6">
        <h2 className="text-2xl font-bold text-slate-800">Wie viel Zeit pro Tag?</h2>
        <p className="text-slate-500">Wähle dein tägliches Zeitbudget.</p>
        <div className="grid grid-cols-2 gap-3">
          {timeOptions.map(t => (
            <button
              key={t}
              onClick={() => setData({ ...data, daily_minutes: t })}
              className={`p-5 rounded-xl border-2 transition-all flex flex-col items-center gap-2 ${
                data.daily_minutes === t ? "border-indigo-400 bg-indigo-50" : "border-slate-100 bg-white hover:border-slate-200"
              }`}
            >
              <Clock className={`w-6 h-6 ${data.daily_minutes === t ? "text-indigo-500" : "text-slate-400"}`} />
              <span className="text-lg font-bold text-slate-800">{t} Min</span>
            </button>
          ))}
        </div>
      </div>
    ),
    // Step 3: Difficulty
    () => (
      <div className="space-y-6">
        <h2 className="text-2xl font-bold text-slate-800">Dein Schwierigkeitsgrad?</h2>
        <p className="text-slate-500">Du kannst ihn jederzeit ändern.</p>
        <div className="space-y-3">
          {difficultyOptions.map(d => (
            <button
              key={d.id}
              onClick={() => setData({ ...data, difficulty: d.id })}
              className={`w-full p-4 rounded-xl border-2 transition-all text-left ${
                data.difficulty === d.id ? "border-indigo-400 bg-indigo-50" : "border-slate-100 bg-white hover:border-slate-200"
              }`}
            >
              <span className="font-semibold text-slate-800">{d.label}</span>
              <p className="text-sm text-slate-500 mt-1">{d.desc}</p>
            </button>
          ))}
        </div>
      </div>
    ),
    // Step 4: Reminder
    () => (
      <div className="space-y-6">
        <h2 className="text-2xl font-bold text-slate-800">Wann soll dein Tag starten?</h2>
        <p className="text-slate-500">Wir erinnern dich an deine Challenges.</p>
        <input
          type="time"
          value={data.reminder_time}
          onChange={e => setData({ ...data, reminder_time: e.target.value })}
          className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100 outline-none text-lg"
        />
      </div>
    ),
  ];

  const canNext = () => {
    if (step === 0) return data.display_name.trim().length > 0;
    if (step === 1) return data.goals.length > 0;
    return true;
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
      reason: "Willkommensbonus",
    });
    navigate(createPageUrl("Home"));
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-indigo-50/30 flex flex-col">
      {/* Progress */}
      <div className="p-4">
        <div className="flex gap-2 max-w-md mx-auto">
          {steps.map((_, i) => (
            <div key={i} className={`h-1.5 flex-1 rounded-full transition-all ${i <= step ? "bg-indigo-500" : "bg-slate-200"}`} />
          ))}
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 flex items-center justify-center p-4">
        <div className="w-full max-w-md">
          <AnimatePresence mode="wait">
            <motion.div
              key={step}
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.2 }}
            >
              {steps[step]()}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>

      {/* Navigation */}
      <div className="p-4 max-w-md mx-auto w-full flex gap-3">
        {step > 0 && (
          <Button variant="outline" className="rounded-xl" onClick={() => setStep(step - 1)}>
            <ChevronLeft className="w-4 h-4 mr-1" /> Zurück
          </Button>
        )}
        <Button
          className="flex-1 bg-indigo-500 hover:bg-indigo-600 rounded-xl py-6 text-base"
          disabled={!canNext() || saving}
          onClick={() => {
            if (step < steps.length - 1) setStep(step + 1);
            else handleFinish();
          }}
        >
          {saving ? "Wird geladen..." : step < steps.length - 1 ? (
            <>Weiter <ChevronRight className="w-4 h-4 ml-1" /></>
          ) : (
            <>Dein Plan ist bereit! <Flame className="w-4 h-4 ml-1" /></>
          )}
        </Button>
      </div>
    </div>
  );
}