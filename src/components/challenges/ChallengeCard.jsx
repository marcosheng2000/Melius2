import React from "react";
import { motion } from "framer-motion";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Clock, Flame, Check, Dumbbell, BookOpen, Brain, Briefcase, Users, Coins } from "lucide-react";

const categoryIcons = {
  fitness: Dumbbell,
  lernen: BookOpen,
  achtsamkeit: Brain,
  produktivitaet: Briefcase,
  soziales: Users,
};

const categoryColors = {
  fitness: "bg-rose-50 text-rose-600 border-rose-200",
  lernen: "bg-blue-50 text-blue-600 border-blue-200",
  achtsamkeit: "bg-emerald-50 text-emerald-600 border-emerald-200",
  produktivitaet: "bg-amber-50 text-amber-600 border-amber-200",
  soziales: "bg-violet-50 text-violet-600 border-violet-200",
};

const difficultyColors = {
  leicht: "bg-green-50 text-green-700",
  mittel: "bg-yellow-50 text-yellow-700",
  schwer: "bg-red-50 text-red-700",
};

export default function ChallengeCard({ challenge, onComplete, onView, compact = false }) {
  const Icon = categoryIcons[challenge.category] || Flame;
  const isCompleted = challenge.status === "completed";

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className={`bg-white rounded-2xl border transition-all ${
        isCompleted ? "border-emerald-200 bg-emerald-50/30" : "border-slate-100 hover:border-slate-200 hover:shadow-md"
      }`}
    >
      <div className="p-4">
        <div className="flex items-start gap-3">
          <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${categoryColors[challenge.category] || "bg-slate-50 text-slate-500"}`}>
            <Icon className="w-5 h-5" />
          </div>
          <div className="flex-1 min-w-0">
            <h3 className={`font-semibold text-slate-800 ${isCompleted ? "line-through text-slate-400" : ""}`}>
              {challenge.title}
            </h3>
            {!compact && (
              <p className="text-sm text-slate-500 mt-1 line-clamp-2">{challenge.description}</p>
            )}
            <div className="flex flex-wrap items-center gap-2 mt-2">
              <Badge variant="secondary" className={difficultyColors[challenge.difficulty] || "bg-slate-100"}>
                {challenge.difficulty}
              </Badge>
              <span className="text-xs text-slate-400 flex items-center gap-1">
                <Clock className="w-3 h-3" /> {challenge.estimated_minutes} Min
              </span>
              <span className="text-xs text-amber-600 flex items-center gap-1 font-medium">
                <Coins className="w-3 h-3" /> +{challenge.coin_reward}
              </span>
            </div>
          </div>
          {!isCompleted ? (
            <Button
              size="sm"
              className="bg-indigo-500 hover:bg-indigo-600 rounded-xl shrink-0"
              onClick={() => onComplete?.(challenge)}
            >
              <Check className="w-4 h-4" />
            </Button>
          ) : (
            <div className="w-8 h-8 rounded-full bg-emerald-100 flex items-center justify-center shrink-0">
              <Check className="w-4 h-4 text-emerald-600" />
            </div>
          )}
        </div>
      </div>
    </motion.div>
  );
}