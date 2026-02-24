import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import { Crown, Check, Target, RefreshCw, BarChart3, Zap, ArrowLeft } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { toast } from "sonner";

const features = [
  { icon: Target, text: "5 Challenges pro Tag statt 3" },
  { icon: RefreshCw, text: "3 Rerolls pro Tag statt 2" },
  { icon: BarChart3, text: "Erweiterte Wochenstatistiken" },
  { icon: Zap, text: "Exklusive Booster & Items" },
  { icon: Crown, text: "Premium-Badge im Profil" },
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
    // Placeholder for Stripe - activate directly for MVP
    await base44.entities.UserProfile.update(profile.id, { is_premium: true });
    setProfile(prev => ({ ...prev, is_premium: true }));
    toast.success("Premium aktiviert!");
    setActivating(false);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="w-8 h-8 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="max-w-lg mx-auto p-4 space-y-6">
      <button onClick={() => navigate(-1)} className="flex items-center gap-2 text-slate-500 hover:text-slate-700">
        <ArrowLeft className="w-4 h-4" /> Zurück
      </button>

      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-gradient-to-br from-amber-400 via-orange-400 to-rose-400 rounded-2xl p-6 text-white text-center"
      >
        <Crown className="w-12 h-12 mx-auto mb-3" />
        <h1 className="text-2xl font-bold">ChallengeUp Premium</h1>
        <p className="text-sm opacity-90 mt-2">Hol das Maximum aus deiner Selbstverbesserung</p>
      </motion.div>

      <div className="bg-white rounded-2xl border border-slate-100 p-6 space-y-4">
        <h2 className="font-semibold text-slate-800">Was du bekommst:</h2>
        {features.map((f, i) => (
          <div key={i} className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-amber-50 flex items-center justify-center">
              <f.icon className="w-4 h-4 text-amber-600" />
            </div>
            <span className="text-sm text-slate-700">{f.text}</span>
          </div>
        ))}
      </div>

      {profile?.is_premium ? (
        <div className="bg-emerald-50 rounded-2xl p-5 text-center border border-emerald-200">
          <Check className="w-8 h-8 text-emerald-500 mx-auto mb-2" />
          <p className="font-semibold text-emerald-700">Du bist Premium-Nutzer!</p>
          <p className="text-sm text-emerald-600 mt-1">Genieße alle Vorteile.</p>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-100 p-6 text-center">
          <p className="text-3xl font-bold text-slate-800">4,99 €<span className="text-base font-normal text-slate-400"> / Monat</span></p>
          <p className="text-xs text-slate-400 mt-1">Jederzeit kündbar</p>
          <Button
            className="w-full mt-4 bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 rounded-xl py-5 text-base"
            disabled={activating}
            onClick={handleActivate}
          >
            {activating ? "Wird aktiviert..." : "Jetzt Premium werden"}
          </Button>
          <p className="text-[10px] text-slate-400 mt-3">Stripe-Integration folgt. Aktuell wird Premium direkt aktiviert (MVP).</p>
        </div>
      )}
    </div>
  );
}