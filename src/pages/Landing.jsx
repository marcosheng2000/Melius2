import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { createPageUrl } from "@/utils";
import { motion } from "framer-motion";
import { Flame, Sword, Shield, Star, Zap, Trophy, ArrowRight, Sparkles, Crown } from "lucide-react";

const PARTICLES = Array.from({ length: 20 }, (_, i) => ({
  id: i,
  x: Math.random() * 100,
  y: Math.random() * 100,
  size: Math.random() * 3 + 1,
  delay: Math.random() * 3,
  duration: Math.random() * 4 + 3,
}));

export default function Landing() {
  const [glowing, setGlowing] = useState(false);

  useEffect(() => {
    const t = setInterval(() => setGlowing(g => !g), 2000);
    return () => clearInterval(t);
  }, []);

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
    <div className="min-h-screen flex flex-col bg-background overflow-hidden relative">

      {/* Animated background */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-0 left-1/4 w-96 h-96 bg-violet-600/10 rounded-full blur-3xl" />
        <div className="absolute bottom-1/4 right-1/4 w-80 h-80 bg-indigo-600/10 rounded-full blur-3xl" />
        {PARTICLES.map(p => (
          <motion.div
            key={p.id}
            className="absolute rounded-full bg-violet-400/30"
            style={{ left: `${p.x}%`, top: `${p.y}%`, width: p.size, height: p.size }}
            animate={{ opacity: [0, 1, 0], y: [0, -30, -60] }}
            transition={{ delay: p.delay, duration: p.duration, repeat: Infinity, ease: "easeOut" }}
          />
        ))}
      </div>

      {/* Nav */}
      <header className="relative z-10 px-6 py-5 flex items-center justify-between max-w-5xl mx-auto w-full">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-violet-500 to-indigo-600 flex items-center justify-center shadow-lg shadow-violet-900/40">
            <Flame className="w-5 h-5 text-white" />
          </div>
          <span className="font-black text-foreground text-lg tracking-tight">Melius</span>
        </div>
        <button
          onClick={handleStart}
          className="text-sm font-bold text-violet-400 hover:text-violet-300 transition-colors flex items-center gap-1"
        >
          Anmelden <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </header>

      {/* Hero */}
      <div className="relative z-10 flex-1 flex flex-col items-center justify-center px-6 pb-12 pt-6 max-w-2xl mx-auto text-center">

        {/* Level badge */}
        <motion.div
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.4 }}
          className="inline-flex items-center gap-2 bg-amber-950/60 text-amber-300 px-4 py-2 rounded-full text-xs font-black border border-amber-700/40 mb-6 uppercase tracking-widest"
        >
          <Crown className="w-3.5 h-3.5" />
          Starte dein Abenteuer
        </motion.div>

        {/* Title */}
        <motion.h1
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.1 }}
          className="text-5xl sm:text-7xl font-black text-foreground leading-tight tracking-tighter"
        >
          Level up
          <br />
          <span className="bg-gradient-to-r from-violet-400 via-fuchsia-400 to-indigo-400 bg-clip-text text-transparent">
            dein Leben.
          </span>
        </motion.h1>

        <motion.p
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.2 }}
          className="text-base text-slate-400 max-w-sm mx-auto leading-relaxed mt-5"
        >
          Tägliche Quests, XP-Belohnungen und ein Skill-Tree — dein echtes Leben als RPG.
        </motion.p>

        {/* CTA */}
        <motion.button
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.3 }}
          whileHover={{ scale: 1.04 }}
          whileTap={{ scale: 0.97 }}
          onClick={handleStart}
          className="mt-8 relative inline-flex items-center gap-3 bg-gradient-to-r from-violet-500 to-indigo-600 text-white px-10 py-4 rounded-2xl text-base font-black shadow-2xl shadow-violet-900/60 hover:shadow-violet-800/60 transition-shadow"
        >
          <Sword className="w-5 h-5" />
          Abenteuer beginnen
          <ArrowRight className="w-5 h-5" />
          {/* glow ring */}
          <motion.span
            className="absolute inset-0 rounded-2xl border-2 border-violet-400/50"
            animate={{ opacity: glowing ? 1 : 0.2, scale: glowing ? 1.04 : 1 }}
            transition={{ duration: 1 }}
          />
        </motion.button>

        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.6 }}
          className="mt-3 text-xs text-slate-600 font-medium"
        >
          Kostenlos · Kein Abo nötig
        </motion.p>

        {/* Feature cards – RPG style */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.4 }}
          className="grid grid-cols-2 gap-3 mt-14 w-full"
        >
          {[
            {
              icon: Sword,
              label: "Tägliche Quests",
              desc: "Personalisierte Challenges warten auf dich",
              color: "from-violet-500/20 to-violet-600/10",
              iconColor: "text-violet-400",
              border: "border-violet-700/30",
            },
            {
              icon: Zap,
              label: "XP & Level-Up",
              desc: "Werde stärker mit jedem Schritt",
              color: "from-amber-500/20 to-amber-600/10",
              iconColor: "text-amber-400",
              border: "border-amber-700/30",
            },
            {
              icon: Shield,
              label: "Streak-Shield",
              desc: "Schütze deinen Streak-Rekord",
              color: "from-emerald-500/20 to-emerald-600/10",
              iconColor: "text-emerald-400",
              border: "border-emerald-700/30",
            },
            {
              icon: Trophy,
              label: "Echte Belohnungen",
              desc: "Sammle Coins & exklusive Coupons",
              color: "from-rose-500/20 to-rose-600/10",
              iconColor: "text-rose-400",
              border: "border-rose-700/30",
            },
          ].map((f, i) => (
            <motion.div
              key={i}
              whileHover={{ y: -3, scale: 1.02 }}
              transition={{ duration: 0.15 }}
              className={`bg-gradient-to-br ${f.color} rounded-2xl p-4 border ${f.border} text-left`}
            >
              <div className={`w-9 h-9 rounded-xl bg-black/20 flex items-center justify-center mb-3`}>
                <f.icon className={`w-5 h-5 ${f.iconColor}`} />
              </div>
              <p className="text-xs font-black text-foreground">{f.label}</p>
              <p className="text-[11px] text-slate-400 mt-0.5 leading-snug">{f.desc}</p>
            </motion.div>
          ))}
        </motion.div>

        {/* Stats bar */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.7 }}
          className="flex items-center gap-6 mt-10 text-center"
        >
          {[
            { value: "10K+", label: "Quests erledigt" },
            { value: "500+", label: "Helden aktiv" },
            { value: "4.9★", label: "Bewertung" },
          ].map((s, i) => (
            <div key={i} className="flex-1">
              <p className="text-lg font-black text-foreground">{s.value}</p>
              <p className="text-[10px] text-slate-500 mt-0.5">{s.label}</p>
            </div>
          ))}
        </motion.div>

      </div>
    </div>
  );
}