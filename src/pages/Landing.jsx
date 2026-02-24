import React from "react";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { base44 } from "@/api/base44Client";
import { Flame, Target, Network, Trophy, ArrowRight, Star, Zap, Shield } from "lucide-react";
import { Button } from "@/components/ui/button";
import { motion } from "framer-motion";

export default function Landing() {
  const handleStart = async () => {
    try {
      const isAuth = await base44.auth.isAuthenticated();
      if (isAuth) {
        window.location.href = createPageUrl("Home");
      } else {
        base44.auth.redirectToLogin(createPageUrl("Home"));
      }
    } catch {
      base44.auth.redirectToLogin(createPageUrl("Home"));
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-indigo-50/30 to-amber-50/20">
      {/* Hero */}
      <div className="max-w-5xl mx-auto px-4 pt-12 pb-20">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="text-center"
        >
          <div className="inline-flex items-center gap-2 bg-indigo-50 text-indigo-600 px-4 py-2 rounded-full text-sm font-medium mb-8">
            <Flame className="w-4 h-4" />
            Dein täglicher Fortschritt zählt
          </div>
          
          <h1 className="text-4xl sm:text-6xl font-extrabold text-slate-900 tracking-tight leading-tight mb-6">
            Werde jeden Tag
            <br />
            <span className="bg-gradient-to-r from-indigo-500 to-violet-500 bg-clip-text text-transparent">
              ein bisschen besser
            </span>
          </h1>
          
          <p className="text-lg sm:text-xl text-slate-500 max-w-2xl mx-auto mb-10 leading-relaxed">
            ChallengeUp schlägt dir täglich passende Mini-Challenges vor. 
            Sammle Coins, baue dein Fähigkeitsnetz aus und bleib motiviert – Schritt für Schritt.
          </p>

          <Button
            onClick={handleStart}
            className="bg-indigo-500 hover:bg-indigo-600 text-white px-8 py-6 text-lg rounded-2xl shadow-lg shadow-indigo-200 transition-all hover:shadow-xl hover:shadow-indigo-200"
          >
            Jetzt starten
            <ArrowRight className="w-5 h-5 ml-2" />
          </Button>
        </motion.div>

        {/* Features */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.3 }}
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mt-24"
        >
          {[
            { icon: Target, title: "Tägliche Challenges", desc: "Personalisierte Aufgaben für deine Ziele", color: "indigo" },
            { icon: Zap, title: "Coins & Belohnungen", desc: "Verdiene Coins für jeden Fortschritt", color: "amber" },
            { icon: Network, title: "Fähigkeitsnetz", desc: "Sieh wie deine Skills wachsen", color: "emerald" },
            { icon: Trophy, title: "Streaks", desc: "Halte deine Serie und werde stärker", color: "orange" },
          ].map((feature, i) => (
            <div
              key={i}
              className="bg-white rounded-2xl p-6 border border-slate-100 hover:border-slate-200 transition-all hover:shadow-lg group"
            >
              <div className={`w-12 h-12 rounded-xl bg-${feature.color}-50 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform`}>
                <feature.icon className={`w-6 h-6 text-${feature.color}-500`} />
              </div>
              <h3 className="font-semibold text-slate-800 mb-2">{feature.title}</h3>
              <p className="text-sm text-slate-500">{feature.desc}</p>
            </div>
          ))}
        </motion.div>
      </div>
    </div>
  );
}