import React, { useState } from "react";
import auth from "@/services/auth";
import { createPageUrl } from "@/utils";
import { motion } from "framer-motion";
import { ArrowRight } from "lucide-react";

export default function Landing() {
  const [loading, setLoading] = useState(false);

  const handleStart = async () => {
    setLoading(true);
    try {
      const isAuth = await auth.isAuthenticated();
      if (isAuth) window.location.href = createPageUrl("Home");
      else auth.redirectToLogin(createPageUrl("Home"));
    } catch {
      auth.redirectToLogin(createPageUrl("Home"));
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-background">
      {/* Header */}
      <header className="px-6 pt-14 flex items-center justify-between max-w-md mx-auto w-full">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl bg-violet-600 flex items-center justify-center">
            <span className="text-white text-sm font-black">M</span>
          </div>
          <span className="font-bold text-foreground text-base tracking-tight">Melius</span>
        </div>
        <button
          onClick={handleStart}
          className="text-sm font-semibold text-muted-foreground hover:text-foreground transition-colors"
        >
          Anmelden
        </button>
      </header>

      {/* Main */}
      <main className="flex-1 flex flex-col px-6 max-w-md mx-auto w-full pt-14 pb-12">

        {/* Hero */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          <h1 className="text-[2.6rem] font-black text-foreground leading-[1.12] tracking-tight">
            Jeden Tag<br />
            <span className="text-violet-400">ein bisschen besser.</span>
          </h1>
          <p className="text-base text-muted-foreground mt-5 leading-relaxed max-w-xs">
            Du bekommst täglich eine kleine, persönliche Aufgabe. In wenigen Minuten machst du echten Fortschritt.
          </p>
        </motion.div>

        {/* Quest Preview */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.18 }}
          className="mt-10"
        >
          <div className="bg-card border border-white/10 rounded-3xl p-5">
            <div className="flex items-center gap-2 mb-4">
              <div className="w-8 h-8 rounded-xl bg-rose-500/15 flex items-center justify-center">
                <span className="text-base">💪</span>
              </div>
              <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Heutige Quest</span>
            </div>
            <p className="font-bold text-foreground text-base leading-snug">
              10 Minuten Stretching
            </p>
            <p className="text-sm text-muted-foreground mt-1.5 leading-relaxed">
              Starte den Tag mit einer kurzen Dehneinheit für Rücken und Schultern.
            </p>
            <div className="flex items-center gap-3 mt-4 pt-4 border-t border-white/8 text-xs text-muted-foreground">
              <span>⏱ 10 Min</span>
              <span className="text-violet-400 font-semibold">+40 XP</span>
              <span className="ml-auto text-emerald-400 font-semibold">Für heute</span>
            </div>
          </div>
        </motion.div>

        {/* Features */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.32 }}
          className="mt-8 space-y-3.5"
        >
          {[
            { emoji: "🎯", text: "Aufgaben passend zu deinen Zielen" },
            { emoji: "📈", text: "Sichtbarer Fortschritt jeden Tag" },
            { emoji: "🔓", text: "Kein Abo. Du bestimmst dein Tempo." },
          ].map((item, i) => (
            <div key={i} className="flex items-center gap-3">
              <span className="text-base w-6 text-center">{item.emoji}</span>
              <p className="text-sm text-muted-foreground">{item.text}</p>
            </div>
          ))}
        </motion.div>

        {/* CTA */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.44 }}
          className="mt-auto pt-12"
        >
          <button
            onClick={handleStart}
            disabled={loading}
            className="w-full flex items-center justify-center gap-2.5 bg-violet-600 hover:bg-violet-500 active:scale-[0.97] text-white font-bold text-base py-4 rounded-2xl transition-all disabled:opacity-60"
          >
            {loading ? (
              <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            ) : (
              <>Erste Quest starten <ArrowRight className="w-4 h-4" /></>
            )}
          </button>
          <p className="text-center text-xs text-muted-foreground mt-3">Kostenlos · Keine Werbung</p>
        </motion.div>

      </main>
    </div>
  );
}