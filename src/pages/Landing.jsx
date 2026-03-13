import React from "react";
import { base44 } from "@/api/base44Client";
import { createPageUrl } from "@/utils";
import { motion } from "framer-motion";
import { Flame, Target, TrendingUp, Trophy, ArrowRight, Sparkles } from "lucide-react";

export default function Landing() {
  const handleStart = async () => {
    try {
      const isAuth = await base44.auth.isAuthenticated();
      if (isAuth) window.location.href = createPageUrl("Home");
      else base44.auth.redirectToLogin(createPageUrl("Home"));
    } catch {
      base44.auth.redirectToLogin(createPageUrl("Home"));
    }
  };

  return (
    <div className="min-h-screen flex flex-col" style={{ background: "rgb(248 247 255)" }}>
      {/* Nav */}
      <header className="px-6 py-5 flex items-center justify-between max-w-5xl mx-auto w-full">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-violet-500 to-indigo-600 flex items-center justify-center">
            <Flame className="w-4 h-4 text-white" />
          </div>
          <span className="font-bold text-slate-800">ChallengeUp</span>
        </div>
        <button
          onClick={handleStart}
          className="text-sm font-semibold text-violet-600 hover:text-violet-700 transition-colors"
        >
          Anmelden
        </button>
      </header>

      {/* Hero */}
      <div className="flex-1 flex flex-col items-center justify-center px-6 pb-20 pt-10 max-w-2xl mx-auto text-center">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="space-y-6"
        >
          <div className="inline-flex items-center gap-2 bg-violet-50 text-violet-600 px-4 py-2 rounded-full text-sm font-semibold border border-violet-100">
            <Sparkles className="w-3.5 h-3.5" />
            Dein persönlicher Fortschritts-Coach
          </div>

          <h1 className="text-5xl sm:text-6xl font-black text-slate-900 leading-tight tracking-tight">
            Jeden Tag
            <br />
            <span className="bg-gradient-to-r from-violet-500 to-indigo-500 bg-clip-text text-transparent">
              ein bisschen besser
            </span>
          </h1>

          <p className="text-lg text-slate-500 max-w-md mx-auto leading-relaxed">
            Personalisierte Mini-Challenges, ein Timer-System und echte Belohnungen – damit Fortschritt zur Gewohnheit wird.
          </p>

          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={handleStart}
            className="inline-flex items-center gap-2 bg-gradient-to-r from-violet-500 to-indigo-600 text-white px-8 py-4 rounded-2xl text-base font-bold shadow-lg shadow-violet-200 hover:shadow-xl hover:shadow-violet-200 transition-shadow"
          >
            Kostenlos starten <ArrowRight className="w-5 h-5" />
          </motion.button>
        </motion.div>

        {/* Features */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.25 }}
          className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-20 w-full"
        >
          {[
            { icon: Target, label: "Tägliche Challenges", desc: "Personalisiert für dich", color: "bg-violet-50 text-violet-500" },
            { icon: Flame, label: "Timer-System", desc: "Fokussiert arbeiten", color: "bg-orange-50 text-orange-500" },
            { icon: TrendingUp, label: "Skill-Wachstum", desc: "Fortschritt sichtbar machen", color: "bg-emerald-50 text-emerald-500" },
            { icon: Trophy, label: "Echte Belohnungen", desc: "Coins & Coupons", color: "bg-amber-50 text-amber-500" },
          ].map((f, i) => (
            <div key={i} className="bg-white rounded-2xl p-5 border border-slate-100 shadow-sm text-center hover:shadow-md transition-shadow">
              <div className={`w-10 h-10 rounded-xl ${f.color} flex items-center justify-center mx-auto mb-3`}>
                <f.icon className="w-5 h-5" />
              </div>
              <p className="text-xs font-bold text-slate-700">{f.label}</p>
              <p className="text-xs text-slate-400 mt-1">{f.desc}</p>
            </div>
          ))}
        </motion.div>
      </div>
    </div>
  );
}