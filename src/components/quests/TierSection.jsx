import React, { useState } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";
import QuestCard from "./QuestCard";
import { DIFFICULTY_TIERS } from "@/lib/questGenerator";

const TIER_HEADER = {
  effortless: "bg-emerald-950/30 border-emerald-800/40 text-emerald-400",
  everyday:   "bg-sky-950/30 border-sky-800/40 text-sky-400",
  hard:       "bg-orange-950/30 border-orange-800/40 text-orange-400",
  unbreakable:"bg-red-950/30 border-red-800/40 text-red-400",
};

export default function TierSection({ tierKey, quests, activeQuestId, onStart }) {
  const [collapsed, setCollapsed] = useState(false);
  const tier = DIFFICULTY_TIERS.find(t => t.key === tierKey);
  if (!tier) return null;

  const completed = quests.filter(q => q.status === "completed").length;
  const headerStyle = TIER_HEADER[tierKey] || TIER_HEADER.everyday;

  return (
    <div className="space-y-2">
      <button
        onClick={() => setCollapsed(c => !c)}
        className={`w-full flex items-center justify-between px-4 py-2.5 rounded-xl border ${headerStyle} transition-all`}
      >
        <div className="flex items-center gap-2">
          <span className="text-base">{tier.emoji}</span>
          <span className="text-sm font-black">{tier.label}</span>
          <span className="text-xs opacity-60">– {tier.description}</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs font-bold opacity-70">{completed}/{quests.length}</span>
          {collapsed ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronUp className="w-3.5 h-3.5" />}
        </div>
      </button>

      {!collapsed && (
        <div className="space-y-2 pl-1">
          {quests.map((q, i) => (
            <QuestCard
              key={q.id}
              quest={q}
              index={i}
              isActive={activeQuestId === q.id}
              isBlocked={!!activeQuestId && activeQuestId !== q.id && q.status !== "completed"}
              onStart={onStart}
            />
          ))}
        </div>
      )}
    </div>
  );
}