import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ChevronLeft, ChevronRight, Plus, X, Trash2 } from "lucide-react";
import moment from "moment";
import "moment/locale/de";
import { base44 } from "@/api/base44Client";
import { UserProfileRepo, ChallengeTemplateRepo } from "@/services/db";
import auth from "@/services/auth";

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

export default function Planner() {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [planned, setPlanned] = useState([]);
  const [templates, setTemplates] = useState([]);
  const [weekStart, setWeekStart] = useState(moment().startOf("isoWeek"));
  const [addingFor, setAddingFor] = useState(null); // date string
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => { init(); }, []);

  const init = async () => {
    const u = await auth.me();
    setUser(u);
    const profiles = await UserProfileRepo.filter({ created_by: u.email });
    if (profiles.length > 0) setProfile(profiles[0]);
    const [p, t] = await Promise.all([
      base44.entities.PlannedChallenge.filter({ user_email: u.email }, "-planned_date", 100),
      ChallengeTemplateRepo.filter({ active: true }),
    ]);
    setPlanned(p);
    setTemplates(t);
    setLoading(false);
  };

  const weekDays = Array.from({ length: 7 }, (_, i) =>
    moment(weekStart).add(i, "days")
  );

  const addPlan = async (template, date) => {
    if (!user) return;
    const mult = { leicht: 1, mittel: 1.5, schwer: 2.2 }[template.difficulty] || 1;
    const newPlan = await base44.entities.PlannedChallenge.create({
      user_email: user.email,
      template_id: template.id,
      title: template.title,
      description: template.description || "",
      category: template.category,
      difficulty: template.difficulty,
      planned_date: date,
      estimated_minutes: template.estimated_minutes || 10,
      coin_reward: Math.round((template.base_coin_reward || 10) * mult),
      xp_reward: Math.round((template.base_xp_reward || 15) * mult),
      status: "planned",
    });
    setPlanned(prev => [...prev, newPlan]);
    setAddingFor(null);
    setSearch("");
  };

  const removePlan = async (id) => {
    await base44.entities.PlannedChallenge.delete(id);
    setPlanned(prev => prev.filter(p => p.id !== id));
  };

  const filteredTemplates = templates.filter(t => {
    const goals = profile?.goals || [];
    const matchesGoal = goals.length === 0 || goals.includes(t.category);
    const matchesSearch = search.trim() === "" || t.title.toLowerCase().includes(search.toLowerCase()) || t.category.includes(search.toLowerCase());
    return matchesGoal && matchesSearch;
  });

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[70vh]">
        <div className="w-8 h-8 border-2 border-violet-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="max-w-lg mx-auto px-4 pt-5 pb-6 space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs font-semibold text-violet-400 uppercase tracking-widest">Wochenplan</p>
          <h1 className="text-2xl font-bold text-foreground mt-1">Kalender</h1>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={() => setWeekStart(prev => moment(prev).subtract(1, "week"))}
            className="w-8 h-8 rounded-full bg-card border border-white/10 flex items-center justify-center hover:border-violet-500/40 transition-colors">
            <ChevronLeft className="w-4 h-4 text-muted-foreground" />
          </button>
          <span className="text-xs font-semibold text-muted-foreground whitespace-nowrap">
            {weekStart.format("D. MMM")} – {moment(weekStart).add(6, "days").format("D. MMM")}
          </span>
          <button onClick={() => setWeekStart(prev => moment(prev).add(1, "week"))}
            className="w-8 h-8 rounded-full bg-card border border-white/10 flex items-center justify-center hover:border-violet-500/40 transition-colors">
            <ChevronRight className="w-4 h-4 text-muted-foreground" />
          </button>
        </div>
      </div>

      {/* Week Grid */}
      <div className="space-y-3">
        {weekDays.map(day => {
          const dateStr = day.format("YYYY-MM-DD");
          const isToday = dateStr === moment().format("YYYY-MM-DD");
          const dayPlanned = planned.filter(p => p.planned_date === dateStr);

          return (
            <div key={dateStr} className={`rounded-2xl border p-3 ${isToday ? "border-violet-500/50 bg-violet-500/5" : "border-white/10 bg-card"}`}>
              {/* Day header */}
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  {isToday && <span className="w-2 h-2 rounded-full bg-violet-500" />}
                  <span className={`text-sm font-bold ${isToday ? "text-violet-400" : "text-foreground"}`}>
                    {day.format("dddd")}
                  </span>
                  <span className="text-xs text-muted-foreground">{day.format("D. MMM")}</span>
                </div>
                <button
                  onClick={() => setAddingFor(addingFor === dateStr ? null : dateStr)}
                  className="w-6 h-6 rounded-full bg-violet-500/20 flex items-center justify-center hover:bg-violet-500/40 transition-colors"
                >
                  {addingFor === dateStr ? <X className="w-3 h-3 text-violet-400" /> : <Plus className="w-3 h-3 text-violet-400" />}
                </button>
              </div>

              {/* Planned items */}
              {dayPlanned.length > 0 && (
                <div className="space-y-1.5 mb-2">
                  {dayPlanned.map(p => (
                    <div key={p.id} className={`flex items-center gap-2 px-2.5 py-1.5 rounded-xl border text-xs ${DIFF_COLORS[p.difficulty] || "bg-white/5 border-white/10 text-foreground"}`}>
                      <span>{CAT_EMOJIS[p.category] || "⚡"}</span>
                      <span className="flex-1 font-medium truncate">{p.title}</span>
                      <span className="text-[10px] opacity-70">{p.estimated_minutes}min</span>
                      <button onClick={() => removePlan(p.id)} className="opacity-50 hover:opacity-100 transition-opacity">
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              {dayPlanned.length === 0 && addingFor !== dateStr && (
                <p className="text-xs text-muted-foreground/50 italic">Noch nichts geplant</p>
              )}

              {/* Template picker */}
              <AnimatePresence>
                {addingFor === dateStr && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={{ opacity: 0, height: 0 }}
                    className="overflow-hidden"
                  >
                    <input
                      type="text"
                      placeholder="Challenge suchen…"
                      value={search}
                      onChange={e => setSearch(e.target.value)}
                      className="w-full text-xs bg-background border border-white/10 rounded-xl px-3 py-2 text-foreground placeholder:text-muted-foreground outline-none focus:border-violet-500/50 mb-2 mt-1"
                      autoFocus
                    />
                    <div className="max-h-48 overflow-y-auto space-y-1 no-scrollbar">
                      {filteredTemplates.slice(0, 20).map(t => (
                        <button
                          key={t.id}
                          onClick={() => addPlan(t, dateStr)}
                          className="w-full flex items-center gap-2 px-2.5 py-2 rounded-xl bg-background border border-white/10 hover:border-violet-500/40 transition-colors text-left"
                        >
                          <span className="text-sm">{CAT_EMOJIS[t.category] || "⚡"}</span>
                          <div className="flex-1 min-w-0">
                            <p className="text-xs font-semibold text-foreground truncate">{t.title}</p>
                            <p className="text-[10px] text-muted-foreground">{t.estimated_minutes}min · {t.difficulty}</p>
                          </div>
                          <Plus className="w-3.5 h-3.5 text-violet-400 shrink-0" />
                        </button>
                      ))}
                      {filteredTemplates.length === 0 && (
                        <p className="text-xs text-muted-foreground text-center py-3">Keine Challenges gefunden</p>
                      )}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          );
        })}
      </div>
    </div>
  );
}