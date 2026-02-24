import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { motion } from "framer-motion";
import { Dumbbell, BookOpen, Brain, Briefcase, Users, Star, TrendingUp } from "lucide-react";
import { Progress } from "@/components/ui/progress";

const categoryConfig = {
  fitness: { icon: Dumbbell, color: "from-rose-400 to-rose-500", bg: "bg-rose-50", text: "text-rose-600", label: "Fitness" },
  lernen: { icon: BookOpen, color: "from-blue-400 to-blue-500", bg: "bg-blue-50", text: "text-blue-600", label: "Lernen" },
  achtsamkeit: { icon: Brain, color: "from-emerald-400 to-emerald-500", bg: "bg-emerald-50", text: "text-emerald-600", label: "Achtsamkeit" },
  produktivitaet: { icon: Briefcase, color: "from-amber-400 to-amber-500", bg: "bg-amber-50", text: "text-amber-600", label: "Produktivität" },
  soziales: { icon: Users, color: "from-violet-400 to-violet-500", bg: "bg-violet-50", text: "text-violet-600", label: "Soziales" },
};

export default function SkillTree() {
  const [nodes, setNodes] = useState([]);
  const [progress, setProgress] = useState([]);
  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState(null);

  useEffect(() => { loadData(); }, []);

  const loadData = async () => {
    const u = await base44.auth.me();
    const [nodeList, progressList, profiles] = await Promise.all([
      base44.entities.SkillNode.list(),
      base44.entities.SkillProgress.filter({ user_email: u.email }),
      base44.entities.UserProfile.filter({ created_by: u.email }),
    ]);
    setNodes(nodeList);
    setProgress(progressList);
    if (profiles.length > 0) setProfile(profiles[0]);
    setLoading(false);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="w-8 h-8 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  const categoriesWithNodes = Object.entries(categoryConfig).map(([catId, config]) => {
    const catNodes = nodes.filter(n => n.category === catId);
    const catProgress = progress.filter(p => p.category === catId);
    const totalXp = catProgress.reduce((sum, p) => sum + (p.xp || 0), 0);
    const totalLevel = catProgress.reduce((sum, p) => sum + (p.level || 0), 0);
    return { id: catId, ...config, nodes: catNodes, progress: catProgress, totalXp, totalLevel };
  });

  return (
    <div className="max-w-lg mx-auto p-4 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-800">Fähigkeitsnetz</h1>
        <p className="text-slate-500 text-sm mt-1">Dein Fortschritt in allen Bereichen</p>
      </div>

      {/* Overall stats */}
      <div className="bg-gradient-to-r from-indigo-500 to-violet-500 rounded-2xl p-5 text-white">
        <div className="flex items-center gap-3 mb-3">
          <Star className="w-6 h-6" />
          <div>
            <p className="text-sm opacity-80">Gesamt-Level</p>
            <p className="text-2xl font-bold">{profile?.level || 1}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <TrendingUp className="w-4 h-4 opacity-60" />
          <span className="text-sm opacity-80">{profile?.total_xp || 0} XP gesammelt</span>
        </div>
      </div>

      {/* Category cards */}
      <div className="space-y-4">
        {categoriesWithNodes.map((cat, i) => {
          const Icon = cat.icon;
          return (
            <motion.div
              key={cat.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05 }}
              className="bg-white rounded-2xl border border-slate-100 overflow-hidden"
            >
              <div className="p-4">
                <div className="flex items-center gap-3 mb-3">
                  <div className={`w-10 h-10 rounded-xl ${cat.bg} flex items-center justify-center`}>
                    <Icon className={`w-5 h-5 ${cat.text}`} />
                  </div>
                  <div className="flex-1">
                    <h3 className="font-semibold text-slate-800">{cat.label}</h3>
                    <p className="text-xs text-slate-400">Level {cat.totalLevel} · {cat.totalXp} XP</p>
                  </div>
                </div>

                {cat.nodes.length > 0 ? (
                  <div className="space-y-3">
                    {cat.nodes.map(node => {
                      const np = cat.progress.find(p => p.node_id === node.id);
                      const xp = np?.xp || 0;
                      const level = np?.level || 0;
                      const xpPerLevel = node.xp_per_level || 100;
                      const currentLevelXp = xp % xpPerLevel;
                      const pct = (currentLevelXp / xpPerLevel) * 100;

                      return (
                        <div key={node.id} className="bg-slate-50 rounded-xl p-3">
                          <div className="flex items-center justify-between mb-1.5">
                            <span className="text-sm font-medium text-slate-700">{node.name}</span>
                            <span className="text-xs text-slate-400">Lv. {level}/{node.max_level || 10}</span>
                          </div>
                          <Progress value={pct} className="h-2" />
                          <p className="text-[10px] text-slate-400 mt-1">{currentLevelXp}/{xpPerLevel} XP</p>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <p className="text-xs text-slate-400 text-center py-3">Noch keine Skills definiert</p>
                )}
              </div>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}