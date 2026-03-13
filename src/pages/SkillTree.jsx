import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { motion } from "framer-motion";
import { Dumbbell, BookOpen, Brain, Briefcase, Users, TrendingUp, Star, Zap } from "lucide-react";

const catConfig = {
  fitness: { icon: Dumbbell, gradient: "from-rose-400 to-pink-500", bg: "bg-rose-50", text: "text-rose-500", label: "Fitness" },
  lernen: { icon: BookOpen, gradient: "from-blue-400 to-indigo-500", bg: "bg-blue-50", text: "text-blue-500", label: "Lernen" },
  achtsamkeit: { icon: Brain, gradient: "from-teal-400 to-emerald-500", bg: "bg-teal-50", text: "text-teal-500", label: "Achtsamkeit" },
  produktivitaet: { icon: Briefcase, gradient: "from-amber-400 to-orange-500", bg: "bg-amber-50", text: "text-amber-500", label: "Produktivität" },
  soziales: { icon: Users, gradient: "from-violet-400 to-purple-500", bg: "bg-violet-50", text: "text-violet-500", label: "Soziales" },
};

function SkillBar({ node, progress }) {
  const xp = progress?.xp || 0;
  const level = progress?.level || 0;
  const xpPerLevel = node.xp_per_level || 100;
  const currentXp = xp % xpPerLevel;
  const pct = (currentXp / xpPerLevel) * 100;

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between">
        <span className="text-sm font-medium text-slate-700">{node.name}</span>
        <span className="text-xs text-slate-400 tabular-nums">Lv. {level}</span>
      </div>
      <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
        <motion.div
          className="h-full rounded-full bg-gradient-to-r from-violet-400 to-indigo-500"
          initial={{ width: 0 }}
          animate={{ width: `${pct}%` }}
          transition={{ duration: 0.6, ease: "easeOut" }}
        />
      </div>
      <p className="text-[10px] text-slate-400">{currentXp}/{xpPerLevel} XP</p>
    </div>
  );
}

export default function SkillTree() {
  const [nodes, setNodes] = useState([]);
  const [progress, setProgress] = useState([]);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => { loadData(); }, []);

  const loadData = async () => {
    const u = await base44.auth.me();
    const [ns, ps, prs] = await Promise.all([
      base44.entities.SkillNode.list(),
      base44.entities.SkillProgress.filter({ user_email: u.email }),
      base44.entities.UserProfile.filter({ created_by: u.email }),
    ]);
    setNodes(ns);
    setProgress(ps);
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
      <div>
        <p className="text-xs font-semibold text-violet-400 uppercase tracking-widest">Dein Wachstum</p>
        <h1 className="text-2xl font-bold text-slate-800 mt-1">Fortschritt</h1>
      </div>

      {/* Overall level card */}
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative bg-gradient-to-br from-violet-500 via-indigo-500 to-purple-600 rounded-2xl p-5 overflow-hidden shadow-lg shadow-violet-100"
      >
        <div className="absolute inset-0 opacity-10"
          style={{ backgroundImage: "radial-gradient(circle at 80% 20%, white 0%, transparent 50%)" }} />
        <div className="relative flex items-center justify-between">
          <div>
            <p className="text-white/70 text-xs font-medium uppercase tracking-wider">Gesamtlevel</p>
            <p className="text-white text-4xl font-bold mt-1 tabular-nums">{profile?.level || 1}</p>
            <p className="text-white/60 text-xs mt-1">{totalXp.toLocaleString()} XP total</p>
          </div>
          <div className="w-16 h-16 rounded-2xl bg-white/15 flex items-center justify-center">
            <Star className="w-8 h-8 text-white" />
          </div>
        </div>
        {/* Level progress */}
        <div className="mt-4 space-y-1.5">
          <div className="flex justify-between text-[11px] text-white/60">
            <span>Level {profile?.level || 1}</span>
            <span>{levelXp}/500 XP</span>
          </div>
          <div className="h-1.5 bg-white/20 rounded-full overflow-hidden">
            <motion.div
              className="h-full bg-white rounded-full"
              initial={{ width: 0 }}
              animate={{ width: `${levelPct}%` }}
              transition={{ duration: 0.8 }}
            />
          </div>
        </div>
      </motion.div>

      {/* Category cards */}
      {Object.entries(catConfig).map(([catId, cfg], catIndex) => {
        const Icon = cfg.icon;
        const catNodes = nodes.filter(n => n.category === catId);
        const catProgress = progress.filter(p => p.category === catId);
        const catXp = catProgress.reduce((s, p) => s + (p.xp || 0), 0);
        const catLevel = catProgress.reduce((s, p) => s + (p.level || 0), 0);

        return (
          <motion.div
            key={catId}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: catIndex * 0.06 }}
            className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden"
          >
            {/* Category header */}
            <div className={`px-4 pt-4 pb-3 flex items-center gap-3`}>
              <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${cfg.gradient} flex items-center justify-center shadow-sm`}>
                <Icon className="w-5 h-5 text-white" strokeWidth={1.75} />
              </div>
              <div>
                <h3 className="font-bold text-slate-800">{cfg.label}</h3>
                <p className="text-xs text-slate-400">Level {catLevel} · {catXp} XP</p>
              </div>
            </div>

            {catNodes.length > 0 ? (
              <div className="px-4 pb-4 space-y-4 border-t border-slate-50 pt-3">
                {catNodes.map(node => (
                  <SkillBar
                    key={node.id}
                    node={node}
                    progress={catProgress.find(p => p.node_id === node.id)}
                  />
                ))}
              </div>
            ) : (
              <div className="px-4 pb-4 pt-2 border-t border-slate-50">
                <p className="text-xs text-slate-300 text-center py-2">Schließe Challenges ab, um zu starten</p>
              </div>
            )}
          </motion.div>
        );
      })}
    </div>
  );
}