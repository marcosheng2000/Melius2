import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ChevronLeft, ChevronRight, Plus, Trash2, Calendar, X, Sparkles, Clock, CheckCircle2, Lock } from "lucide-react";
import moment from "moment";
import "moment/locale/de";
import { UserProfileRepo, CalendarGoalRepo, QuestRepo } from "@/services/db";
import auth from "@/services/auth";
import PullToRefresh from "@/components/ui/PullToRefresh";

moment.locale("de");

const GOAL_TYPES = [
  { key: "pruefung",   label: "Prüfung",    emoji: "📝", color: "text-red-400 bg-red-950/40 border-red-700/40" },
  { key: "termin",     label: "Termin",     emoji: "📅", color: "text-blue-400 bg-blue-950/40 border-blue-700/40" },
  { key: "training",   label: "Training",   emoji: "💪", color: "text-orange-400 bg-orange-950/40 border-orange-700/40" },
  { key: "lernen",     label: "Lernen",     emoji: "📚", color: "text-emerald-400 bg-emerald-950/40 border-emerald-700/40" },
  { key: "ziel",       label: "Ziel",       emoji: "🎯", color: "text-violet-400 bg-violet-950/40 border-violet-700/40" },
  { key: "event",      label: "Event",      emoji: "🎉", color: "text-amber-400 bg-amber-950/40 border-amber-700/40" },
  { key: "erinnerung", label: "Erinnerung", emoji: "🔔", color: "text-sky-400 bg-sky-950/40 border-sky-700/40" },
  { key: "sonstiges",  label: "Sonstiges",  emoji: "📌", color: "text-slate-400 bg-slate-800/40 border-slate-700/40" },
];

const PREP_CATEGORIES = [
  { key: "schule", label: "Schule/Lernen", emoji: "🎓" },
  { key: "fitness", label: "Fitness", emoji: "💪" },
  { key: "kochen", label: "Kochen", emoji: "🍳" },
  { key: "achtsamkeit", label: "Achtsamkeit", emoji: "🧘" },
  { key: "produktivitaet", label: "Produktivität", emoji: "⚡" },
];

const WEEKDAYS = ["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"];

export default function Planner() {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [goals, setGoals] = useState([]);
  const [currentMonth, setCurrentMonth] = useState(moment().startOf("month"));
  const [selectedDate, setSelectedDate] = useState(moment().format("YYYY-MM-DD"));
  const [showAddGoal, setShowAddGoal] = useState(false);
  const [showPrepSuggestions, setShowPrepSuggestions] = useState(null);
  const [loading, setLoading] = useState(true);
  const [pastQuests, setPastQuests] = useState([]);
  const [form, setForm] = useState({ title: "", description: "", type: "termin", time: "", prep_days: 3, related_category: "" });

  useEffect(() => { init(); }, []);

  const init = async () => {
    const u = await auth.me();
    setUser(u);
    const profiles = await UserProfileRepo.filter({ created_by: u.email });
    if (profiles.length > 0) setProfile(profiles[0]);
    const g = await CalendarGoalRepo.filter({ user_email: u.email }, "-date", 200);
    setGoals(g);
    // Vergangene Quests für Kalender-Verlauf
    const pq = await QuestRepo.filter({ user_email: u.email }, "-date", 100);
    setPastQuests(pq);
    setLoading(false);
  };

  const handleRefresh = async () => {
    if (!user) return;
    const [g, pq] = await Promise.all([
      CalendarGoalRepo.filter({ user_email: user.email }, "-date", 200),
      QuestRepo.filter({ user_email: user.email }, "-date", 100),
    ]);
    setGoals(g);
    setPastQuests(pq);
  };

  const addGoal = async () => {
    if (!user || !form.title.trim()) return;
    const tempId = `temp_${Date.now()}`;
    const optimistic = {
      id: tempId,
      user_email: user.email,
      title: form.title,
      description: form.description,
      type: form.type,
      time: form.time || null,
      date: selectedDate,
      prep_days: form.prep_days,
      related_category: form.related_category,
    };
    setGoals(prev => [...prev, optimistic]);
    setShowAddGoal(false);
    setForm({ title: "", description: "", type: "termin", time: "", prep_days: 3, related_category: "" });
    const saved = await CalendarGoalRepo.create(optimistic);
    setGoals(prev => prev.map(g => g.id === tempId ? saved : g));
  };

  const removeGoal = async (id) => {
    setGoals(prev => prev.filter(g => g.id !== id));
    await CalendarGoalRepo.delete(id);
  };

  // Kalender-Berechnung
  const monthStart = moment(currentMonth).startOf("month");
  const monthEnd = moment(currentMonth).endOf("month");
  const startPad = (monthStart.isoWeekday() - 1 + 7) % 7;
  const daysInMonth = monthEnd.date();
  const totalCells = Math.ceil((startPad + daysInMonth) / 7) * 7;
  const cells = Array.from({ length: totalCells }, (_, i) => {
    const dayNum = i - startPad + 1;
    if (dayNum < 1 || dayNum > daysInMonth) return null;
    return moment(currentMonth).date(dayNum).format("YYYY-MM-DD");
  });

  const todayStr = moment().format("YYYY-MM-DD");
  const selectedDayGoals = goals.filter(g => g.date === selectedDate);
  const selectedDayQuests = pastQuests.filter(q => q.date === selectedDate);
  const isPast = selectedDate < todayStr;
  const isFuture = selectedDate > todayStr;
  const isToday = selectedDate === todayStr;

  // Upcoming goals (next 14 days) for prep indicator
  const upcomingGoals = goals.filter(g => {
    const diff = moment(g.date).diff(moment(todayStr), "days");
    return diff > 0 && diff <= 14;
  });

  const getPrepQuests = (goal) => {
    const daysUntil = moment(goal.date).diff(moment(todayStr), "days");
    const cat = goal.related_category || "schule";
    const suggestions = [];
    if (daysUntil >= 5) suggestions.push({ day: daysUntil - 4, text: `Überblick verschaffen: Was brauchst du für „${goal.title}"?`, emoji: "🗺️" });
    if (daysUntil >= 3) suggestions.push({ day: daysUntil - 2, text: `Hauptvorbereitung: Übe/plane das Wichtigste für „${goal.title}"`, emoji: "⚡" });
    if (daysUntil >= 1) suggestions.push({ day: 1, text: `Letzte Vorbereitung: Alles checken, ausruhen, mentale Vorbereitung`, emoji: "✅" });
    return suggestions;
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[70vh]">
        <div className="w-8 h-8 border-2 border-violet-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <>
      <PullToRefresh onRefresh={handleRefresh}>
        <div className="max-w-lg mx-auto px-4 pt-5 pb-36 space-y-5 min-h-screen">

          {/* Header */}
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-violet-400 uppercase tracking-widest">Monatsplan</p>
              <h1 className="text-2xl font-bold text-foreground mt-1">Kalender</h1>
            </div>
            <div className="flex items-center gap-2">
              <button onClick={() => setCurrentMonth(m => moment(m).subtract(1, "month").startOf("month"))}
                aria-label="Vorheriger Monat"
                className="w-11 h-11 rounded-full bg-card border border-white/10 flex items-center justify-center hover:border-violet-500/40 transition-colors">
                <ChevronLeft className="w-4 h-4 text-muted-foreground" />
              </button>
              <span className="text-sm font-bold text-foreground min-w-[100px] text-center">
                {currentMonth.format("MMMM YYYY")}
              </span>
              <button onClick={() => setCurrentMonth(m => moment(m).add(1, "month").startOf("month"))}
                aria-label="Nächster Monat"
                className="w-11 h-11 rounded-full bg-card border border-white/10 flex items-center justify-center hover:border-violet-500/40 transition-colors">
                <ChevronRight className="w-4 h-4 text-muted-foreground" />
              </button>
            </div>
          </div>

          {/* Monatskalender */}
          <div className="bg-card border border-white/10 rounded-2xl p-4">
            <div className="grid grid-cols-7 mb-2">
              {WEEKDAYS.map(d => (
                <div key={d} className="text-center text-[10px] font-bold text-muted-foreground py-1">{d}</div>
              ))}
            </div>
            <div className="grid grid-cols-7 gap-0.5">
              {cells.map((dateStr, idx) => {
                if (!dateStr) return <div key={idx} />;
                const isTodayCell = dateStr === todayStr;
                const isSelected = dateStr === selectedDate;
                const isPastCell = dateStr < todayStr;
                const hasGoal = goals.some(g => g.date === dateStr);
                const goalTypes = goals.filter(g => g.date === dateStr).map(g => g.type);
                const hasPruefung = goalTypes.includes("pruefung");
                const dayNum = moment(dateStr).date();
                const dayQuests = pastQuests.filter(q => q.date === dateStr);
                const hasCompletedQuest = dayQuests.some(q => q.status === "completed");

                return (
                  <button key={dateStr} onClick={() => setSelectedDate(dateStr)}
                    className={`relative aspect-square flex flex-col items-center justify-center rounded-xl transition-all text-sm font-semibold
                      ${isSelected ? "bg-violet-500 text-white shadow-lg shadow-violet-900/40" :
                        isTodayCell ? "bg-violet-500/20 text-violet-300 border border-violet-500/40" :
                        hasPruefung && !isPastCell ? "bg-red-950/30 text-red-300 border border-red-800/40" :
                        isPastCell ? "opacity-40 text-muted-foreground" :
                        "hover:bg-white/8 text-foreground"}`}
                  >
                    {dayNum}
                    {/* Dot: completed quest or goal */}
                    {(hasGoal || hasCompletedQuest) && (
                      <span className={`absolute bottom-0.5 left-1/2 -translate-x-1/2 w-1.5 h-1.5 rounded-full ${
                        isSelected ? "bg-white" :
                        hasCompletedQuest ? "bg-emerald-400" :
                        hasPruefung ? "bg-red-400" : "bg-violet-400"
                      }`} />
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Upcoming Goal Prep-Hinweise */}
          {upcomingGoals.length > 0 && (
            <div className="space-y-2">
              <p className="text-xs font-bold text-amber-400 uppercase tracking-widest flex items-center gap-1">
                <Sparkles className="w-3 h-3" /> Bevorstehend – Quest-Vorbereitung
              </p>
              {upcomingGoals.map(goal => {
                const daysUntil = moment(goal.date).diff(moment(todayStr), "days");
                const typeInfo = GOAL_TYPES.find(t => t.key === goal.type) || GOAL_TYPES[4];
                return (
                  <button key={goal.id} onClick={() => setShowPrepSuggestions(showPrepSuggestions?.id === goal.id ? null : goal)}
                    className={`w-full text-left px-4 py-3 rounded-2xl border ${typeInfo.color} flex items-center gap-3 transition-all`}>
                    <span className="text-2xl">{typeInfo.emoji}</span>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-black leading-tight truncate">{goal.title}</p>
                      <p className="text-[10px] opacity-70 mt-0.5">In {daysUntil} Tag{daysUntil !== 1 ? "en" : ""} · {moment(goal.date).format("D. MMM")}</p>
                    </div>
                    <Sparkles className="w-4 h-4 opacity-70 shrink-0" />
                  </button>
                );
              })}

              {/* Prep-Vorschläge */}
              <AnimatePresence>
                {showPrepSuggestions && (
                  <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }}
                    className="overflow-hidden">
                    <div className="bg-violet-950/30 border border-violet-700/40 rounded-2xl p-4 space-y-3">
                      <p className="text-xs font-black text-violet-300 flex items-center gap-1.5">
                        <Sparkles className="w-3.5 h-3.5" /> Vorbereitungs-Quests für „{showPrepSuggestions.title}"
                      </p>
                      {getPrepQuests(showPrepSuggestions).map((q, i) => (
                        <div key={i} className="flex items-start gap-2 text-xs">
                          <span className="text-base leading-none">{q.emoji}</span>
                          <div>
                            <p className="font-semibold text-foreground">{q.text}</p>
                            <p className="text-muted-foreground mt-0.5">{q.day} Tag{q.day !== 1 ? "e" : ""} vorher als Quest starten</p>
                          </div>
                        </div>
                      ))}
                      <p className="text-[10px] text-violet-400/70">💡 Gehe zum KI-Coach und sage: „Ich bereite mich auf {showPrepSuggestions.title} vor", um passende Quests zu erhalten.</p>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          )}

          {/* Ausgewählter Tag */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-sm font-black text-foreground flex items-center gap-2">
                  {moment(selectedDate).format("dddd, D. MMMM")}
                  {isToday && <span className="text-[10px] bg-violet-500 text-white px-2 py-0.5 rounded-full font-bold">HEUTE</span>}
                  {isPast && <span className="text-[10px] text-muted-foreground font-semibold">Vergangenheit</span>}
                </h2>
              </div>
              {/* Nur für heute und Zukunft planbar */}
              {!isPast && (
                <button onClick={() => setShowAddGoal(true)}
                  className="flex items-center gap-1.5 text-xs font-bold text-violet-400 bg-violet-500/10 border border-violet-500/30 px-3 py-1.5 rounded-xl hover:bg-violet-500/20 transition-colors min-h-[36px]">
                  <Plus className="w-3 h-3" /> Eintragen
                </button>
              )}
            </div>

            {/* Vergangene Quests (Verlauf) */}
            {isPast && selectedDayQuests.length > 0 && (
              <div className="space-y-1.5">
                <p className="text-[10px] font-bold text-emerald-400 uppercase tracking-widest flex items-center gap-1">
                  <CheckCircle2 className="w-3 h-3" /> Quest-Verlauf
                </p>
                {selectedDayQuests.map(q => (
                  <div key={q.id} className={`flex items-center gap-3 px-3 py-2.5 rounded-xl border ${
                    q.status === "completed"
                      ? "bg-emerald-950/30 border-emerald-700/30"
                      : "bg-white/5 border-white/8 opacity-50"
                  }`}>
                    <span className="text-sm">{q.status === "completed" ? "✅" : "⏸️"}</span>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-bold text-foreground truncate">{q.title}</p>
                      <p className="text-[10px] text-muted-foreground">{q.category} · {q.difficulty}</p>
                    </div>
                    {q.status === "completed" && (
                      <span className="text-[10px] font-black text-amber-400">+{q.coin_reward} 🪙</span>
                    )}
                  </div>
                ))}
              </div>
            )}

            {/* Termine / Ziele */}
            {selectedDayGoals.length > 0 ? (
              <div className="space-y-2">
                {!isPast && (
                  <p className="text-[10px] font-bold text-violet-400 uppercase tracking-widest flex items-center gap-1">
                    <Calendar className="w-3 h-3" /> Geplante Termine
                  </p>
                )}
                {selectedDayGoals.map(goal => {
                  const typeInfo = GOAL_TYPES.find(t => t.key === goal.type) || GOAL_TYPES[4];
                  return (
                    <motion.div key={goal.id} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }}
                      className={`flex items-center gap-3 px-4 py-3 rounded-2xl border ${typeInfo.color}`}>
                      <span className="text-xl shrink-0">{typeInfo.emoji}</span>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-black truncate">{goal.title}</p>
                        <div className="flex items-center gap-2 mt-0.5">
                          {goal.time && (
                            <span className="text-[10px] opacity-80 flex items-center gap-0.5">
                              <Clock className="w-2.5 h-2.5" /> {goal.time}
                            </span>
                          )}
                          {goal.description && <p className="text-[10px] opacity-70 truncate">{goal.description}</p>}
                        </div>
                        <p className="text-[10px] opacity-60 mt-0.5">{typeInfo.label}</p>
                      </div>
                      {!isPast && (
                        <button onClick={() => removeGoal(goal.id)} aria-label="Entfernen"
                          className="w-11 h-11 flex items-center justify-center opacity-50 hover:opacity-100 -mr-2 shrink-0 transition-opacity">
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </motion.div>
                  );
                })}
              </div>
            ) : (
              <p className="text-xs text-muted-foreground/60 italic text-center py-4">
                {isPast
                  ? selectedDayQuests.length === 0 ? "Keine Aktivitäten an diesem Tag" : ""
                  : "Noch keine Termine oder Ziele für diesen Tag"}
              </p>
            )}

            {isPast && selectedDayGoals.length === 0 && selectedDayQuests.length === 0 && (
              <p className="text-xs text-muted-foreground/60 italic text-center py-4">Keine Aktivitäten an diesem Tag</p>
            )}
          </div>
        </div>
      </PullToRefresh>

      {/* Add Goal Modal */}
      <AnimatePresence>
        {showAddGoal && (
          <div className="fixed inset-0 z-50 flex items-end justify-center">
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="absolute inset-0 bg-black/60 backdrop-blur-sm"
              onClick={() => setShowAddGoal(false)} />
            <motion.div initial={{ y: "100%" }} animate={{ y: 0 }} exit={{ y: "100%" }}
              transition={{ type: "spring", damping: 28, stiffness: 260 }}
              className="relative w-full max-w-lg bg-card border-t border-white/10 rounded-t-3xl p-6 pb-12 space-y-4 z-10 max-h-[85vh] overflow-y-auto">

              <div className="flex items-center justify-between">
                <h2 className="text-lg font-black text-foreground flex items-center gap-2">
                  <Calendar className="w-5 h-5 text-violet-400" />
                  Termin / Ziel eintragen
                </h2>
                <button onClick={() => setShowAddGoal(false)}
                  className="w-9 h-9 rounded-full bg-white/10 flex items-center justify-center">
                  <X className="w-4 h-4" />
                </button>
              </div>

              <p className="text-xs text-muted-foreground">{moment(selectedDate).format("dddd, D. MMMM YYYY")}</p>

              {/* Titel */}
              <input
                type="text"
                placeholder="Was ist der Termin / das Ziel?"
                value={form.title}
                onChange={e => setForm(f => ({ ...f, title: e.target.value }))}
                className="w-full bg-background border border-white/10 rounded-2xl px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground outline-none focus:border-violet-500/60"
              />

              {/* Uhrzeit */}
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-muted-foreground shrink-0" />
                <input
                  type="time"
                  value={form.time}
                  onChange={e => setForm(f => ({ ...f, time: e.target.value }))}
                  className="flex-1 bg-background border border-white/10 rounded-2xl px-4 py-3 text-sm text-foreground outline-none focus:border-violet-500/60"
                />
                <span className="text-xs text-muted-foreground">optional</span>
              </div>

              {/* Beschreibung */}
              <textarea
                placeholder="Details (optional)"
                value={form.description}
                onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
                rows={2}
                className="w-full bg-background border border-white/10 rounded-2xl px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground outline-none focus:border-violet-500/60 resize-none"
              />

              {/* Typ */}
              <div>
                <p className="text-xs font-bold text-muted-foreground mb-2">Art des Eintrags</p>
                <div className="grid grid-cols-3 gap-2">
                  {GOAL_TYPES.map(t => (
                    <button key={t.key} onClick={() => setForm(f => ({ ...f, type: t.key }))}
                      className={`flex flex-col items-center gap-1 py-2.5 rounded-2xl border text-xs font-bold transition-all ${
                        form.type === t.key ? t.color : "bg-white/5 border-white/10 text-muted-foreground"
                      }`}>
                      <span className="text-lg">{t.emoji}</span>
                      {t.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Quest-Vorbereitung Kategorie */}
              <div>
                <p className="text-xs font-bold text-muted-foreground mb-2 flex items-center gap-1">
                  <Sparkles className="w-3 h-3 text-violet-400" /> Vorbereitungs-Quests (Kategorie)
                </p>
                <div className="flex flex-wrap gap-2">
                  <button onClick={() => setForm(f => ({ ...f, related_category: "" }))}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-all ${!form.related_category ? "bg-violet-600 text-white border-transparent" : "bg-white/5 border-white/10 text-muted-foreground"}`}>
                    Keine
                  </button>
                  {PREP_CATEGORIES.map(c => (
                    <button key={c.key} onClick={() => setForm(f => ({ ...f, related_category: c.key }))}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-all ${form.related_category === c.key ? "bg-violet-600 text-white border-transparent" : "bg-white/5 border-white/10 text-muted-foreground"}`}>
                      {c.emoji} {c.label}
                    </button>
                  ))}
                </div>
              </div>

              <button onClick={addGoal} disabled={!form.title.trim()}
                className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-violet-600 to-indigo-600 text-white font-black text-sm disabled:opacity-40 min-h-[52px]">
                Eintragen
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}