import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ChevronLeft, ChevronRight, Plus, Trash2, Calendar, X, Sparkles, Clock, CheckCircle2, AlertTriangle } from "lucide-react";
import moment from "moment";
import "moment/locale/de";
import { UserProfileRepo, CalendarGoalRepo, QuestRepo, EventPrepPlanRepo } from "@/services/db";
import auth from "@/services/auth";
import PullToRefresh from "@/components/ui/PullToRefresh";
import EventPrepModal from "@/components/planner/EventPrepModal";
import PrepPlanCard from "@/components/planner/PrepPlanCard";

moment.locale("de");

const GOAL_TYPES = [
  { key: "pruefung",   label: "Prüfung",    emoji: "📝", color: "text-red-400 bg-red-950/40 border-red-700/40",         dotColor: "bg-red-400" },
  { key: "termin",     label: "Termin",     emoji: "📅", color: "text-blue-400 bg-blue-950/40 border-blue-700/40",       dotColor: "bg-blue-400" },
  { key: "training",   label: "Training",   emoji: "💪", color: "text-orange-400 bg-orange-950/40 border-orange-700/40", dotColor: "bg-orange-400" },
  { key: "lernen",     label: "Lernen",     emoji: "📚", color: "text-emerald-400 bg-emerald-950/40 border-emerald-700/40", dotColor: "bg-emerald-400" },
  { key: "ziel",       label: "Ziel",       emoji: "🎯", color: "text-violet-400 bg-violet-950/40 border-violet-700/40", dotColor: "bg-violet-400" },
  { key: "event",      label: "Event",      emoji: "🎉", color: "text-amber-400 bg-amber-950/40 border-amber-700/40",   dotColor: "bg-amber-400" },
  { key: "erinnerung", label: "Erinnerung", emoji: "🔔", color: "text-sky-400 bg-sky-950/40 border-sky-700/40",         dotColor: "bg-sky-400" },
  { key: "sonstiges",  label: "Sonstiges",  emoji: "📌", color: "text-slate-400 bg-slate-800/40 border-slate-700/40",  dotColor: "bg-slate-400" },
];

const PRIORITY_OPTS = [
  { key: "niedrig", label: "Niedrig", color: "bg-slate-800/40 border-slate-600/40 text-slate-400" },
  { key: "mittel",  label: "Mittel",  color: "bg-amber-950/40 border-amber-700/40 text-amber-400" },
  { key: "hoch",    label: "Hoch",    color: "bg-red-950/40 border-red-700/40 text-red-400" },
];

const WEEKDAYS = ["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"];

export default function Planner() {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [goals, setGoals] = useState([]);
  const [prepPlans, setPrepPlans] = useState([]);
  const [currentMonth, setCurrentMonth] = useState(moment().startOf("month"));
  const [selectedDate, setSelectedDate] = useState(moment().format("YYYY-MM-DD"));
  const [showAddGoal, setShowAddGoal] = useState(false);
  const [prepModalGoal, setPrepModalGoal] = useState(null); // goal für KI-Modal
  const [loading, setLoading] = useState(true);
  const [pastQuests, setPastQuests] = useState([]);
  const [form, setForm] = useState({
    title: "", description: "", type: "termin", time: "",
    priority: "mittel", related_category: "",
  });

  useEffect(() => { init(); }, []);

  const init = async () => {
    const u = await auth.me();
    setUser(u);
    const profiles = await UserProfileRepo.filter({ created_by: u.email });
    const prof = profiles[0] ?? null;
    setProfile(prof);
    const [g, pq, plans] = await Promise.all([
      CalendarGoalRepo.filter({ user_email: u.email }, "-date", 200),
      QuestRepo.filter({ user_email: u.email }, "-date", 100),
      EventPrepPlanRepo.filter({ user_email: u.email, status: "active" }, "-created_date", 20),
    ]);
    setGoals(g);
    setPastQuests(pq);
    setPrepPlans(plans);
    setLoading(false);
  };

  const handleRefresh = async () => {
    if (!user) return;
    const [g, pq, plans] = await Promise.all([
      CalendarGoalRepo.filter({ user_email: user.email }, "-date", 200),
      QuestRepo.filter({ user_email: user.email }, "-date", 100),
      EventPrepPlanRepo.filter({ user_email: user.email, status: "active" }, "-created_date", 20),
    ]);
    setGoals(g);
    setPastQuests(pq);
    setPrepPlans(plans);
  };

  const addGoal = async () => {
    if (!user || !form.title.trim()) return;
    const tempId = `temp_${Date.now()}`;
    const optimistic = {
      id: tempId, user_email: user.email,
      title: form.title, description: form.description,
      type: form.type, time: form.time || null,
      date: selectedDate, priority: form.priority,
      related_category: form.related_category,
    };
    setGoals(prev => [...prev, optimistic]);
    setShowAddGoal(false);
    setForm({ title: "", description: "", type: "termin", time: "", priority: "mittel", related_category: "" });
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

  // Aktive Pläne (nächste 60 Tage)
  const activePlans = prepPlans.filter(p => moment(p.goal_date).diff(moment(todayStr), "days") >= 0);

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
                const dayGoals = goals.filter(g => g.date === dateStr);
                const hasGoal = dayGoals.length > 0;
                const hasPruefung = dayGoals.some(g => g.type === "pruefung");
                const hasHigh = dayGoals.some(g => g.priority === "hoch");
                const dayNum = moment(dateStr).date();
                const hasCompletedQuest = pastQuests.some(q => q.date === dateStr && q.status === "completed");
                // Haupt-Ereignistyp des Tages → Farbe
                const mainGoalType = dayGoals.length > 0
                  ? GOAL_TYPES.find(t => t.key === dayGoals[0].type) || GOAL_TYPES[7]
                  : null;
                // Prep-Tag: liegt dieser Tag im Vorbereitungszeitraum eines Plans?
                const prepPlanForDay = prepPlans.find(p =>
                  dateStr >= p.prep_start_date && dateStr <= (p.prep_end_date || p.goal_date)
                );
                // Farbe des verknüpften Ereignisses für Prep-Strich
                const prepEventType = prepPlanForDay
                  ? GOAL_TYPES.find(t => t.key === prepPlanForDay.goal_type) || GOAL_TYPES[7]
                  : null;

                return (
                  <button key={dateStr} onClick={() => setSelectedDate(dateStr)}
                    className={`relative aspect-square flex flex-col items-center justify-center rounded-xl transition-all text-sm font-semibold
                      ${isSelected ? "bg-violet-500 text-white shadow-lg shadow-violet-900/40" :
                        isTodayCell ? "bg-violet-500/20 text-violet-300 border border-violet-500/40" :
                        hasPruefung && !isPastCell ? "bg-red-950/30 text-red-300 border border-red-800/40" :
                        hasHigh && !isPastCell ? "bg-amber-950/20 text-amber-200 border border-amber-700/30" :
                        isPastCell ? "opacity-40 text-muted-foreground" :
                        "hover:bg-white/8 text-foreground"}`}
                  >
                    {dayNum}
                    {/* Markierungen unter der Ziffer */}
                    <div className="absolute bottom-1 left-1/2 -translate-x-1/2 flex gap-0.5">
                      {hasCompletedQuest && <span className="w-3.5 h-0.5 rounded-full bg-emerald-400" />}
                      {hasGoal && !isSelected && (
                        <span className={`w-1.5 h-1.5 rounded-full ${mainGoalType?.dotColor || "bg-violet-400"}`} />
                      )}
                      {prepPlanForDay && !isSelected && (
                        <span className={`w-3.5 h-0.5 rounded-full opacity-80 ${prepEventType?.dotColor || "bg-violet-300"}`} />
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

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
                  const typeInfo = GOAL_TYPES.find(t => t.key === goal.type) || GOAL_TYPES[7];
                  const daysUntil = moment(goal.date).diff(moment(todayStr), "days");
                  const canPrep = !isPast && daysUntil >= 2;
                  const linkedPlan = prepPlans.find(p => p.goal_id === goal.id);

                  return (
                    <motion.div key={goal.id} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }}
                      className={`rounded-2xl border ${typeInfo.color} overflow-hidden`}>
                      <div className="flex items-center gap-3 px-4 py-3">
                        <span className="text-xl shrink-0">{typeInfo.emoji}</span>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <p className="text-sm font-black truncate">{goal.title}</p>
                            {goal.priority === "hoch" && (
                              <AlertTriangle className="w-3 h-3 text-red-400 shrink-0" />
                            )}
                            {goal.has_prep_plan && (
                              <Sparkles className="w-3 h-3 text-violet-400 shrink-0" />
                            )}
                          </div>
                          <div className="flex items-center gap-2 mt-0.5 flex-wrap">
                            {goal.time && (
                              <span className="text-[10px] opacity-80 flex items-center gap-0.5">
                                <Clock className="w-2.5 h-2.5" /> {goal.time}
                              </span>
                            )}
                            {goal.description && <p className="text-[10px] opacity-70 truncate max-w-[140px]">{goal.description}</p>}
                            {goal.priority && goal.priority !== "mittel" && (
                              <span className="text-[10px] font-bold opacity-80">
                                {goal.priority === "hoch" ? "⚠️ Hoch" : ""}
                              </span>
                            )}
                          </div>
                          <p className="text-[10px] opacity-60 mt-0.5">{typeInfo.label}</p>
                        </div>
                        {!isPast && (
                          <button onClick={() => removeGoal(goal.id)} aria-label="Entfernen"
                            className="w-11 h-11 flex items-center justify-center opacity-50 hover:opacity-100 -mr-2 shrink-0 transition-opacity">
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>

                      {/* KI-Vorbereitung Button */}
                      {canPrep && !goal.has_prep_plan && (
                        <button onClick={() => setPrepModalGoal(goal)}
                          className="w-full flex items-center justify-center gap-2 py-2.5 border-t border-white/10 text-xs font-black bg-violet-600/20 hover:bg-violet-600/30 transition-colors text-violet-300">
                          <Sparkles className="w-3.5 h-3.5" />
                          Mit KI vorbereiten
                        </button>
                      )}

                      {/* Plan vorhanden */}
                      {goal.has_prep_plan && linkedPlan && (
                        <div className="flex items-center justify-center gap-2 py-2 border-t border-white/10 bg-violet-950/20">
                          <Sparkles className="w-3 h-3 text-violet-400" />
                          <span className="text-[10px] font-bold text-violet-300">
                            Vorbereitungsplan aktiv · {linkedPlan.completed_quest_count}/{linkedPlan.total_quest_count} Quests
                          </span>
                        </div>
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

          {/* Aktive Vorbereitungspläne */}
          {activePlans.length > 0 && (
            <div className="space-y-3">
              <div className="flex items-center gap-2 pt-1">
                <Sparkles className="w-3.5 h-3.5 text-violet-400" />
                <p className="text-xs font-bold text-violet-400 uppercase tracking-widest">
                  Aktive Vorbereitungspläne
                </p>
                <span className="ml-auto text-[10px] font-black bg-violet-500/20 text-violet-300 px-2 py-0.5 rounded-full border border-violet-500/30">
                  {activePlans.length}
                </span>
              </div>
              <div className="bg-violet-950/20 border border-violet-500/25 rounded-2xl p-3 space-y-2.5">
                {activePlans.map(plan => (
                  <PrepPlanCard key={plan.id} plan={plan} onUpdate={handleRefresh} />
                ))}
              </div>
            </div>
          )}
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
              className="relative w-full max-w-lg bg-card border-t border-white/10 rounded-t-3xl p-6 pb-12 space-y-4 z-10 max-h-[90vh] overflow-y-auto">

              <div className="flex items-center justify-between">
                <h2 className="text-lg font-black text-foreground flex items-center gap-2">
                  <Calendar className="w-5 h-5 text-violet-400" />
                  Termin eintragen
                </h2>
                <button onClick={() => setShowAddGoal(false)}
                  className="w-9 h-9 rounded-full bg-white/10 flex items-center justify-center">
                  <X className="w-4 h-4" />
                </button>
              </div>

              <p className="text-xs text-muted-foreground">{moment(selectedDate).format("dddd, D. MMMM YYYY")}</p>

              {/* Titel */}
              <input type="text" placeholder="Was ist der Termin / das Ziel?"
                value={form.title}
                onChange={e => setForm(f => ({ ...f, title: e.target.value }))}
                className="w-full bg-background border border-white/10 rounded-2xl px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground outline-none focus:border-violet-500/60"
              />

              {/* Uhrzeit */}
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-muted-foreground shrink-0" />
                <input type="time" value={form.time}
                  onChange={e => setForm(f => ({ ...f, time: e.target.value }))}
                  className="flex-1 bg-background border border-white/10 rounded-2xl px-4 py-3 text-sm text-foreground outline-none focus:border-violet-500/60"
                />
                <span className="text-xs text-muted-foreground">optional</span>
              </div>

              {/* Beschreibung */}
              <textarea placeholder="Details (optional)"
                value={form.description}
                onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
                rows={2}
                className="w-full bg-background border border-white/10 rounded-2xl px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground outline-none focus:border-violet-500/60 resize-none"
              />

              {/* Typ */}
              <div>
                <p className="text-xs font-bold text-muted-foreground mb-2">Art des Eintrags</p>
                <div className="grid grid-cols-4 gap-2">
                  {GOAL_TYPES.map(t => (
                    <button key={t.key} onClick={() => setForm(f => ({ ...f, type: t.key }))}
                      className={`flex flex-col items-center gap-1 py-2 rounded-2xl border text-[10px] font-bold transition-all ${
                        form.type === t.key ? t.color : "bg-white/5 border-white/10 text-muted-foreground"
                      }`}>
                      <span className="text-base">{t.emoji}</span>
                      {t.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Priorität */}
              <div>
                <p className="text-xs font-bold text-muted-foreground mb-2">Priorität</p>
                <div className="flex gap-2">
                  {PRIORITY_OPTS.map(p => (
                    <button key={p.key} onClick={() => setForm(f => ({ ...f, priority: p.key }))}
                      className={`flex-1 py-2 rounded-xl text-xs font-bold border transition-all ${
                        form.priority === p.key ? p.color : "bg-white/5 border-white/10 text-muted-foreground"
                      }`}>
                      {p.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* KI-Hinweis */}
              {(isFuture || isToday) && moment(selectedDate).diff(todayStr, "days") >= 2 && (
                <div className="bg-violet-950/30 border border-violet-700/30 rounded-xl p-3 flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-violet-400 shrink-0" />
                  <p className="text-[11px] text-violet-300">
                    Nach dem Eintragen kannst du mit <strong>„Mit KI vorbereiten"</strong> einen personalisierten Vorbereitungsplan erstellen lassen.
                  </p>
                </div>
              )}

              <button onClick={addGoal} disabled={!form.title.trim()}
                className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-violet-600 to-indigo-600 text-white font-black text-sm disabled:opacity-40 min-h-[52px]">
                Eintragen
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* KI-Vorbereitungs-Modal */}
      <AnimatePresence>
        {prepModalGoal && (
          <EventPrepModal
            goal={prepModalGoal}
            profile={profile}
            onClose={() => setPrepModalGoal(null)}
            onPlanCreated={(plan) => {
              setPrepPlans(prev => [...prev, plan]);
              setGoals(prev => prev.map(g =>
                g.id === prepModalGoal.id ? { ...g, has_prep_plan: true, prep_plan_id: plan.id } : g
              ));
            }}
          />
        )}
      </AnimatePresence>
    </>
  );
}