import React, { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { base44 } from "@/api/base44Client";
import { motion, AnimatePresence } from "framer-motion";
import {
  Dumbbell, Heart, Apple, Moon, BookOpen, GraduationCap, Briefcase,
  Target, Clock, BookMarked, Palette, Brain, Flower2, Users, Shield,
  Sword, LayoutGrid, Wallet, Star, Compass,
  ChevronRight, ChevronLeft, Check, Flame, Sparkles, Loader2
} from "lucide-react";

const ALL_CATEGORIES = [
  { id: "fitness", label: "Fitness", desc: "Sport & Bewegung", icon: Dumbbell, color: "from-rose-400 to-pink-500", emoji: "💪" },
  { id: "gesundheit", label: "Gesundheit", desc: "Körper & Wohlbefinden", icon: Heart, color: "from-red-400 to-rose-500", emoji: "❤️" },
  { id: "ernaehrung", label: "Ernährung", desc: "Essen & Trinken", icon: Apple, color: "from-green-400 to-emerald-500", emoji: "🥗" },
  { id: "schlaf", label: "Schlaf", desc: "Erholung & Routine", icon: Moon, color: "from-indigo-400 to-blue-500", emoji: "🌙" },
  { id: "lernen", label: "Lernen", desc: "Wissen & Skills", icon: BookOpen, color: "from-blue-400 to-indigo-500", emoji: "📚" },
  { id: "schule", label: "Schule / Uni", desc: "Prüfungen & Studium", icon: GraduationCap, color: "from-sky-400 to-cyan-500", emoji: "🎓" },
  { id: "produktivitaet", label: "Produktivität", desc: "Mehr schaffen", icon: Briefcase, color: "from-amber-400 to-orange-500", emoji: "⚡" },
  { id: "fokus", label: "Fokus", desc: "Konzentration", icon: Target, color: "from-orange-400 to-red-500", emoji: "🎯" },
  { id: "zeitmanagement", label: "Zeitmanagement", desc: "Zeit sinnvoll nutzen", icon: Clock, color: "from-teal-400 to-cyan-500", emoji: "⏰" },
  { id: "lesen", label: "Lesen", desc: "Bücher & Texte", icon: BookMarked, color: "from-violet-400 to-purple-500", emoji: "📖" },
  { id: "kreativitaet", label: "Kreativität", desc: "Kunst & Ideen", icon: Palette, color: "from-pink-400 to-fuchsia-500", emoji: "🎨" },
  { id: "achtsamkeit", label: "Achtsamkeit", desc: "Präsenz & Ruhe", icon: Brain, color: "from-teal-400 to-emerald-500", emoji: "🧘" },
  { id: "meditation", label: "Meditation", desc: "Innere Stille", icon: Flower2, color: "from-purple-400 to-violet-500", emoji: "🌸" },
  { id: "soziales", label: "Soziale Kontakte", desc: "Beziehungen pflegen", icon: Users, color: "from-yellow-400 to-orange-400", emoji: "🤝" },
  { id: "selbstbewusstsein", label: "Selbstbewusstsein", desc: "Stärke aufbauen", icon: Shield, color: "from-emerald-400 to-teal-500", emoji: "💎" },
  { id: "disziplin", label: "Disziplin", desc: "Ausdauer & Willen", icon: Sword, color: "from-slate-400 to-gray-500", emoji: "🔥" },
  { id: "ordnung", label: "Ordnung / Orga", desc: "Struktur im Alltag", icon: LayoutGrid, color: "from-cyan-400 to-blue-500", emoji: "📋" },
  { id: "finanzen", label: "Finanzen", desc: "Geld & Budgeting", icon: Wallet, color: "from-lime-400 to-green-500", emoji: "💰" },
  { id: "hobbys", label: "Hobbys", desc: "Leidenschaften leben", icon: Star, color: "from-fuchsia-400 to-pink-500", emoji: "🌟" },
  { id: "persoenliche_ziele", label: "Persönliche Ziele", desc: "Eigene Vision", icon: Compass, color: "from-indigo-400 to-violet-500", emoji: "🧭" },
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

// Step 0: Name
function StepName({ data, setData }) {
  return (
    <div className="space-y-4">
      <label className="block">
        <span className="text-sm font-medium text-slate-600 mb-2 block">Wie soll ich dich nennen?</span>
        <input
          type="text"
          value={data.display_name}
          onChange={e => setData(d => ({ ...d, display_name: e.target.value }))}
          placeholder="Dein Vorname"
          className="w-full px-4 py-3.5 rounded-2xl border border-white/10 bg-card text-foreground text-base font-medium focus:outline-none focus:ring-2 focus:ring-violet-500 focus:border-transparent transition-all"
          autoFocus
        />
      </label>
    </div>
  );
}

// Step 0b: User ID
function StepUserId({ data, setData }) {
  const suggested = (data.display_name.toLowerCase().replace(/\s+/g, "") + Math.floor(1000 + Math.random() * 9000)).slice(0, 16);
  return (
    <div className="space-y-4">
      <label className="block">
        <span className="text-sm font-medium text-slate-600 mb-2 block">Wähle deine Nutzer-ID</span>
        <div className="relative">
          <span className="absolute left-4 top-1/2 -translate-y-1/2 text-violet-400 font-bold">#</span>
          <input
            type="text"
            value={data.custom_user_id ?? ""}
            onChange={e => setData(d => ({ ...d, custom_user_id: e.target.value.toLowerCase().replace(/\s+/g, "").slice(0, 20) }))}
            placeholder={suggested}
            className="w-full pl-8 pr-4 py-3.5 rounded-2xl border border-white/10 bg-card text-foreground text-base font-medium focus:outline-none focus:ring-2 focus:ring-violet-500 focus:border-transparent transition-all"
          />
        </div>
      </label>
      <p className="text-xs text-muted-foreground text-center">
        Deine ID ist öffentlich sichtbar und kann von Freunden zur Suche genutzt werden.<br />
        Leer lassen für automatische Vergabe.
      </p>
    </div>
  );
}

// Step 1: 20 Categories
function StepCategories({ data, setData }) {
  const toggle = (id) => {
    setData(d => ({
      ...d,
      goals: d.goals.includes(id) ? d.goals.filter(x => x !== id) : [...d.goals, id]
    }));
  };

  return (
    <div className="space-y-3">
      <p className="text-xs text-muted-foreground">
        {data.goals.length === 0 ? "Mindestens eine Kategorie wählen." : `${data.goals.length} ausgewählt`}
      </p>
      <div className="grid grid-cols-2 gap-2.5">
        {ALL_CATEGORIES.map(cat => {
          const sel = data.goals.includes(cat.id);
          return (
            <button
              key={cat.id}
              onClick={() => toggle(cat.id)}
              className={`relative flex items-center gap-3 p-3 rounded-2xl border-2 transition-all text-left
                ${sel ? "border-violet-500 bg-violet-950/40" : "border-white/10 bg-card hover:border-violet-500/40"}`}
            >
              <div className={`w-9 h-9 rounded-xl bg-gradient-to-br ${cat.color} flex items-center justify-center shrink-0 text-lg`}>
                {cat.emoji}
              </div>
              <div className="flex-1 min-w-0">
                <p className={`font-semibold text-xs leading-snug ${sel ? "text-violet-300" : "text-foreground"}`}>
                  {cat.label}
                </p>
                <p className="text-[10px] text-muted-foreground mt-0.5 leading-none">{cat.desc}</p>
              </div>
              {sel && (
                <div className="absolute top-2 right-2 w-4 h-4 rounded-full bg-violet-500 flex items-center justify-center">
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

// Step 2: Free text + AI analysis
function StepPersonalText({ data, setData, aiAnalysis, analyzing, onAnalyze }) {
  return (
    <div className="space-y-5">
      <div className="relative">
        <textarea
          value={data.personal_text || ""}
          onChange={e => setData(d => ({ ...d, personal_text: e.target.value }))}
          placeholder="Ich möchte regelmäßiger Sport machen, mich besser konzentrieren, weniger prokrastinieren und strukturierter lernen..."
          rows={6}
          className="w-full px-4 py-4 rounded-2xl border border-white/10 bg-card text-foreground text-sm leading-relaxed focus:outline-none focus:ring-2 focus:ring-violet-500 focus:border-transparent transition-all resize-none placeholder:text-muted-foreground"
        />
      </div>

      <p className="text-xs text-slate-400 text-center leading-relaxed">
        ✨ Deine Eingabe wird analysiert, damit die App besser passende Challenges für dich vorschlagen kann.
      </p>

      <button
        onClick={onAnalyze}
        disabled={!data.personal_text?.trim() || analyzing}
        className="w-full py-3.5 rounded-2xl text-sm font-semibold flex items-center justify-center gap-2
          bg-gradient-to-r from-violet-500 to-indigo-600 text-white disabled:opacity-40 hover:opacity-90 transition-all"
      >
        {analyzing ? (
          <><Loader2 className="w-4 h-4 animate-spin" /> KI analysiert...</>
        ) : aiAnalysis ? (
          <><Check className="w-4 h-4" /> Erneut analysieren</>
        ) : (
          <><Sparkles className="w-4 h-4" /> Mit KI analysieren</>
        )}
      </button>

      {/* AI result card */}
      <AnimatePresence>
        {aiAnalysis && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-gradient-to-br from-violet-50 to-indigo-50 rounded-2xl border border-violet-100 p-5 space-y-3"
          >
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-violet-500" />
              <p className="text-sm font-bold text-violet-700">KI-Analyse abgeschlossen</p>
            </div>

            {aiAnalysis.summary && (
              <p className="text-sm text-slate-600 leading-relaxed italic">"{aiAnalysis.summary}"</p>
            )}

            {aiAnalysis.erkannte_kategorien?.length > 0 && (
              <div>
                <p className="text-xs font-semibold text-violet-600 uppercase tracking-wider mb-2">Erkannte Bereiche</p>
                <div className="flex flex-wrap gap-1.5">
                  {aiAnalysis.erkannte_kategorien.map(k => (
                    <span key={k} className="text-xs font-medium bg-violet-100 text-violet-700 px-2.5 py-1 rounded-full">
                      {k}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {aiAnalysis.nutzerziele?.length > 0 && (
              <div>
                <p className="text-xs font-semibold text-violet-600 uppercase tracking-wider mb-2">Deine Ziele</p>
                <ul className="space-y-1">
                  {aiAnalysis.nutzerziele.slice(0, 3).map((z, i) => (
                    <li key={i} className="flex items-start gap-2 text-xs text-slate-600">
                      <span className="text-violet-400 mt-0.5 shrink-0">→</span> {z}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {aiAnalysis.challenge_typen?.length > 0 && (
              <div>
                <p className="text-xs font-semibold text-violet-600 uppercase tracking-wider mb-2">Challenge-Vorschläge</p>
                <ul className="space-y-1">
                  {aiAnalysis.challenge_typen.slice(0, 4).map((c, i) => (
                    <li key={i} className="flex items-start gap-2 text-xs text-slate-600">
                      <span className="text-emerald-400 mt-0.5 shrink-0">✓</span> {c}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// Step 3: Time
function StepTime({ data, setData }) {
  return (
    <div className="grid grid-cols-2 gap-3">
      {timeOptions.map(t => (
        <button
          key={t.val}
          onClick={() => setData(d => ({ ...d, daily_minutes: t.val }))}
          className={`p-5 rounded-2xl border-2 flex flex-col items-center gap-2 transition-all ${
            data.daily_minutes === t.val ? "border-violet-500 bg-violet-950/40" : "border-white/10 bg-card hover:border-violet-500/40"
          }`}
        >
          <Clock className={`w-6 h-6 ${data.daily_minutes === t.val ? "text-violet-400" : "text-muted-foreground"}`} />
          <span className="text-xl font-bold text-foreground">{t.label}</span>
          <span className="text-xs text-muted-foreground">{t.desc}</span>
        </button>
      ))}
    </div>
  );
}

// Step 4: Difficulty
function StepDifficulty({ data, setData }) {
  return (
    <div className="space-y-3">
      {diffOptions.map(d => (
        <button
          key={d.id}
          onClick={() => setData(prev => ({ ...prev, difficulty: d.id }))}
          className={`w-full p-4 rounded-2xl border-2 flex items-center gap-4 text-left transition-all ${
            data.difficulty === d.id ? "border-violet-500 bg-violet-950/40" : "border-white/10 bg-card hover:border-violet-500/40"
          }`}
        >
          <span className="text-2xl">{d.emoji}</span>
          <div>
            <p className="font-semibold text-foreground text-sm">{d.label}</p>
            <p className="text-xs text-muted-foreground mt-0.5">{d.desc}</p>
          </div>
          {data.difficulty === d.id && (
            <div className="ml-auto w-5 h-5 rounded-full bg-violet-500 flex items-center justify-center">
              <Check className="w-3 h-3 text-white" strokeWidth={3} />
            </div>
          )}
        </button>
      ))}
    </div>
  );
}

export default function Onboarding() {
  const navigate = useNavigate();
  const [step, setStep] = useState(0);
  const [user, setUser] = useState(null);
  const [data, setData] = useState({
    display_name: "",
    custom_user_id: "",
    goals: [],
    personal_text: "",
    daily_minutes: 10,
    difficulty: "mittel",
  });
  const [aiAnalysis, setAiAnalysis] = useState(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [dir, setDir] = useState(1);

  useEffect(() => {
    base44.auth.me().then(u => {
      setUser(u);
      setData(d => ({ ...d, display_name: u.full_name?.split(" ")[0] || "" }));
    });
  }, []);

  const handleAnalyze = async () => {
    if (!data.personal_text?.trim()) return;
    setAnalyzing(true);
    try {
      const result = await base44.integrations.Core.InvokeLLM({
        prompt: `Du bist ein Persönlichkeits-Coach. Analysiere folgenden Nutzertext und extrahiere strukturierte Informationen auf Deutsch.

Nutzertext: "${data.personal_text}"

Bereits gewählte Kategorien: ${data.goals.join(", ") || "keine"}

Antworte NUR mit einem JSON-Objekt. Kein Markdown, kein Text davor oder danach.`,
        response_json_schema: {
          type: "object",
          properties: {
            summary: { type: "string", description: "Motivierende 1-Satz-Zusammenfassung des Nutzerprofils" },
            erkannte_kategorien: { type: "array", items: { type: "string" }, description: "Erkannte Lebensbereiche auf Deutsch" },
            nutzerziele: { type: "array", items: { type: "string" }, description: "Konkrete Ziele des Nutzers" },
            probleme: { type: "array", items: { type: "string" }, description: "Erkannte Probleme oder Hindernisse" },
            challenge_typen: { type: "array", items: { type: "string" }, description: "Konkrete Challenge-Ideen passend zum Text" },
            schwierigkeit_empfehlung: { type: "string", enum: ["leicht", "mittel", "schwer"] },
            keywords: { type: "array", items: { type: "string" } }
          }
        }
      });
      setAiAnalysis(result);
      // Auto-adjust difficulty if AI suggests it
      if (result?.schwierigkeit_empfehlung) {
        setData(d => ({ ...d, difficulty: result.schwierigkeit_empfehlung }));
      }
    } catch (e) {
      console.error(e);
    }
    setAnalyzing(false);
  };

  const steps = [
    {
      title: "Willkommen 👋",
      sub: "Lass uns deinen persönlichen Plan erstellen. Das dauert nur 2 Minuten.",
      content: <StepName data={data} setData={setData} />,
      valid: data.display_name.trim().length > 0,
    },
    {
      title: "Deine Nutzer-ID",
      sub: "Mit dieser ID können dich Freunde in der Community finden.",
      content: <StepUserId data={data} setData={setData} />,
      valid: true,
    },
    {
      title: "Was interessiert dich?",
      sub: "Wähle alle Bereiche, die dir wichtig sind.",
      content: <StepCategories data={data} setData={setData} />,
      valid: data.goals.length > 0,
    },
    {
      title: "Was möchtest du verbessern?",
      sub: "Schreib frei – deine Ziele, Probleme oder Wünsche.",
      content: (
        <StepPersonalText
          data={data}
          setData={setData}
          aiAnalysis={aiAnalysis}
          analyzing={analyzing}
          onAnalyze={handleAnalyze}
        />
      ),
      valid: true, // optional step, can skip
    },
    {
      title: "Wie viel Zeit pro Tag?",
      sub: "Auch 5 Minuten täglich machen einen Unterschied.",
      content: <StepTime data={data} setData={setData} />,
      valid: true,
    },
    {
      title: "Dein Startniveau?",
      sub: "Keine Sorge – du kannst es jederzeit anpassen.",
      content: <StepDifficulty data={data} setData={setData} />,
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
    // Generate a unique user_id: chosen custom or auto-generated
    const generatedId = data.custom_user_id?.trim() || 
      (data.display_name.toLowerCase().replace(/\s+/g, "") + Math.floor(1000 + Math.random() * 9000));
    await base44.entities.UserProfile.create({
      display_name: data.display_name,
      user_id: generatedId,
      goals: data.goals,
      personal_text: data.personal_text || "",
      ai_analysis: aiAnalysis || {},
      daily_minutes: data.daily_minutes,
      difficulty: data.difficulty,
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
    <div className="min-h-screen flex flex-col bg-background">
      {/* Progress dots */}
      <div className="pt-10 px-6 flex justify-center gap-2">
        {steps.map((_, i) => (
          <div
            key={i}
            className={`transition-all rounded-full ${
              i === step ? "w-6 h-2 bg-violet-500" : i < step ? "w-2 h-2 bg-violet-400" : "w-2 h-2 bg-white/20"
            }`}
          />
        ))}
      </div>

      {/* Step label */}
      <div className="text-center mt-3">
        <span className="text-xs font-semibold text-slate-300 uppercase tracking-widest">
          Schritt {step + 1} von {steps.length}
        </span>
      </div>

      {/* Content */}
      <div className={`flex-1 flex flex-col px-6 py-6 max-w-md mx-auto w-full ${step === 1 || step === 2 ? "overflow-y-auto" : "justify-center"}`}>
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
              <h1 className="text-2xl font-bold text-foreground">{currentStep.title}</h1>
              <p className="text-muted-foreground text-sm mt-2 leading-relaxed">{currentStep.sub}</p>
            </div>
            {currentStep.content}
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Navigation */}
      <div className="px-6 pb-10 max-w-md mx-auto w-full space-y-3 shrink-0">
        <button
          disabled={!currentStep.valid || saving}
          onClick={() => step < steps.length - 1 ? go(1) : handleFinish()}
          className="w-full py-4 rounded-2xl text-base font-semibold transition-all flex items-center justify-center gap-2
            bg-gradient-to-r from-violet-500 to-indigo-600 text-white shadow-sm shadow-violet-200
            disabled:opacity-40 disabled:cursor-not-allowed hover:opacity-90 active:scale-[0.98]"
        >
          {saving ? (
            <><Loader2 className="w-4 h-4 animate-spin" /> Wird vorbereitet...</>
          ) : step < steps.length - 1 ? (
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
        {/* Skip for optional step */}
        {step === 2 && !aiAnalysis && (
          <button
            onClick={() => go(1)}
            className="w-full text-center text-xs text-slate-300 hover:text-slate-400 transition-colors py-1"
          >
            Überspringen →
          </button>
        )}
      </div>
    </div>
  );
}