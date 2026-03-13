import React from "react";
import { motion } from "framer-motion";

const SIZE = 88;
const RADIUS = 36;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

export default function DailyProgress({ completed, total, minutesUsed, minutesTotal }) {
  const pct = total > 0 ? completed / total : 0;
  const offset = CIRCUMFERENCE * (1 - pct);

  return (
    <div className="flex items-center gap-4">
      {/* SVG Circle */}
      <div className="relative shrink-0">
        <svg width={SIZE} height={SIZE} className="rotate-[-90deg]">
          <circle cx={SIZE / 2} cy={SIZE / 2} r={RADIUS}
            strokeWidth="6" stroke="#ede9fe" fill="none" />
          <motion.circle
            cx={SIZE / 2} cy={SIZE / 2} r={RADIUS}
            strokeWidth="6"
            stroke="url(#progressGrad)"
            fill="none"
            strokeLinecap="round"
            strokeDasharray={CIRCUMFERENCE}
            initial={{ strokeDashoffset: CIRCUMFERENCE }}
            animate={{ strokeDashoffset: offset }}
            transition={{ duration: 0.8, ease: "easeOut" }}
          />
          <defs>
            <linearGradient id="progressGrad" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#7c3aed" />
              <stop offset="100%" stopColor="#5b4fcf" />
            </linearGradient>
          </defs>
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-lg font-bold text-slate-800 leading-none tabular-nums">
            {completed}/{total}
          </span>
          <span className="text-[9px] text-slate-400 font-medium mt-0.5">Heute</span>
        </div>
      </div>

      {/* Text info */}
      <div>
        <p className="text-sm font-semibold text-slate-700">
          {completed === total && total > 0
            ? "Alles geschafft! 🌟"
            : `${total - completed} Challenge${total - completed !== 1 ? "s" : ""} offen`}
        </p>
        <p className="text-xs text-slate-400 mt-0.5">
          {minutesUsed} / {minutesTotal} Min investiert
        </p>
        {/* Mini bar */}
        <div className="mt-2 h-1.5 w-40 bg-slate-100 rounded-full overflow-hidden">
          <motion.div
            className="h-full rounded-full bg-gradient-to-r from-violet-500 to-indigo-500"
            initial={{ width: 0 }}
            animate={{ width: `${pct * 100}%` }}
            transition={{ duration: 0.7, ease: "easeOut" }}
          />
        </div>
      </div>
    </div>
  );
}