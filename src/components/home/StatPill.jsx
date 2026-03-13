import React from "react";

export default function StatPill({ icon: Icon, value, label, color = "violet" }) {
  const colorMap = {
    violet: "bg-violet-50 text-violet-600 border-violet-100",
    amber: "bg-amber-50 text-amber-600 border-amber-100",
    orange: "bg-orange-50 text-orange-600 border-orange-100",
    emerald: "bg-emerald-50 text-emerald-600 border-emerald-100",
  };
  return (
    <div className={`flex items-center gap-2 px-3 py-2 rounded-xl border ${colorMap[color]}`}>
      <Icon className="w-4 h-4 shrink-0" />
      <div>
        <p className="text-sm font-bold leading-none tabular-nums">{value}</p>
        <p className="text-[10px] opacity-70 mt-0.5 leading-none">{label}</p>
      </div>
    </div>
  );
}