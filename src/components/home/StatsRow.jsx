import React from "react";
import { Flame, Coins, Star, Trophy } from "lucide-react";

export default function StatsRow({ profile }) {
  const stats = [
    { icon: Flame, label: "Streak", value: profile?.current_streak || 0, color: "text-orange-500", bg: "bg-orange-50" },
    { icon: Coins, label: "Coins", value: profile?.coin_balance || 0, color: "text-amber-500", bg: "bg-amber-50" },
    { icon: Star, label: "Level", value: profile?.level || 1, color: "text-indigo-500", bg: "bg-indigo-50" },
    { icon: Trophy, label: "Best", value: profile?.best_streak || 0, color: "text-emerald-500", bg: "bg-emerald-50" },
  ];

  return (
    <div className="grid grid-cols-4 gap-2">
      {stats.map((s, i) => (
        <div key={i} className={`${s.bg} rounded-xl p-3 text-center`}>
          <s.icon className={`w-5 h-5 mx-auto ${s.color}`} />
          <p className="text-lg font-bold text-slate-800 mt-1">{s.value}</p>
          <p className="text-[10px] text-slate-500 font-medium">{s.label}</p>
        </div>
      ))}
    </div>
  );
}