import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Clock, ChevronDown, Plus } from "lucide-react";

const OPTIONS = [10, 20, 30];

export default function ExtraTimeSheet({ currentMinutes, onConfirm, open, onToggle }) {
  const [selected, setSelected] = useState(10);

  return (
    <div className="rounded-2xl overflow-hidden border border-slate-100 bg-white shadow-sm">
      <button
        onClick={onToggle}
        className="w-full flex items-center justify-between px-4 py-3.5 hover:bg-slate-50 transition-colors"
      >
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-violet-50 flex items-center justify-center">
            <Clock className="w-4 h-4 text-violet-500" />
          </div>
          <div className="text-left">
            <p className="text-sm font-semibold text-slate-800">Heute mehr Zeit investieren</p>
            <p className="text-xs text-slate-400 mt-0.5">Kapazität: {currentMinutes} Min / Tag</p>
          </div>
        </div>
        <ChevronDown className={`w-4 h-4 text-slate-400 transition-transform ${open ? "rotate-180" : ""}`} />
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden"
          >
            <div className="px-4 pb-4 space-y-3 border-t border-slate-50">
              <p className="text-xs text-slate-400 pt-3">Wie viel Zeit möchtest du hinzufügen?</p>
              <div className="flex gap-2">
                {OPTIONS.map(opt => (
                  <button
                    key={opt}
                    onClick={() => setSelected(opt)}
                    className={`flex-1 py-2.5 rounded-xl text-sm font-semibold transition-all border ${
                      selected === opt
                        ? "bg-violet-500 text-white border-violet-500 shadow-sm"
                        : "bg-slate-50 text-slate-600 border-slate-100 hover:border-slate-200"
                    }`}
                  >
                    +{opt} Min
                  </button>
                ))}
              </div>
              <p className="text-xs text-slate-400 text-center">
                {currentMinutes} Min → <strong className="text-slate-700">{currentMinutes + selected} Min</strong>
              </p>
              <button
                onClick={() => onConfirm(selected)}
                className="w-full py-3 bg-gradient-to-r from-violet-500 to-indigo-600 text-white rounded-xl text-sm font-semibold hover:opacity-90 transition-opacity flex items-center justify-center gap-2 shadow-sm"
              >
                <Plus className="w-4 h-4" />
                {selected} Minuten hinzufügen
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}