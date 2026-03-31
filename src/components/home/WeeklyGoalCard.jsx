/**
 * Weekly Goal Card
 * Zeigt aktuelle Wochenziele mit Fortschritt auf der Home-Seite.
 */
import React from "react";
import { motion } from "framer-motion";
import { Target, CheckCircle } from "lucide-react";

export default function WeeklyGoalCard({ goals = [] }) {
  if (!goals.length) return null;

  return (
    <div className="bg-card border border-white/10 rounded-2xl p-4 space-y-3">
      <div className="flex items-center gap-2">
        <Target className="w-4 h-4 text-violet-400" />
        <p className="text-xs font-black text-foreground uppercase tracking-widest">Wochenziele</p>
      </div>

      <div className="space-y-3">
        {goals.map((goal, i) => {
          const pct = Math.min(100, Math.round((goal.progress / goal.target) * 100));
          const done = goal.status === "completed";

          return (
            <div key={goal.id || i} className={`space-y-1.5 ${done ? "opacity-60" : ""}`}>
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-foreground flex items-center gap-1.5">
                  {done && <CheckCircle className="w-3 h-3 text-emerald-400" />}
                  {goal.title}
                </span>
                <span className="text-muted-foreground tabular-nums">
                  {goal.progress}/{goal.target}
                </span>
              </div>
              <div className="h-1.5 bg-white/10 rounded-full overflow-hidden">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${pct}%` }}
                  transition={{ duration: 0.6, delay: i * 0.1 }}
                  className={`h-full rounded-full ${done ? "bg-emerald-500" : "bg-violet-500"}`}
                />
              </div>
              <p className="text-[10px] text-muted-foreground">{goal.description}</p>
            </div>
          );
        })}
      </div>
    </div>
  );
}