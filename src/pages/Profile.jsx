import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { motion, AnimatePresence } from "framer-motion";
import { useTheme } from "@/lib/ThemeContext";
import AddCategoriesModal from "@/components/profile/AddCategoriesModal";
import CommunityWidget from "@/components/profile/CommunityWidget";
import ActiveCompanionCard from "@/components/companion/ActiveCompanionCard";
import DeleteAccountSheet from "@/components/profile/DeleteAccountSheet";
import {
  Coins, Ticket, Crown, LogOut, ChevronRight,
  Flame, Star, Trophy, Plus, Sun, Moon, Trash2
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
  const [orders, setOrders] = useState([]);
  const [inventory, setInventory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCatModal, setShowCatModal] = useState(false);
  const [showDeleteSheet, setShowDeleteSheet] = useState(false);
  const { theme, toggleTheme } = useTheme();

  useEffect(() => { loadData(); }, []);

  const loadData = async () => {
    const u = await base44.auth.me();
    setUser(u);
    const [profiles, ords, inv] = await Promise.all([
      base44.entities.UserProfile.filter({ created_by: u.email }),
      base44.entities.Order.filter({ user_email: u.email }, "-created_date", 5),
      base44.entities.Inventory.filter({ user_email: u.email }),
    ]);
    if (profiles.length > 0) setProfile(profiles[0]);
    setOrders(ords);
    setInventory(inv);
    setLoading(false);
  };

  const handleSaveCategories = async (newGoals) => {
    // Optimistic update
    setProfile(p => ({ ...p, goals: newGoals }));
    setShowCatModal(false);
    await base44.entities.UserProfile.update(profile.id, { goals: newGoals });
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[70vh]">
        <div className="w-8 h-8 border-2 border-violet-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  const stats = [
    { icon: Coins, value: (profile?.coin_balance || 0).toLocaleString(), label: "Coins", color: "text-amber-400", bg: "bg-amber-950/50 border border-amber-800/30" },
    { icon: Flame, value: profile?.current_streak || 0, label: "Streak", color: "text-orange-400", bg: "bg-orange-950/50 border border-orange-800/30" },
    { icon: Star, value: profile?.level || 1, label: "Level", color: "text-violet-400", bg: "bg-violet-950/50 border border-violet-800/30" },
    { icon: Trophy, value: profile?.best_streak || 0, label: "Rekord", color: "text-emerald-400", bg: "bg-emerald-950/50 border border-emerald-800/30" },
  ];

  const menuItems = [
    { icon: Coins, label: "Wallet", desc: "Coins & Verlauf", page: "Wallet", color: "bg-amber-950/50 text-amber-400" },
    { icon: Ticket, label: "Gutscheine", desc: "Deine Coupons", page: "Coupons", color: "bg-violet-950/50 text-violet-400" },
    { icon: Crown, label: "Premium", desc: profile?.is_premium ? "Aktiv ✓" : "Upgraden", page: "Premium", color: "bg-orange-950/50 text-orange-400" },
  ];

  return (
    <>
      <div
        className="max-w-lg mx-auto px-4 pt-5 pb-6 space-y-5"
        style={{ paddingBottom: "max(env(safe-area-inset-bottom, 0px), 100px)" }}
      >
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-violet-400 uppercase tracking-widest">Dein Konto</p>
            <h1 className="text-2xl font-bold text-foreground mt-1">Profil</h1>
          </div>
          {/* Dark/Light Toggle */}
          <button
            onClick={toggleTheme}
            aria-label={theme === "dark" ? "Light Mode aktivieren" : "Dark Mode aktivieren"}
            className="flex items-center gap-2 px-3.5 py-2 rounded-full bg-card border border-white/10 text-sm font-semibold text-muted-foreground hover:text-foreground transition-colors"
          >
            {theme === "dark" ? <Sun className="w-4 h-4 text-amber-300" /> : <Moon className="w-4 h-4 text-slate-500" />}
            {theme === "dark" ? "Light" : "Dark"}
          </button>
        </div>

        {/* Avatar + name */}
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-card rounded-2xl border border-white/10 p-5"
        >
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-violet-400 to-indigo-500 flex items-center justify-center shadow-sm">
              <span className="text-2xl font-bold text-white">
                {(profile?.display_name || user?.full_name || "?")[0].toUpperCase()}
              </span>
            </div>
            <div>
              <h2 className="text-lg font-bold text-foreground">{profile?.display_name || user?.full_name}</h2>
              <p className="text-sm text-muted-foreground">{user?.email}</p>
              {profile?.is_premium && (
                <span className="inline-flex items-center gap-1 text-xs font-semibold bg-amber-950/50 text-amber-400 border border-amber-800/30 px-2 py-0.5 rounded-full mt-1">
                  <Crown className="w-3 h-3" /> Premium
                </span>
              )}
            </div>
          </div>
        </motion.div>

        {/* Stats */}
        <div className="grid grid-cols-4 gap-2">
          {stats.map((s, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05 }}
              className={`${s.bg} rounded-2xl p-3 text-center`}
            >
              <s.icon className={`w-4 h-4 mx-auto ${s.color}`} />
              <p className="text-base font-bold text-foreground mt-1 tabular-nums">{s.value}</p>
              <p className="text-[9px] text-muted-foreground font-medium">{s.label}</p>
            </motion.div>
          ))}
        </div>

        {/* Kategorien */}
        <div className="bg-card border border-white/10 rounded-2xl p-4">
          <div className="flex items-center justify-between mb-3">
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Meine Kategorien</p>
            <button
              onClick={() => setShowCatModal(true)}
              aria-label="Kategorien bearbeiten"
              className="flex items-center gap-1 text-xs font-semibold text-violet-400 hover:text-violet-300 transition-colors"
            >
              <Plus className="w-3.5 h-3.5" /> Bearbeiten
            </button>
          </div>
          <div className="flex flex-wrap gap-2">
            {(profile?.goals || []).map(g => {
              const cat = ALL_CATEGORIES_MAP[g];
              return (
                <span key={g} className="flex items-center gap-1.5 text-xs font-semibold bg-violet-950/50 text-violet-300 border border-violet-700/30 px-3 py-1.5 rounded-full">
                  {cat?.emoji} {cat?.label || g}
                </span>
              );
            })}
            {(!profile?.goals || profile.goals.length === 0) && (
              <button
                onClick={() => setShowCatModal(true)}
                aria-label="Kategorien hinzufügen"
                className="flex items-center gap-1.5 text-xs font-semibold text-muted-foreground border border-dashed border-white/20 px-3 py-1.5 rounded-full hover:border-violet-500/50 transition-colors"
              >
                <Plus className="w-3 h-3" /> Kategorien hinzufügen
              </button>
            )}
          </div>
        </div>

        {/* Aktiver Begleiter */}
        <div>
          <p className="text-xs font-bold text-muted-foreground uppercase tracking-widest mb-2">Dein Begleiter</p>
          <ActiveCompanionCard profile={profile} />
        </div>

        {/* Community Widget */}
        <CommunityWidget user={user} myProfile={profile} />

        {/* Menu */}
        <div className="space-y-2">
          {menuItems.map((item, i) => (
            <Link
              key={i}
              to={createPageUrl(item.page)}
              className="flex items-center gap-4 bg-card border border-white/10 rounded-2xl p-4 card-hover"
            >
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${item.color}`}>
                <item.icon className="w-5 h-5" />
              </div>
              <div className="flex-1">
                <p className="font-semibold text-foreground text-sm">{item.label}</p>
                <p className="text-xs text-muted-foreground mt-0.5">{item.desc}</p>
              </div>
              <ChevronRight className="w-4 h-4 text-muted-foreground" />
            </Link>
          ))}
        </div>

        {/* Inventar */}
        {inventory.length > 0 && (
          <div className="bg-card border border-white/10 rounded-2xl p-4">
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3">Inventar</p>
            <div className="grid grid-cols-3 gap-2">
              {inventory.map(inv => (
                <div key={inv.id} className="bg-violet-950/40 border border-violet-800/30 rounded-xl p-3 text-center">
                  <p className="text-xs font-semibold text-foreground leading-tight">{inv.item_name}</p>
                  <p className="text-xs text-violet-400 font-bold mt-1">×{inv.quantity}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Bestellungen */}
        {orders.length > 0 && (
          <div className="bg-card border border-white/10 rounded-2xl p-4">
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3">Bestellungen</p>
            <div className="space-y-2">
              {orders.map(order => (
                <div key={order.id} className="flex items-center justify-between py-2 border-b border-white/5 last:border-0">
                  <div>
                    <p className="text-sm font-medium text-foreground">{order.items?.[0]?.title || "Bestellung"}</p>
                    <p className="text-xs text-muted-foreground">{order.total_amount?.toFixed(2)} €</p>
                  </div>
                  <span className={`text-[10px] font-semibold px-2.5 py-1 rounded-full ${
                    order.status === "delivered" ? "bg-emerald-950/50 text-emerald-400"
                    : order.status === "shipped" ? "bg-blue-950/50 text-blue-400"
                    : "bg-white/10 text-muted-foreground"
                  }`}>
                    {order.status}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Footer */}
        <div className="space-y-3 pt-2">
          <p className="text-[10px] text-muted-foreground text-center">
            Datenschutz · Nutzungsbedingungen · Impressum
          </p>
          <button
            onClick={() => base44.auth.logout("/")}
            className="w-full py-3.5 rounded-2xl text-sm font-semibold text-red-400 hover:bg-red-950/30 border border-transparent hover:border-red-900/40 transition-all flex items-center justify-center gap-2"
          >
            <LogOut className="w-4 h-4" /> Abmelden
          </button>
          {!showDeleteConfirm ? (
            <button
              onClick={() => setShowDeleteConfirm(true)}
              className="w-full py-3.5 rounded-2xl text-sm font-semibold text-muted-foreground hover:text-red-400 border border-transparent hover:border-red-900/30 transition-all flex items-center justify-center gap-2"
            >
              <Trash2 className="w-4 h-4" /> Konto löschen
            </button>
          ) : (
            <div className="bg-red-950/30 border border-red-900/50 rounded-2xl p-4 space-y-3">
              <p className="text-sm font-bold text-red-400 text-center">Konto wirklich löschen?</p>
              <p className="text-xs text-muted-foreground text-center">Alle deine Daten (Profil, Quests, Charaktere) werden dauerhaft gelöscht. Dies kann nicht rückgängig gemacht werden.</p>
              <div className="flex gap-2">
                <button
                  onClick={() => setShowDeleteConfirm(false)}
                  className="flex-1 py-2.5 rounded-xl text-sm font-semibold bg-card border border-white/10 text-foreground"
                >
                  Abbrechen
                </button>
                <button
                  onClick={async () => {
                    if (!user || !profile) return;
                    await Promise.all([
                      base44.entities.UserProfile.delete(profile.id),
                    ]);
                    base44.auth.logout("/");
                  }}
                  className="flex-1 py-2.5 rounded-xl text-sm font-bold bg-red-600 text-white"
                >
                  Ja, löschen
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Kategorien Modal */}
      <AnimatePresence>
        {showCatModal && (
          <AddCategoriesModal
            currentGoals={profile?.goals || []}
            onSave={handleSaveCategories}
            onClose={() => setShowCatModal(false)}
          />
        )}
      </AnimatePresence>
    </>
  );
}