import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { Crown, Check, Target, RefreshCw, BarChart3, Zap, ArrowLeft, Sparkles } from "lucide-react";
import { toast } from "sonner";

const features = [
  { icon: Target, text: "5 Challenges täglich statt 3", sub: "Mehr Fortschritt, mehr Belohnungen" },
  { icon: RefreshCw, text: "3 Rerolls täglich statt 2", sub: "Passe Challenges häufiger an" },
  { icon: BarChart3, text: "Detaillierte Wochenstatistiken", sub: "Verstehe deine Muster besser" },
  { icon: Zap, text: "Exklusive Booster-Items", sub: "Vorab-Zugang zu neuen Items" },
  { icon: Sparkles, text: "Premium-Badge", sub: "Hebe dich hervor" },
];

export default function Premium() {
  const navigate = useNavigate();
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activating, setActivating] = useState(false);

  useEffect(() => { loadData(); }, []);

  const loadData = async () => {
    const u = await base44.auth.me();
    const profiles = await base44.entities.UserProfile.filter({ created_by: u.email });
    if (profiles.length > 0) setProfile(profiles[0]);
    setLoading(false);
  };

  const handleActivate = async () => {
    setActivating(true);
    await base44.entities.UserProfile.update(profile.id, { is_premium: true });
    setProfile(p => ({ ...p, is_premium: true }));
    toast.success("Premium aktiviert! 🎉");
    setActivating(false);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[70vh]">
        <div className="w-8 h-8 border-2 border-violet-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="max-w-lg mx-auto px-4 pt-5 pb-10 space-y-6">
      <button onClick={() => navigate(-1)} className="flex items-center gap-1.5 text-sm text-slate-400 hover:text-slate-600 transition-colors">
        <ArrowLeft className="w-4 h-4" /> Zurück
      </button>

      {/* Hero */}
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative bg-gradient-to-br from-amber-400 via-orange-400 to-rose-400 rounded-3xl p-7 text-white overflow-hidden shadow-xl shadow-amber-100"
      >
        <div className="absolute top-0 right-0 w-48 h-48 bg-white/10 rounded-full -translate-y-20 translate-x-20" />
        <Crown className="w-10 h-10 mb-3 relative z-10" />
        <h1 className="text-2xl font-black relative z-10">ChallengeUp Premium</h1>
        <p className="text-white/80 text-sm mt-2 relative z-10 leading-relaxed">
          Das volle Potenzial deiner Selbstverbesserung – keine Kompromisse.
        </p>
      </motion.div>

      {/* Features */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
        {features.map((f, i) => {
          const Icon = f.icon;
          return (
            <div key={i} className={`flex items-center gap-4 p-4 ${i < features.length - 1 ? "border-b border-slate-50" : ""}`}>
              <div className="w-9 h-9 rounded-xl bg-violet-50 flex items-center justify-center shrink-0">
                <Icon className="w-4 h-4 text-violet-500" />
              </div>
              <div className="flex-1">
                <p className="text-sm font-semibold text-slate-800">{f.text}</p>
                <p className="text-xs text-slate-400 mt-0.5">{f.sub}</p>
              </div>
              <Check className="w-4 h-4 text-emerald-400 shrink-0" strokeWidth={2.5} />
            </div>
          );
        })}
      </div>

      {/* CTA */}
      {profile?.is_premium ? (
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="bg-emerald-50 rounded-2xl p-6 text-center border border-emerald-100"
        >
          <div className="w-14 h-14 bg-emerald-100 rounded-2xl flex items-center justify-center mx-auto mb-3">
            <Check className="w-7 h-7 text-emerald-500" strokeWidth={2.5} />
          </div>
          <h3 className="font-bold text-emerald-700 text-lg">Du bist Premium-Nutzer!</h3>
          <p className="text-sm text-emerald-600/70 mt-1">Alle Vorteile sind aktiv.</p>
        </motion.div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6 space-y-4">
          <div className="text-center">
            <p className="text-4xl font-black text-slate-800">4,99 €</p>
            <p className="text-sm text-slate-400 mt-1">pro Monat · jederzeit kündbar</p>
          </div>
          <button
            disabled={activating}
            onClick={handleActivate}
            className="w-full py-4 rounded-2xl text-base font-bold text-white bg-gradient-to-r from-amber-400 to-orange-500 shadow-lg shadow-amber-100 hover:opacity-90 transition-opacity disabled:opacity-50"
          >
            {activating ? "Wird aktiviert..." : "Jetzt Premium werden"}
          </button>
          <p className="text-[10px] text-slate-300 text-center">
            MVP: Stripe-Integration folgt. Premium wird direkt aktiviert.
          </p>
        </div>
      )}
    </div>
  );
}