import { useState } from "react";
import { motion } from "framer-motion";
import { Sparkles, CheckCircle2, Circle, ChevronDown, ChevronUp, MessageSquare } from "lucide-react";
import moment from "moment";
import { EventPrepPlanRepo } from "@/services/db";
import { toast } from "sonner";

const FEEDBACK_OPTS = [
  { key: "zu_leicht",  label: "Zu leicht",  emoji: "😴" },
  { key: "passt",      label: "Passt gut",  emoji: "💪" },
  { key: "zu_schwer",  label: "Zu schwer",  emoji: "😅" },
];

export default function PrepPlanCard({ plan, onUpdate }) {
  const [expanded, setExpanded] = useState(false);
  const [showFeedback, setShowFeedback] = useState(false);

  const today = moment().format("YYYY-MM-DD");
  const daysLeft = moment(plan.goal_date).diff(moment(today), "days");
  const progress = plan.total_quest_count > 0
    ? Math.round((plan.completed_quest_count / plan.total_quest_count) * 100)
    : 0;

  const todayQuests = (plan.quest_plan || []).filter(q => q.date === today);
  const nextQuests = (plan.quest_plan || [])
    .filter(q => q.date >= today)
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(0, 3);

  const intensityColor = {
    leicht: "text-emerald-400 bg-emerald-950/30 border-emerald-700/30",
    moderat: "text-amber-400 bg-amber-950/30 border-amber-700/30",
    intensiv: "text-red-400 bg-red-950/30 border-red-700/30",
  }[plan.intensity] || "text-violet-400 bg-violet-950/30 border-violet-700/30";

  const handleFeedback = async (key) => {
    await EventPrepPlanRepo.update(plan.id, { user_feedback: key });
    toast.success("Feedback gespeichert! KI passt deinen Plan an.");
    setShowFeedback(false);
    onUpdate?.();
  };

  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
      className="bg-card border border-violet-700/30 rounded-2xl overflow-hidden">

      {/* Header */}
      <div className="px-4 pt-4 pb-3 space-y-3">
        <div className="flex items-start justify-between gap-2">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1">
              <Sparkles className="w-3.5 h-3.5 text-violet-400 shrink-0" />
              <p className="text-[10px] font-bold text-violet-400 uppercase tracking-widest">Vorbereitungsplan</p>
            </div>
            <p className="font-black text-foreground text-sm leading-tight">{plan.goal_title}</p>
            <p className="text-[10px] text-muted-foreground mt-0.5">
              {moment(plan.goal_date).format("D. MMMM")} · noch {daysLeft} Tag{daysLeft !== 1 ? "e" : ""}
            </p>
          </div>
          <span className={`text-[10px] font-bold px-2 py-0.5 rounded-lg border shrink-0 ${intensityColor}`}>
            {plan.intensity}
          </span>
        </div>

        {/* Fortschrittsbalken */}
        <div className="space-y-1">
          <div className="flex justify-between text-[10px] text-muted-foreground">
            <span>{plan.completed_quest_count}/{plan.total_quest_count} Quests</span>
            <span>{progress}%</span>
          </div>
          <div className="h-2 bg-white/10 rounded-full overflow-hidden">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${progress}%` }}
              transition={{ duration: 0.6, ease: "easeOut" }}
              className="h-full bg-gradient-to-r from-violet-500 to-indigo-500 rounded-full"
            />
          </div>
        </div>

        {/* Heutige Quests */}
        {todayQuests.length > 0 && (
          <div className="bg-violet-950/30 border border-violet-700/20 rounded-xl p-3">
            <p className="text-[10px] font-bold text-violet-300 mb-1.5">📅 Heute empfohlen</p>
            {todayQuests.map((q, i) => (
              <div key={i} className="flex items-center gap-2 text-xs">
                <Circle className="w-3 h-3 text-violet-400 shrink-0" />
                <p className="text-foreground font-semibold truncate">{q.title}</p>
                <span className="text-muted-foreground shrink-0">{q.duration_minutes}min</span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Expand / Collapse */}
      <button onClick={() => setExpanded(e => !e)}
        className="w-full flex items-center justify-center gap-1 py-2 border-t border-white/5 text-[10px] font-bold text-muted-foreground hover:text-foreground transition-colors">
        {expanded ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
        {expanded ? "Weniger anzeigen" : "Nächste Quests anzeigen"}
      </button>

      {/* Expanded – nächste Quests */}
      {expanded && (
        <div className="px-4 pb-4 space-y-2 border-t border-white/5 pt-3">
          <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">Nächste Quests</p>
          {nextQuests.length === 0 ? (
            <p className="text-xs text-muted-foreground/60 italic">Keine weiteren Quests geplant</p>
          ) : (
            nextQuests.map((q, i) => (
              <div key={i} className="flex items-start gap-2 bg-white/5 rounded-xl px-3 py-2">
                <div className="text-[10px] text-violet-400 font-bold w-12 shrink-0 mt-0.5">
                  {q.date === today ? "Heute" : moment(q.date).format("D. MMM")}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-bold text-foreground truncate">{q.title}</p>
                  <p className="text-[10px] text-muted-foreground">{q.category} · {q.duration_minutes}min</p>
                </div>
              </div>
            ))
          )}

          {/* Feedback */}
          {!showFeedback ? (
            <button onClick={() => setShowFeedback(true)}
              className="flex items-center gap-1.5 text-[10px] font-bold text-muted-foreground hover:text-foreground transition-colors mt-1">
              <MessageSquare className="w-3 h-3" /> Feedback zum Plan geben
            </button>
          ) : (
            <div className="space-y-2">
              <p className="text-[10px] font-bold text-muted-foreground">Wie passt die Intensität?</p>
              <div className="flex gap-2">
                {FEEDBACK_OPTS.map(f => (
                  <button key={f.key} onClick={() => handleFeedback(f.key)}
                    className="flex-1 flex flex-col items-center gap-0.5 py-2 rounded-xl bg-white/5 border border-white/10 hover:border-violet-500/40 transition-all text-xs font-bold text-muted-foreground hover:text-foreground">
                    <span className="text-base">{f.emoji}</span>
                    <span className="text-[10px]">{f.label}</span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </motion.div>
  );
}