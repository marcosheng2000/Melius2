import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { motion, AnimatePresence } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { Dumbbell, BookOpen, Brain, Briefcase, Users, Star, Lock, CheckCircle, Zap, X } from "lucide-react";

const catConfig = {
  fitness:        { icon: Dumbbell,  gradient: "from-rose-500 to-pink-600",     ring: "ring-rose-400",     glow: "shadow-rose-500/40",   label: "Fitness",        emoji: "💪" },
  lernen:         { icon: BookOpen,  gradient: "from-blue-500 to-indigo-600",   ring: "ring-blue-400",     glow: "shadow-blue-500/40",   label: "Lernen",         emoji: "📚" },
  achtsamkeit:    { icon: Brain,     gradient: "from-teal-500 to-emerald-600",  ring: "ring-teal-400",     glow: "shadow-teal-500/40",   label: "Achtsamkeit",    emoji: "🧘" },
  produktivitaet: { icon: Briefcase, gradient: "from-amber-500 to-orange-600", ring: "ring-amber-400",    glow: "shadow-amber-500/40",  label: "Produktivität",  emoji: "⚡" },
  soziales:       { icon: Users,     gradient: "from-violet-500 to-purple-600", ring: "ring-violet-400",   glow: "shadow-violet-500/40", label: "Soziales",       emoji: "🤝" },
};

// Milestone definitions per category — unlocked based on category XP thresholds
const MILESTONES = {
  fitness:        ["Erste Schritte", "Anfänger", "Fortgeschritten", "Athlet", "Champion", "Legende"],
  lernen:         ["Neugierig", "Lernender", "Wissbegierig", "Gelehrter", "Experte", "Meister"],
  achtsamkeit:    ["Ruhig werden", "Präsenz", "Ausgeglichen", "Fokussiert", "Erleuchtung", "Zen"],
  produktivitaet: ["Organisiert", "Effizient", "Profi", "Optimierer", "Flow-Master", "Leistungsgott"],
  soziales:       ["Offen", "Kontaktfreudig", "Netzwerker", "Inspirator", "Gemeinschaft", "Legende"],
};

const XP_THRESHOLDS = [0, 100, 300, 600, 1000, 1500];

function NodeDetail({ node, onClose }) {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.9, y: 10 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.9, y: 10 }}
      className="absolute z-50 bottom-full mb-3 left-1/2 -translate-x-1/2 w-48 bg-card border border-white/15 rounded-2xl p-3 shadow-2xl"
    >
      <button onClick={onClose} className="absolute top-2 right-2 w-5 h-5 rounded-full bg-white/10 flex items-center justify-center">
        <X className="w-3 h-3 text-muted-foreground" />
      </button>
      <p className="text-xs font-black text-foreground pr-4">{node.label}</p>
      <p className="text-[10px] text-muted-foreground mt-1">{node.unlocked ? "✅ Freigeschaltet" : `🔒 Ab ${node.xpRequired} XP`}</p>
      {node.xp > 0 && (
        <div className="mt-2">
          <div className="h-1.5 bg-white/10 rounded-full overflow-hidden">
            <div className="h-full bg-gradient-to-r from-violet-400 to-indigo-400 rounded-full" style={{ width: `${node.pct}%` }} />
          </div>
          <p className="text-[10px] text-muted-foreground mt-1">{node.xp} XP</p>
        </div>
      )}
      {/* Arrow */}
      <div className="absolute top-full left-1/2 -translate-x-1/2 w-0 h-0 border-l-4 border-r-4 border-t-4 border-l-transparent border-r-transparent border-t-card" />
    </motion.div>
  );
}

function SkillTreeBranch({ catId, cfg, catXp, nodes }) {
  const [openNode, setOpenNode] = useState(null);
  const navigate = useNavigate();

  const milestones = MILESTONES[catId] || [];
  const treeNodes = milestones.map((label, i) => {
    const xpRequired = XP_THRESHOLDS[i] || 0;
    const unlocked = catXp >= xpRequired;
    const nextThreshold = XP_THRESHOLDS[i + 1] || xpRequired + 500;
    const pct = unlocked ? Math.min(100, ((catXp - xpRequired) / (nextThreshold - xpRequired)) * 100) : 0;
    return { label, xpRequired, unlocked, pct, xp: catXp, id: `${catId}-${i}` };
  });

  const Icon = cfg.icon;
  const unlockedCount = treeNodes.filter(n => n.unlocked).length;

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-card border border-white/10 rounded-2xl overflow-hidden"
    >
      {/* Category header */}
      <div className={`px-4 py-3 flex items-center gap-3 bg-gradient-to-r ${cfg.gradient} bg-opacity-10`}>
        <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${cfg.gradient} flex items-center justify-center shadow-lg`}>
          <Icon className="w-5 h-5 text-white" strokeWidth={1.75} />
        </div>
        <div className="flex-1">
          <h3 className="font-black text-white text-sm">{cfg.label}</h3>
          <p className="text-[12px] text-white/60">{unlockedCount}/{treeNodes.length} Knoten · {catXp} XP</p>
        </div>
        <span className="text-2xl">{cfg.emoji}</span>
      </div>

      {/* Tree nodes */}
      <div className="p-4">
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-2">
          {treeNodes.map((node, i) => (
            <React.Fragment key={node.id}>
              {/* Connector line */}
              {i > 0 && (
                <div className={`h-0.5 w-8 shrink-0 rounded-full transition-all duration-500 ${
                  treeNodes[i - 1].unlocked ? `bg-gradient-to-r ${cfg.gradient}` : "bg-white/10"
                }`} />
              )}

              {/* Node */}
              <div className="relative shrink-0 flex flex-col items-center gap-1.5">
                <button
                   onClick={() => node.unlocked ? navigate("/Quests") : setOpenNode(openNode === node.id ? null : node.id)}
                   className={`relative w-14 h-14 rounded-2xl flex items-center justify-center transition-all border-2 ${
                    node.unlocked
                      ? `bg-gradient-to-br ${cfg.gradient} border-transparent shadow-lg ${cfg.glow} shadow-md`
                      : "bg-white/5 border-white/10"
                  }`}
                >
                  {node.unlocked ? (
                    i === unlockedCount - 1 && unlockedCount < treeNodes.length ? (
                      // Current/active node — animated ring
                      <>
                        <Star className="w-6 h-6 text-white" strokeWidth={2} />
                        <span className="absolute inset-0 rounded-2xl ring-2 ring-white/40 animate-ping" />
                      </>
                    ) : (
                      <CheckCircle className="w-6 h-6 text-white" strokeWidth={2} />
                    )
                  ) : (
                    <Lock className="w-5 h-5 text-white/20" />
                  )}

                  {/* XP progress ring for next locked node */}
                  {!node.unlocked && i === unlockedCount && catXp > 0 && (
                    <svg className="absolute inset-0 w-full h-full -rotate-90" viewBox="0 0 56 56">
                      <circle cx="28" cy="28" r="24" fill="none" stroke="white" strokeWidth="2.5" strokeOpacity="0.08" />
                      <circle
                        cx="28" cy="28" r="24" fill="none" stroke="url(#grad)" strokeWidth="2.5"
                        strokeDasharray={`${node.pct * 1.508} 150.8`}
                        strokeLinecap="round"
                        strokeOpacity="0.6"
                      />
                      <defs>
                        <linearGradient id="grad" x1="0%" y1="0%" x2="100%" y2="0%">
                          <stop offset="0%" stopColor="white" />
                          <stop offset="100%" stopColor="white" stopOpacity="0.5" />
                        </linearGradient>
                      </defs>
                    </svg>
                  )}
                </button>

                <span className={`text-[12px] font-bold text-center leading-tight max-w-[56px] ${
                  node.unlocked ? "text-foreground" : "text-white/25"
                }`}>
                  {node.label}
                </span>

                {/* Tooltip */}
                <AnimatePresence>
                  {openNode === node.id && (
                    <NodeDetail node={node} onClose={() => setOpenNode(null)} />
                  )}
                </AnimatePresence>
              </div>
            </React.Fragment>
          ))}
        </div>
      </div>
    </motion.div>
  );
}

export default function SkillTree() {
  const [skillProgress, setSkillProgress] = useState([]);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => { loadData(); }, []);

  const loadData = async () => {
    const u = await base44.auth.me();
    const [ps, prs] = await Promise.all([
      base44.entities.SkillProgress.filter({ user_email: u.email }),
      base44.entities.UserProfile.filter({ created_by: u.email }),
    ]);
    setSkillProgress(ps);
    if (prs.length > 0) setProfile(prs[0]);
    setLoading(false);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[70vh]">
        <div className="w-8 h-8 border-2 border-violet-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  const totalXp = profile?.total_xp || 0;
  const levelXp = totalXp % 500;
  const levelPct = (levelXp / 500) * 100;

  return (
    <div className="max-w-lg mx-auto px-4 pt-5 pb-6 space-y-5">
      {/* Header */}
      <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
        <p className="text-xs font-bold text-violet-400 uppercase tracking-widest">🌳 Fähigkeitsbaum</p>
        <h1 className="text-2xl font-black text-foreground mt-1">Skill Tree</h1>
        <p className="text-sm text-muted-foreground mt-0.5">Schließe Quests ab, um Knoten freizuschalten.</p>
      </motion.div>

      {/* Overall level card */}
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.05 }}
        className="relative bg-gradient-to-br from-violet-600 via-indigo-600 to-purple-700 rounded-2xl p-5 overflow-hidden shadow-lg shadow-violet-900/40"
      >
        <div className="absolute inset-0 opacity-10"
          style={{ backgroundImage: "radial-gradient(circle at 80% 20%, white 0%, transparent 50%)" }} />
        <div className="relative flex items-center justify-between">
          <div>
            <p className="text-white/70 text-xs font-bold uppercase tracking-wider">Gesamtlevel</p>
            <p className="text-white text-5xl font-black tabular-nums mt-1">{profile?.level || 1}</p>
            <p className="text-white/50 text-xs mt-1">{totalXp.toLocaleString()} XP gesamt</p>
          </div>
          <div className="w-16 h-16 rounded-2xl bg-white/15 flex items-center justify-center">
            <Star className="w-8 h-8 text-white" />
          </div>
        </div>
        <div className="mt-4 space-y-1.5">
          <div className="flex justify-between text-[11px] text-white/50">
            <span>Level {profile?.level || 1}</span>
            <span>{levelXp} / 500 XP</span>
          </div>
          <div className="h-2 bg-white/20 rounded-full overflow-hidden">
            <motion.div
              className="h-full bg-white rounded-full"
              initial={{ width: 0 }}
              animate={{ width: `${levelPct}%` }}
              transition={{ duration: 0.8 }}
            />
          </div>
        </div>
      </motion.div>

      {/* Per-category skill trees */}
      {Object.entries(catConfig).map(([catId, cfg], i) => {
        const catXp = skillProgress
          .filter(p => p.category === catId)
          .reduce((s, p) => s + (p.xp || 0), 0);
        return (
          <motion.div key={catId} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.08 + i * 0.06 }}>
            <SkillTreeBranch catId={catId} cfg={cfg} catXp={catXp} />
          </motion.div>
        );
      })}
    </div>
  );
}