import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { ChevronLeft, ChevronRight, Plus, Trash2, Search } from "lucide-react";
import moment from "moment";
import "moment/locale/de";
import { base44 } from "@/api/base44Client";
import { UserProfileRepo, ChallengeTemplateRepo } from "@/services/db";
import auth from "@/services/auth";
import BottomSheet from "@/components/ui/BottomSheet";
import PullToRefresh from "@/components/ui/PullToRefresh";

moment.locale("de");

const DIFF_COLORS = {
  leicht: "bg-emerald-500/20 border-emerald-500/40 text-emerald-400",
  mittel: "bg-amber-500/20 border-amber-500/40 text-amber-400",
  schwer: "bg-red-500/20 border-red-500/40 text-red-400",
};

const CAT_EMOJIS = {
  fitness: "💪", gesundheit: "❤️", ernaehrung: "🥗", schlaf: "🌙",
  lernen: "📚", schule: "🎓", produktivitaet: "⚡", fokus: "🎯",
  zeitmanagement: "⏰", lesen: "📖", kreativitaet: "🎨", achtsamkeit: "🧘",
  meditation: "🌸", soziales: "🤝", selbstbewusstsein: "💎",
  disziplin: "🔥", ordnung: "📋", finanzen: "💰", hobbys: "🌟",
  persoenliche_ziele: "🧭",
};

const WEEKDAYS = ["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"];

export default function Planner() {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [planned, setPlanned] = useState([]);
  const [templates, setTemplates] = useState([]);
  const [currentMonth, setCurrentMonth] = useState(moment().startOf("month"));
  const [selectedDate, setSelectedDate] = useState(moment().format("YYYY-MM-DD"));
  const [showQuestPicker, setShowQuestPicker] = useState(false);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => { init(); }, []);

  const init = async () => {
    const u = await auth.me();
    setUser(u);
    const profiles = await UserProfileRepo.filter({ created_by: u.email });
    if (profiles.length > 0) setProfile(profiles[0]);
    const [p, t] = await Promise.all([
      base44.entities.PlannedChallenge.filter({ user_email: u.email }, "-planned_date", 200),
      ChallengeTemplateRepo.filter({ active: true }),
    ]);
    setPlanned(p);
    setTemplates(t);
    setLoading(false);
  };

  const addPlan = async (template) => {
    if (!user) return;
    const mult = { leicht: 1, mittel: 1.5, schwer: 2.2 }[template.difficulty] || 1;
    // Optimistic update
    const tempId = `temp_${Date.now()}`;
    const optimistic = {
      id: tempId,
      user_email: user.email,
      template_id: template.id,
      title: template.title,
      description: template.description || "",
      category: template.category,
      difficulty: template.difficulty,
      planned_date: selectedDate,
      estimated_minutes: template.estimated_minutes || 10,
      coin_reward: Math.round((template.base_coin_reward || 10) * mult),
      xp_reward: Math.round((template.base_xp_reward || 15) * mult),
      status: "planned",
    };
    setPlanned(prev => [...prev, optimistic]);
    setShowQuestPicker(false);
    setSearch("");
    const saved = await base44.entities.PlannedChallenge.create(optimistic);
    setPlanned(prev => prev.map(p => p.id === tempId ? saved : p));
  };

  const handleRefresh = async () => {
    if (!user) return;
    const p = await base44.entities.PlannedChallenge.filter({ user_email: user.email }, "-planned_date", 200);
    setPlanned(p);
  };

  const removePlan = async (id) => {
    await base44.entities.PlannedChallenge.delete(id);
    setPlanned(prev => prev.filter(p => p.id !== id));
  };

  const filteredTemplates = templates.filter(t => {
    const goals = profile?.goals || [];
    const matchesGoal = goals.length === 0 || goals.includes(t.category);
    const matchesSearch = search.trim() === "" || t.title.toLowerCase().includes(search.toLowerCase());
    return matchesGoal && matchesSearch;
  });

  // Kalender-Berechnung
  const monthStart = moment(currentMonth).startOf("month");
  const monthEnd = moment(currentMonth).endOf("month");
  const startPad = (monthStart.isoWeekday() - 1 + 7) % 7; // Mo=0
  const daysInMonth = monthEnd.date();
  const totalCells = Math.ceil((startPad + daysInMonth) / 7) * 7;
  const cells = Array.from({ length: totalCells }, (_, i) => {
    const dayNum = i - startPad + 1;
    if (dayNum < 1 || dayNum > daysInMonth) return null;
    return moment(currentMonth).date(dayNum).format("YYYY-MM-DD");
  });

  const todayStr = moment().format("YYYY-MM-DD");
  const selectedDayPlanned = planned.filter(p => p.planned_date === selectedDate);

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
    <div className="max-w-lg mx-auto px-4 pt-5 pb-6 space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs font-semibold text-violet-400 uppercase tracking-widest">Monatsplan</p>
          <h1 className="text-2xl font-bold text-foreground mt-1">Kalender</h1>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setCurrentMonth(m => moment(m).subtract(1, "month").startOf("month"))}
            aria-label="Vorheriger Monat"
            className="w-11 h-11 rounded-full bg-card border border-white/10 flex items-center justify-center hover:border-violet-500/40 transition-colors"
          >
            <ChevronLeft className="w-4 h-4 text-muted-foreground" />
          </button>
          <span className="text-sm font-bold text-foreground min-w-[100px] text-center">
            {currentMonth.format("MMMM YYYY")}
          </span>
          <button
            onClick={() => setCurrentMonth(m => moment(m).add(1, "month").startOf("month"))}
            aria-label="Nächster Monat"
            className="w-11 h-11 rounded-full bg-card border border-white/10 flex items-center justify-center hover:border-violet-500/40 transition-colors"
          >
            <ChevronRight className="w-4 h-4 text-muted-foreground" />
          </button>
        </div>
      </div>

      {/* Monatskalender */}
      <div className="bg-card border border-white/10 rounded-2xl p-4">
        {/* Wochentag-Header */}
        <div className="grid grid-cols-7 mb-2">
          {WEEKDAYS.map(d => (
            <div key={d} className="text-center text-[10px] font-bold text-muted-foreground py-1">{d}</div>
          ))}
        </div>
        {/* Tage */}
        <div className="grid grid-cols-7 gap-0.5">
          {cells.map((dateStr, idx) => {
            if (!dateStr) return <div key={idx} />;
            const isToday = dateStr === todayStr;
            const isSelected = dateStr === selectedDate;
            const hasPlan = planned.some(p => p.planned_date === dateStr);
            const dayNum = moment(dateStr).date();

            return (
              <button
                key={dateStr}
                onClick={() => setSelectedDate(dateStr)}
                className={`relative aspect-square flex flex-col items-center justify-center rounded-xl transition-all text-sm font-semibold
                  ${isSelected ? "bg-violet-500 text-white shadow-lg shadow-violet-900/40" :
                    isToday ? "bg-violet-500/20 text-violet-300 border border-violet-500/40" :
                    "hover:bg-white/8 text-foreground"}`}
              >
                {dayNum}
                {hasPlan && !isSelected && (
                  <span className="absolute bottom-1 left-1/2 -translate-x-1/2 w-1 h-1 rounded-full bg-violet-400" />
                )}
                {hasPlan && isSelected && (
                  <span className="absolute bottom-1 left-1/2 -translate-x-1/2 w-1 h-1 rounded-full bg-white" />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Ausgewählter Tag */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-black text-foreground">
            {moment(selectedDate).format("dddd, D. MMMM")}
            {selectedDate === todayStr && <span className="ml-2 text-xs text-violet-400 font-semibold">Heute</span>}
          </h2>
          <button
            onClick={() => setShowQuestPicker(true)}
            className="flex items-center gap-1.5 text-xs font-bold text-violet-400 bg-violet-500/10 border border-violet-500/30 px-3 py-1.5 rounded-xl hover:bg-violet-500/20 transition-colors"
          >
            <Plus className="w-3 h-3" /> Quest hinzufügen
          </button>
        </div>

        {/* Geplante Quests für diesen Tag */}
        {selectedDayPlanned.length > 0 ? (
          <div className="space-y-2">
            {selectedDayPlanned.map(p => (
              <motion.div
                key={p.id}
                initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }}
                className={`flex items-center gap-2 px-3 py-2.5 rounded-xl border text-xs ${DIFF_COLORS[p.difficulty] || "bg-white/5 border-white/10 text-foreground"}`}>
                <span>{CAT_EMOJIS[p.category] || "⚡"}</span>
                <span className="flex-1 font-semibold truncate">{p.title}</span>
                <span className="text-[10px] opacity-70">{p.estimated_minutes}min</span>
                <button
                  onClick={() => removePlan(p.id)}
                  aria-label={`${p.title} entfernen`}
                  className="w-11 h-11 flex items-center justify-center opacity-50 hover:opacity-100 transition-opacity -mr-2 shrink-0"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </motion.div>
            ))}
          </div>
        ) : (
          <p className="text-xs text-muted-foreground/60 italic text-center py-4">
            Noch keine Quests für diesen Tag
          </p>
        )}
      </div>
    </div>
    </PullToRefresh>

    {/* Quest-Picker BottomSheet */}
    <BottomSheet
      open={showQuestPicker}
      onClose={() => { setShowQuestPicker(false); setSearch(""); }}
      title={`Quest hinzufügen – ${moment(selectedDate).format("D. MMM")}`}
    >
      {/* Search input */}
      <div className="relative mb-2">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
        <input
          type="text"
          placeholder="Challenge suchen…"
          value={search}
          onChange={e => setSearch(e.target.value)}
          className="w-full text-xs bg-background border border-white/10 rounded-xl pl-8 pr-3 py-2.5 text-foreground placeholder:text-muted-foreground outline-none focus:border-violet-500/50"
          autoFocus
        />
      </div>
      <div className="max-h-[40vh] overflow-y-auto space-y-1 no-scrollbar">
        {filteredTemplates.slice(0, 25).map(t => (
          <button key={t.id} onClick={() => addPlan(t)}
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl bg-background border border-white/10 hover:border-violet-500/40 active:bg-white/5 transition-colors text-left">
            <span className="text-lg leading-none">{CAT_EMOJIS[t.category] || "⚡"}</span>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-foreground truncate">{t.title}</p>
              <p className="text-[10px] text-muted-foreground">{t.estimated_minutes}min · {t.difficulty}</p>
            </div>
            <Plus className="w-4 h-4 text-violet-400 shrink-0" />
          </button>
        ))}
        {filteredTemplates.length === 0 && (
          <p className="text-xs text-muted-foreground text-center py-6">Keine Challenges gefunden</p>
        )}
      </div>
    </BottomSheet>
    </>
  );
}