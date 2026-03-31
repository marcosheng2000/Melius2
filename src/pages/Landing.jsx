import React, { useState } from "react";
import auth from "@/services/auth";
import { createPageUrl } from "@/utils";
import { motion } from "framer-motion";
import { ArrowRight, CheckCircle2 } from "lucide-react";

const QUEST_PREVIEW = {
  category: "Fitness",
  emoji: "💪",
  title: "10 Minuten Stretching",
  description: "Starte den Tag mit einem kurzen Dehnprogramm für Rücken und Schultern.",
  duration: "10 Min",
  xp: "+40 XP",
};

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
      <header className="px-6 pt-12 pb-4 flex items-center justify-between max-w-md mx-auto w-full">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl bg-violet-600 flex items-center justify-center">
            <span className="text-white text-base">M</span>
          </div>
          <span className="font-bold text-foreground text-lg tracking-tight">Melius</span>
        </div>
        <button
          onClick={handleStart}
          className="text-sm font-semibold text-violet-400 hover:text-violet-300 transition-colors"
        >
          Anmelden
        </button>
      </header>

      {/* Main */}
      <main className="flex-1 flex flex-col justify-between px-6 max-w-md mx-auto w-full pb-12">
        {/* Hero Text */}
        <div className="mt-10">
          <motion.p
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
            className="text-xs font-semibold text-violet-400 uppercase tracking-widest mb-4"
          >
            Täglich besser werden
          </motion.p>
          <motion.h1
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.08 }}
            className="text-4xl font-black text-foreground leading-tight tracking-tight"
          >
            In 30 Sekunden
            <br />
            <span className="text-violet-400">deine erste Quest.</span>
          </motion.h1>
          <motion.p
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.16 }}
            className="text-base text-muted-foreground mt-4 leading-relaxed"
          >
            Melius gibt dir jeden Tag eine persönliche Aufgabe — klein genug um zu starten, groß genug um etwas zu verändern.
          </motion.p>
        </div>

        {/* Quest Preview Card */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.28 }}
          className="mt-10"
        >
          <p className="text-xs font-semibold text-muted-foreground mb-3 uppercase tracking-wider">Beispiel Quest für heute</p>
          <div className="bg-card border border-white/10 rounded-2xl p-5">
            <div className="flex items-center gap-2 mb-3">
              <span className="text-lg">{QUEST_PREVIEW.emoji}</span>
              <span className="text-xs font-bold text-violet-400 uppercase tracking-wide">{QUEST_PREVIEW.category}</span>
            </div>
            <p className="font-black text-foreground text-base leading-snug">{QUEST_PREVIEW.title}</p>
            <p className="text-sm text-muted-foreground mt-2 leading-relaxed">{QUEST_PREVIEW.description}</p>
            <div className="flex items-center gap-4 mt-4 pt-4 border-t border-white/8">
              <span className="text-xs text-muted-foreground">⏱ {QUEST_PREVIEW.duration}</span>
              <span className="text-xs text-violet-400 font-semibold">{QUEST_PREVIEW.xp}</span>
              <span className="ml-auto text-xs font-bold text-emerald-400 flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" /> Heute machbar
              </span>
            </div>
          </div>
        </motion.div>

        {/* Points */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.38 }}
          className="mt-8 space-y-3"
        >
          {[
            "Quests passen sich deinem Level an",
            "Täglich neue Aufgaben in deinen Bereichen",
            "Fortschritt sichtbar — Tag für Tag",
          ].map((item, i) => (
            <div key={i} className="flex items-start gap-3">
              <div className="w-5 h-5 rounded-full bg-violet-600/20 flex items-center justify-center shrink-0 mt-0.5">
                <div className="w-1.5 h-1.5 rounded-full bg-violet-400" />
              </div>
              <p className="text-sm text-muted-foreground leading-snug">{item}</p>
            </div>
          ))}
        </motion.div>

        {/* CTA */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.48 }}
          className="mt-10"
        >
          <button
            onClick={handleStart}
            disabled={loading}
            className="w-full flex items-center justify-center gap-2 bg-violet-600 hover:bg-violet-500 active:scale-[0.98] text-white font-bold text-base py-4 rounded-2xl shadow-lg shadow-violet-900/30 transition-all disabled:opacity-70"
          >
            {loading ? (
              <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            ) : (
              <>
                Jetzt starten <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
          <p className="text-center text-xs text-muted-foreground mt-3">Kostenlos · Kein Abo</p>
        </motion.div>
      </main>
    </div>
  );
}