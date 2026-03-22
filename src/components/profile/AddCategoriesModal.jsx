import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Check, X, Plus } from "lucide-react";
import {
  Dumbbell, Heart, Apple, Moon, BookOpen, GraduationCap, Briefcase,
  Target, Clock, BookMarked, Palette, Brain, Flower2, Users, Shield,
  Sword, LayoutGrid, Wallet, Star, Compass,
} from "lucide-react";

const ALL_CATEGORIES = [
  { id: "fitness", label: "Fitness", desc: "Sport & Bewegung", color: "from-rose-400 to-pink-500", emoji: "💪" },
  { id: "ernaehrung", label: "Ernährung", desc: "Essen & Trinken", color: "from-green-400 to-emerald-500", emoji: "🥗" },
  { id: "erholung", label: "Erholung & Schlaf", desc: "Regeneration & Routine", color: "from-indigo-400 to-blue-500", emoji: "🌙" },
  { id: "digitale_pausen", label: "Digitale Pausen", desc: "Weniger Bildschirmzeit", color: "from-slate-400 to-gray-500", emoji: "📵" },
];

export default function AddCategoriesModal({ currentGoals, currentPersonalGoalsText = "", onSave, onClose }) {
  const [selected, setSelected] = useState([...currentGoals]);
  const [personalGoalsText, setPersonalGoalsText] = useState(currentPersonalGoalsText);
  const [saving, setSaving] = useState(false);

  const toggle = (id) => {
    setSelected(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
  };

  const newlyAdded = selected.filter(id => !currentGoals.includes(id));

  const handleSave = async () => {
    if (selected.length === 0) return;
    setSaving(true);
    await onSave(selected, personalGoalsText);
    setSaving(false);
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-sm px-4 pb-4"
      onClick={e => e.target === e.currentTarget && onClose()}
    >
      <motion.div
        initial={{ opacity: 0, y: 40 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: 40 }}
        className="bg-card border border-white/10 rounded-3xl w-full max-w-md max-h-[85vh] flex flex-col shadow-2xl"
      >
        {/* Header */}
        <div className="flex items-center justify-between p-5 pb-3 shrink-0">
          <div>
            <h2 className="text-lg font-bold text-foreground">Kategorien verwalten</h2>
            {newlyAdded.length > 0 && (
              <p className="text-xs text-violet-400 mt-0.5">+{newlyAdded.length} neue Kategorien</p>
            )}
          </div>
          <button onClick={onClose} className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center">
            <X className="w-4 h-4 text-foreground" />
          </button>
        </div>

        {/* Grid */}
        <div className="flex-1 overflow-y-auto px-5 pb-2">
          <div className="grid grid-cols-2 gap-2.5">
            {ALL_CATEGORIES.map(cat => {
              const sel = selected.includes(cat.id);
              const isNew = sel && !currentGoals.includes(cat.id);
              return (
                <button
                  key={cat.id}
                  onClick={() => toggle(cat.id)}
                  className={`relative flex items-center gap-3 p-3 rounded-2xl border-2 transition-all text-left
                    ${sel ? "border-violet-500 bg-violet-950/40" : "border-white/10 bg-white/5 hover:border-violet-500/40"}`}
                >
                  <div className={`w-9 h-9 rounded-xl bg-gradient-to-br ${cat.color} flex items-center justify-center shrink-0 text-lg`}>
                    {cat.emoji}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className={`font-semibold text-xs leading-snug ${sel ? "text-violet-300" : "text-foreground"}`}>
                      {cat.label}
                    </p>
                    <p className="text-[10px] text-muted-foreground mt-0.5 leading-none">{cat.desc}</p>
                  </div>
                  {sel && (
                    <div className={`absolute top-2 right-2 w-4 h-4 rounded-full flex items-center justify-center ${isNew ? "bg-emerald-500" : "bg-violet-500"}`}>
                      <Check className="w-2.5 h-2.5 text-white" strokeWidth={3} />
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </div>



        {/* Footer */}
        <div className="p-5 pt-3 space-y-2 shrink-0">
          <button
            onClick={handleSave}
            disabled={selected.length === 0 || saving}
            className="w-full py-3.5 rounded-2xl text-sm font-bold bg-gradient-to-r from-violet-500 to-indigo-600 text-white disabled:opacity-40 transition-all flex items-center justify-center gap-2"
          >
            {saving ? "Speichern..." : `Speichern (${selected.length} Kategorien)`}
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}