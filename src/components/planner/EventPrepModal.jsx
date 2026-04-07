import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, Sparkles, Calendar, Clock, ChevronDown, ChevronUp, CheckCircle2, AlertCircle, Zap, Loader2 } from "lucide-react";
import moment from "moment";
import { base44 } from "@/api/base44Client";
import { CalendarGoalRepo, EventPrepPlanRepo } from "@/services/db";
import { toast } from "sonner";

const INTENSITY_OPTS = [
  { key: "leicht",   label: "Entspannt",  emoji: "🌱", desc: "1 Quest/Tag, ~15 Min" },
  { key: "moderat",  label: "Ausgewogen", emoji: "⚡", desc: "1–2 Quests/Tag, ~30 Min" },
  { key: "intensiv", label: "Intensiv",   emoji: "🔥", desc: "2–3 Quests/Tag, ~45 Min" },
];

// Schätze Vorbereitungsdauer in Tagen je nach Event-Typ und verbleibender Zeit
function estimatePrepDays(goalType, daysUntil) {
  const maxMap = {
    pruefung:   Math.min(daysUntil - 1, 42),
    training:   Math.min(daysUntil - 1, 30),
    lernen:     Math.min(daysUntil - 1, 21),
    ziel:       Math.min(daysUntil - 1, 60),
    event:      Math.min(daysUntil - 1, 14),
    termin:     Math.min(daysUntil - 1, 7),
    erinnerung: Math.min(daysUntil - 1, 3),
    sonstiges:  Math.min(daysUntil - 1, 7),
  };
  const defaults = {
    pruefung: 21, training: 14, lernen: 14, ziel: 30,
    event: 7, termin: 5, erinnerung: 2, sonstiges: 5,
  };
  const def = Math.min(defaults[goalType] || 7, maxMap[goalType] || daysUntil - 1);
  return Math.max(def, 1);
}

export default function EventPrepModal({ goal, profile, onClose, onPlanCreated }) {
  const [phase, setPhase] = useState("analyzing"); // analyzing | confirm | creating | done
  const [aiResult, setAiResult] = useState(null);
  const [prepDays, setPrepDays] = useState(null);
  const [intensity, setIntensity] = useState("moderat");
  const [error, setError] = useState(null);

  const daysUntil = moment(goal.date).diff(moment().format("YYYY-MM-DD"), "days");
  const suggestedDays = estimatePrepDays(goal.type, daysUntil);

  // Starte KI-Analyse sofort beim Mount
  useEffect(() => {
    runAnalysis();
  }, []);

  async function runAnalysis() {
    setPhase("analyzing");
    setError(null);
    try {
      const prompt = `Du bist ein persönlicher Produktivitäts-Coach in einer Fitness/Habit-App namens "Melius".

Ein Nutzer hat folgendes Event eingetragen:
- Titel: "${goal.title}"
- Typ: "${goal.type}"
- Datum: ${moment(goal.date).format("D. MMMM YYYY")} (in ${daysUntil} Tagen)
- Uhrzeit: ${goal.time || "nicht angegeben"}
- Beschreibung: "${goal.description || "keine"}"
- Priorität: "${goal.priority || "mittel"}"
- Nutzerziele: ${JSON.stringify(profile?.goals || [])}
- Tägl. Zeitbudget: ${profile?.daily_minutes || 30} Minuten
- Level: ${profile?.level || 1}

Analysiere das Event und erstelle einen realistischen Vorbereitungsplan.
Antworte auf Deutsch, kurz und motivierend.`;

      const schema = {
        type: "object",
        properties: {
          analysis: { type: "string", description: "2-3 Sätze: Was erfordert das Event? Worauf fokussieren?" },
          suggested_prep_days: { type: "number", description: "Empfohlene Vorbereitungsdauer in Tagen" },
          intensity_recommendation: { type: "string", enum: ["leicht", "moderat", "intensiv"] },
          categories: { type: "array", items: { type: "string" }, description: "2-3 relevante Kategorien: fitness, lernen, achtsamkeit, produktivitaet, ernaehrung, schlaf" },
          quests: {
            type: "array",
            description: "8-12 konkrete Vorbereitungs-Quests verteilt über den Zeitraum",
            items: {
              type: "object",
              properties: {
                day_offset: { type: "number", description: "Wie viele Tage vor dem Event (1 = Vortag, 7 = 1 Woche vorher)" },
                title: { type: "string" },
                description: { type: "string" },
                category: { type: "string" },
                duration_minutes: { type: "number" },
                difficulty: { type: "string", enum: ["effortless", "everyday", "hard"] }
              }
            }
          },
          motivation_message: { type: "string", description: "Ein kurzer, motivierender Satz für den Nutzer" }
        }
      };

      const res = await base44.integrations.Core.InvokeLLM({ prompt, response_json_schema: schema });
      setAiResult(res);
      setPrepDays(Math.min(res.suggested_prep_days || suggestedDays, daysUntil - 1));
      setIntensity(res.intensity_recommendation || "moderat");
      setPhase("confirm");
    } catch (e) {
      setError("KI-Analyse fehlgeschlagen. Bitte erneut versuchen.");
      setPhase("error");
    }
  }

  async function createPlan() {
    if (!aiResult) return;
    setPhase("creating");
    try {
      const startDate = moment(goal.date).subtract(prepDays, "days").format("YYYY-MM-DD");
      const endDate = moment(goal.date).subtract(1, "day").format("YYYY-MM-DD");

      // Quests auf tatsächliche Daten mappen (nur innerhalb des Vorbereitungszeitraums)
      const questPlan = (aiResult.quests || [])
        .filter(q => q.day_offset >= 1 && q.day_offset <= prepDays)
        .map(q => ({
          date: moment(goal.date).subtract(q.day_offset, "days").format("YYYY-MM-DD"),
          title: q.title,
          description: q.description,
          category: q.category,
          duration_minutes: q.duration_minutes || 20,
          difficulty: q.difficulty || "everyday",
        }));

      const plan = await EventPrepPlanRepo.create({
        user_email: profile?.created_by || goal.user_email,
        goal_id: goal.id,
        goal_title: goal.title,
        goal_date: goal.date,
        goal_type: goal.type,
        prep_start_date: startDate,
        prep_end_date: endDate,
        prep_duration_days: prepDays,
        intensity,
        ai_analysis: aiResult.analysis,
        suggested_categories: aiResult.categories || [],
        quest_plan: questPlan,
        total_quest_count: questPlan.length,
        completed_quest_count: 0,
        status: "active",
      });

      // CalendarGoal markieren
      await CalendarGoalRepo.update(goal.id, {
        has_prep_plan: true,
        prep_plan_id: plan.id,
      });

      setPhase("done");
      toast.success(`Vorbereitungsplan für „${goal.title}" erstellt! 🎉`);
      setTimeout(() => {
        onPlanCreated(plan);
        onClose();
      }, 1800);
    } catch (e) {
      toast.error("Plan konnte nicht erstellt werden.");
      setPhase("confirm");
    }
  }

  const startDate = prepDays ? moment(goal.date).subtract(prepDays, "days").format("D. MMM") : "—";

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center">
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
        className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={onClose} />

      <motion.div initial={{ y: "100%" }} animate={{ y: 0 }} exit={{ y: "100%" }}
        transition={{ type: "spring", damping: 28, stiffness: 260 }}
        className="relative w-full max-w-lg bg-card border-t border-white/10 rounded-t-3xl z-10 max-h-[90vh] overflow-y-auto">

        {/* Handle */}
        <div className="flex justify-center pt-3 pb-1">
          <div className="w-10 h-1 bg-white/20 rounded-full" />
        </div>

        <div className="px-6 pb-12 space-y-5">
          {/* Header */}
          <div className="flex items-start justify-between">
            <div className="flex-1 min-w-0 pr-3">
              <p className="text-xs font-bold text-violet-400 uppercase tracking-widest flex items-center gap-1">
                <Sparkles className="w-3 h-3" /> KI-Vorbereitung
              </p>
              <h2 className="text-lg font-black text-foreground mt-1 leading-tight">{goal.title}</h2>
              <p className="text-xs text-muted-foreground mt-0.5 flex items-center gap-2">
                <Calendar className="w-3 h-3" />
                {moment(goal.date).format("D. MMMM YYYY")}
                {goal.time && <><Clock className="w-3 h-3 ml-1" />{goal.time}</>}
                <span className="font-bold text-amber-400">· in {daysUntil} Tagen</span>
              </p>
            </div>
            <button onClick={onClose}
              className="w-9 h-9 rounded-full bg-white/10 flex items-center justify-center shrink-0">
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* ── ANALYZING ── */}
          {phase === "analyzing" && (
            <div className="flex flex-col items-center gap-4 py-10">
              <div className="w-16 h-16 rounded-2xl bg-violet-600/20 border border-violet-500/30 flex items-center justify-center">
                <Loader2 className="w-8 h-8 text-violet-400 animate-spin" />
              </div>
              <div className="text-center">
                <p className="font-black text-foreground">KI analysiert dein Event…</p>
                <p className="text-xs text-muted-foreground mt-1">Erstelle passende Quests und Vorbereitungsplan</p>
              </div>
            </div>
          )}

          {/* ── ERROR ── */}
          {phase === "error" && (
            <div className="space-y-4">
              <div className="flex items-center gap-3 bg-red-950/30 border border-red-700/30 rounded-2xl p-4">
                <AlertCircle className="w-5 h-5 text-red-400 shrink-0" />
                <p className="text-sm text-red-300">{error}</p>
              </div>
              <button onClick={runAnalysis}
                className="w-full py-3 rounded-2xl bg-violet-600 text-white font-black text-sm">
                Erneut versuchen
              </button>
            </div>
          )}

          {/* ── CONFIRM ── */}
          {phase === "confirm" && aiResult && (
            <div className="space-y-5">
              {/* KI-Analyse */}
              <div className="bg-violet-950/30 border border-violet-700/30 rounded-2xl p-4">
                <p className="text-xs font-bold text-violet-400 mb-2 flex items-center gap-1">
                  <Sparkles className="w-3 h-3" /> KI-Analyse
                </p>
                <p className="text-sm text-foreground leading-relaxed">{aiResult.analysis}</p>
                {aiResult.motivation_message && (
                  <p className="text-xs text-violet-300 mt-2 italic">💬 {aiResult.motivation_message}</p>
                )}
              </div>

              {/* Vorbereitungsdauer */}
              <div className="space-y-2">
                <p className="text-xs font-bold text-muted-foreground uppercase tracking-widest">Vorbereitungsdauer</p>
                <div className="bg-card border border-white/10 rounded-2xl p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-black text-foreground text-lg">{prepDays} Tage</p>
                      <p className="text-xs text-muted-foreground">Start: {startDate}</p>
                    </div>
                    <div className="flex flex-col gap-1">
                      <button onClick={() => setPrepDays(d => Math.min(d + 1, daysUntil - 1))}
                        className="w-8 h-8 rounded-lg bg-white/10 flex items-center justify-center hover:bg-violet-600/40 transition-colors">
                        <ChevronUp className="w-4 h-4" />
                      </button>
                      <button onClick={() => setPrepDays(d => Math.max(d - 1, 1))}
                        className="w-8 h-8 rounded-lg bg-white/10 flex items-center justify-center hover:bg-violet-600/40 transition-colors">
                        <ChevronDown className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                  {/* Slider */}
                  <input type="range" min={1} max={Math.min(daysUntil - 1, 90)} value={prepDays}
                    onChange={e => setPrepDays(Number(e.target.value))}
                    className="w-full accent-violet-500" />
                  <div className="flex justify-between text-[10px] text-muted-foreground">
                    <span>1 Tag</span>
                    <span>{Math.min(daysUntil - 1, 90)} Tage max.</span>
                  </div>
                </div>
              </div>

              {/* Intensität */}
              <div className="space-y-2">
                <p className="text-xs font-bold text-muted-foreground uppercase tracking-widest">Intensität</p>
                <div className="grid grid-cols-3 gap-2">
                  {INTENSITY_OPTS.map(opt => (
                    <button key={opt.key} onClick={() => setIntensity(opt.key)}
                      className={`flex flex-col items-center gap-1 py-3 rounded-2xl border text-xs font-bold transition-all ${
                        intensity === opt.key
                          ? "bg-violet-600/30 border-violet-500 text-violet-200"
                          : "bg-white/5 border-white/10 text-muted-foreground"
                      }`}>
                      <span className="text-xl">{opt.emoji}</span>
                      <span>{opt.label}</span>
                      <span className="font-normal opacity-70 text-center leading-tight px-1">{opt.desc}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Quest-Vorschau */}
              <div className="space-y-2">
                <p className="text-xs font-bold text-muted-foreground uppercase tracking-widest flex items-center gap-1">
                  <Zap className="w-3 h-3 text-amber-400" /> {aiResult.quests?.length || 0} geplante Quests
                </p>
                <div className="space-y-1.5 max-h-48 overflow-y-auto no-scrollbar">
                  {(aiResult.quests || [])
                    .filter(q => q.day_offset >= 1 && q.day_offset <= prepDays)
                    .sort((a, b) => b.day_offset - a.day_offset)
                    .map((q, i) => {
                      const qDate = moment(goal.date).subtract(q.day_offset, "days");
                      return (
                        <div key={i} className="flex items-start gap-2 bg-white/5 rounded-xl px-3 py-2">
                          <div className="text-[10px] text-violet-400 font-bold w-14 shrink-0 mt-0.5">{qDate.format("D. MMM")}</div>
                          <div className="flex-1 min-w-0">
                            <p className="text-xs font-bold text-foreground truncate">{q.title}</p>
                            <p className="text-[10px] text-muted-foreground">{q.category} · {q.duration_minutes} Min</p>
                          </div>
                        </div>
                      );
                    })}
                </div>
                {(aiResult.quests || []).filter(q => q.day_offset > prepDays).length > 0 && (
                  <p className="text-[10px] text-muted-foreground/60 text-center">
                    {(aiResult.quests || []).filter(q => q.day_offset > prepDays).length} Quests liegen außerhalb des Zeitraums
                  </p>
                )}
              </div>

              {/* CTA */}
              <button onClick={createPlan}
                className="w-full py-4 rounded-2xl bg-gradient-to-r from-violet-600 to-indigo-600 text-white font-black text-sm shadow-lg shadow-violet-900/40 min-h-[52px]">
                Plan erstellen &amp; starten 🚀
              </button>
              <button onClick={onClose}
                className="w-full py-2 text-xs text-muted-foreground">
                Abbrechen
              </button>
            </div>
          )}

          {/* ── CREATING ── */}
          {phase === "creating" && (
            <div className="flex flex-col items-center gap-4 py-10">
              <div className="w-16 h-16 rounded-2xl bg-violet-600/20 border border-violet-500/30 flex items-center justify-center">
                <Loader2 className="w-8 h-8 text-violet-400 animate-spin" />
              </div>
              <p className="font-black text-foreground">Plan wird erstellt…</p>
            </div>
          )}

          {/* ── DONE ── */}
          {phase === "done" && (
            <div className="flex flex-col items-center gap-4 py-10">
              <div className="w-16 h-16 rounded-2xl bg-emerald-600/20 border border-emerald-500/30 flex items-center justify-center">
                <CheckCircle2 className="w-8 h-8 text-emerald-400" />
              </div>
              <div className="text-center">
                <p className="font-black text-foreground">Vorbereitungsplan aktiv!</p>
                <p className="text-xs text-muted-foreground mt-1">Deine Quests warten auf dich 🎯</p>
              </div>
            </div>
          )}
        </div>
      </motion.div>
    </div>
  );
}