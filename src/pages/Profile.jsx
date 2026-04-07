import React, { useState, useEffect } from "react";
import PullToRefresh from "@/components/ui/PullToRefresh";
import { base44 } from "@/api/base44Client";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { motion, AnimatePresence } from "framer-motion";
import AddCategoriesModal from "@/components/profile/AddCategoriesModal";
import DeleteAccountSheet from "@/components/profile/DeleteAccountSheet";
import {
  Coins, Ticket, Crown, LogOut, ChevronRight,
  Flame, Star, Trophy, Plus, Trash2, Settings, BarChart2, Users
} from "lucide-react";

const ALL_CATEGORIES_MAP = {
  fitness: { label: "Fitness", emoji: "💪" },
  gesundheit: { label: "Gesundheit", emoji: "❤️" },
  ernaehrung: { label: "Ernährung", emoji: "🥗" },
  schlaf: { label: "Schlaf", emoji: "🌙" },
  lernen: { label: "Lernen", emoji: "📚" },
  schule: { label: "Schule", emoji: "🎓" },
  produktivitaet: { label: "Produktivität", emoji: "⚡" },
  fokus: { label: "Fokus", emoji: "🎯" },
  zeitmanagement: { label: "Zeitmanagement", emoji: "⏰" },
  lesen: { label: "Lesen", emoji: "📖" },
  kreativitaet: { label: "Kreativität", emoji: "🎨" },
  achtsamkeit: { label: "Achtsamkeit", emoji: "🧘" },
  meditation: { label: "Meditation", emoji: "🌸" },
  soziales: { label: "Soziales", emoji: "🤝" },
  selbstbewusstsein: { label: "Selbstbewusstsein", emoji: "💎" },
  disziplin: { label: "Disziplin", emoji: "🔥" },
  ordnung: { label: "Ordnung", emoji: "📋" },
  finanzen: { label: "Finanzen", emoji: "💰" },
  hobbys: { label: "Hobbys", emoji: "🌟" },
  persoenliche_ziele: { label: "Pers. Ziele", emoji: "🧭" },
};

export default function Profile() {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showCatModal, setShowCatModal] = useState(false);
  const [showDeleteSheet, setShowDeleteSheet] = useState(false);

  useEffect(() => { loadData(); }, []);

  const loadData = async () => {
    const u = await base44.auth.me();
    setUser(u);
    const profiles = await base44.entities.UserProfile.filter({ created_by: u.email });
    if (profiles.length > 0) setProfile(profiles[0]);
    setLoading(false);
  };

  const handleSaveCategories = async (newGoals, personalGoalsText) => {
    setProfile(p => ({ ...p, goals: newGoals, personal_goals_text: personalGoalsText }));
    setShowCatModal(false);
    if (profile?.id) {
      await base44.entities.UserProfile.update(profile.id, { goals: newGoals, personal_goals_text: personalGoalsText });
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[70vh]">
        <div className="w-6 h-6 border-2 border-violet-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  const xpForLevel = (profile?.level || 1) * 500;
  const currentXP = (profile?.total_xp || 0) % xpForLevel;
  const xpPct = Math.min(100, Math.round((currentXP / xpForLevel) * 100));

  const menuItems = [
    { icon: BarChart2, label: "Statistiken", desc: "Dein Fortschritt", page: "Stats", color: "text-violet-400" },
    { icon: Users, label: "Community", desc: "Freunde & Chats", page: "Community", color: "text-sky-400" },
    { icon: Coins, label: "Wallet", desc: "Coins & Verlauf", page: "Wallet", color: "text-amber-400" },
    { icon: Ticket, label: "Gutscheine", desc: "Deine Coupons", page: "Coupons", color: "text-emerald-400" },
    { icon: Crown, label: "Premium", desc: profile?.is_premium ? "Aktiv" : "Upgraden", page: "Premium", color: "text-orange-400" },
    { icon: Settings, label: "Einstellungen", desc: "App-Einstellungen", page: "Settings", color: "text-slate-400" },
  ];

  return (
    <>
      <PullToRefresh onRefresh={loadData}>
        <div className="max-w-lg mx-auto px-4 pt-6 pb-28 space-y-5">

          {/* Header */}
          <div>
            <h1 className="text-2xl font-black text-foreground">Profil</h1>
          </div>

          {/* User Card */}
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-card border border-white/10 rounded-3xl p-5"
          >
            <div className="flex items-center gap-4 mb-4">
              <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-violet-500 to-indigo-600 flex items-center justify-center shrink-0">
                <span className="text-xl font-bold text-white">
                  {(profile?.display_name || user?.full_name || "?")[0].toUpperCase()}
                </span>
              </div>
              <div className="flex-1 min-w-0">
                <h2 className="text-base font-bold text-foreground truncate">
                  {profile?.display_name || user?.full_name}
                </h2>
                <p className="text-xs text-muted-foreground truncate mt-0.5">{user?.email}</p>
                {profile?.is_premium && (
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-400 mt-1">
                    <Crown className="w-3 h-3" /> Premium
                  </span>
                )}
              </div>
            </div>

            {/* Level Progress */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-muted-foreground">Level {profile?.level || 1}</span>
                <span className="text-muted-foreground tabular-nums">{currentXP} / {xpForLevel} XP</span>
              </div>
              <div className="h-1.5 bg-white/8 rounded-full overflow-hidden">
                <div
                  className="h-full bg-violet-500 rounded-full transition-all duration-700"
                  style={{ width: `${xpPct}%` }}
                />
              </div>
            </div>
          </motion.div>

          {/* Quick Stats */}
          <div className="grid grid-cols-3 gap-2.5">
            {[
              { icon: Flame, value: profile?.current_streak || 0, label: "Streak", color: "text-orange-400" },
              { icon: Star, value: profile?.level || 1, label: "Level", color: "text-violet-400" },
              { icon: Trophy, value: profile?.best_streak || 0, label: "Rekord", color: "text-emerald-400" },
            ].map((s, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.04 }}
                className="bg-card border border-white/10 rounded-2xl p-3.5 text-center"
              >
                <s.icon className={`w-4 h-4 mx-auto ${s.color} mb-1.5`} />
                <p className="text-lg font-black text-foreground tabular-nums leading-none">{s.value}</p>
                <p className="text-[10px] text-muted-foreground mt-1">{s.label}</p>
              </motion.div>
            ))}
          </div>

          {/* Kategorien */}
          <div className="bg-card border border-white/10 rounded-2xl p-4">
            <div className="flex items-center justify-between mb-3">
              <p className="text-sm font-semibold text-foreground">Meine Bereiche</p>
              <button
                onClick={() => setShowCatModal(true)}
                className="text-xs font-semibold text-violet-400 hover:text-violet-300 transition-colors flex items-center gap-1"
              >
                <Plus className="w-3 h-3" /> Bearbeiten
              </button>
            </div>
            <div className="flex flex-wrap gap-2">
              {(profile?.goals || []).map(g => {
                const cat = ALL_CATEGORIES_MAP[g];
                return (
                  <span key={g} className="flex items-center gap-1.5 text-xs font-medium bg-violet-950/50 text-violet-300 border border-violet-800/30 px-2.5 py-1.5 rounded-full">
                    {cat?.emoji} {cat?.label || g}
                  </span>
                );
              })}
              {(!profile?.goals || profile.goals.length === 0) && (
                <button
                  onClick={() => setShowCatModal(true)}
                  className="flex items-center gap-1.5 text-xs text-muted-foreground border border-dashed border-white/15 px-3 py-1.5 rounded-full hover:border-violet-500/40 transition-colors"
                >
                  <Plus className="w-3 h-3" /> Bereiche hinzufügen
                </button>
              )}
            </div>
          </div>

          {/* Menu */}
          <div className="space-y-1.5">
            {menuItems.map((item, i) => (
              <Link
                key={i}
                to={createPageUrl(item.page)}
                className="flex items-center gap-3.5 bg-card border border-white/10 rounded-2xl px-4 py-3.5 hover:border-white/20 transition-colors"
              >
                <item.icon className={`w-4.5 h-4.5 ${item.color}`} />
                <div className="flex-1">
                  <p className="text-sm font-semibold text-foreground">{item.label}</p>
                  <p className="text-xs text-muted-foreground">{item.desc}</p>
                </div>
                <ChevronRight className="w-4 h-4 text-muted-foreground/50" />
              </Link>
            ))}
          </div>

          {/* Footer */}
          <div className="pt-2 space-y-1">
            <button
              onClick={() => base44.auth.logout("/")}
              className="w-full py-3.5 rounded-2xl text-sm font-semibold text-muted-foreground hover:text-red-400 transition-colors flex items-center justify-center gap-2"
            >
              <LogOut className="w-4 h-4" /> Abmelden
            </button>
            <button
              onClick={() => setShowDeleteSheet(true)}
              className="w-full py-3 rounded-2xl text-xs text-muted-foreground/50 hover:text-red-400/70 transition-colors flex items-center justify-center gap-1.5"
            >
              <Trash2 className="w-3 h-3" /> Konto löschen
            </button>
          </div>

          <p className="text-[10px] text-muted-foreground/40 text-center pb-2">
            Datenschutz · Nutzungsbedingungen
          </p>

        </div>
      </PullToRefresh>

      <AnimatePresence>
        {showCatModal && (
          <AddCategoriesModal
            currentGoals={profile?.goals || []}
            currentPersonalGoalsText={profile?.personal_goals_text || ""}
            onSave={handleSaveCategories}
            onClose={() => setShowCatModal(false)}
          />
        )}
      </AnimatePresence>

      <DeleteAccountSheet
        open={showDeleteSheet}
        onClose={() => setShowDeleteSheet(false)}
        profile={profile}
        user={user}
      />
    </>
  );
}