import React, { useRef, useEffect, useState, useMemo } from "react";
import { motion, useScroll, useTransform } from "framer-motion";
import { Link } from "react-router-dom";

// ─── Zone configuration ───────────────────────────────────────────────────────
const ZONES = [
  {
    key: "fokus",
    label: "Fokus",
    emoji: "🎯",
    page: "/Quests",
    color: "#7c3aed",        // violet
    glow: "rgba(124,58,237,0.25)",
    dim: "rgba(124,58,237,0.08)",
    orbs: ["rgba(124,58,237,0.35)", "rgba(139,92,246,0.2)"],
    category: "produktivitaet",
  },
  {
    key: "fitness",
    label: "Fitness",
    emoji: "💪",
    page: "/Quests",
    color: "#059669",        // emerald
    glow: "rgba(5,150,105,0.25)",
    dim: "rgba(5,150,105,0.08)",
    orbs: ["rgba(5,150,105,0.35)", "rgba(16,185,129,0.2)"],
    category: "fitness",
  },
  {
    key: "lernen",
    label: "Lernen",
    emoji: "📚",
    page: "/SkillTree",
    color: "#0284c7",        // sky
    glow: "rgba(2,132,199,0.25)",
    dim: "rgba(2,132,199,0.08)",
    orbs: ["rgba(2,132,199,0.35)", "rgba(56,189,248,0.2)"],
    category: "lernen",
  },
  {
    key: "achtsamkeit",
    label: "Achtsamkeit",
    emoji: "🧘",
    page: "/Quests",
    color: "#c2410c",        // amber/warm
    glow: "rgba(194,65,12,0.2)",
    dim: "rgba(251,191,36,0.06)",
    orbs: ["rgba(217,119,6,0.3)", "rgba(251,191,36,0.15)"],
    category: "achtsamkeit",
  },
];

// ─── Floating orb (purely decorative, no perf hit) ───────────────────────────
function FloatingOrb({ color, size, x, y, duration, delay }) {
  return (
    <motion.div
      className="absolute rounded-full pointer-events-none"
      style={{
        width: size,
        height: size,
        left: `${x}%`,
        top: `${y}%`,
        background: `radial-gradient(circle, ${color} 0%, transparent 70%)`,
        filter: "blur(32px)",
      }}
      animate={{ y: [0, -18, 0], opacity: [0.6, 1, 0.6] }}
      transition={{ duration, delay, repeat: Infinity, ease: "easeInOut" }}
    />
  );
}

// ─── Node dot (clickable progress point) ────────────────────────────────────
function ProgressNode({ color, glow, filled, label, sublabel, x, y, page, delay }) {
  return (
    <Link to={page}>
      <motion.div
        className="absolute flex flex-col items-center gap-1.5 cursor-pointer"
        style={{ left: `${x}%`, top: `${y}%`, transform: "translate(-50%, -50%)" }}
        initial={{ opacity: 0, scale: 0.5 }}
        whileInView={{ opacity: 1, scale: 1 }}
        whileHover={{ scale: 1.15 }}
        whileTap={{ scale: 0.9 }}
        viewport={{ once: true }}
        transition={{ duration: 0.5, delay, type: "spring", stiffness: 200 }}
      >
        {/* Outer ring pulse */}
        {filled && (
          <motion.div
            className="absolute rounded-full"
            style={{
              width: 40, height: 40,
              border: `1.5px solid ${color}`,
              top: "50%", left: "50%",
              transform: "translate(-50%, -50%)",
            }}
            animate={{ scale: [1, 1.6, 1], opacity: [0.5, 0, 0.5] }}
            transition={{ duration: 2.5, repeat: Infinity, ease: "easeOut" }}
          />
        )}
        {/* Dot */}
        <div
          className="w-7 h-7 rounded-full flex items-center justify-center relative z-10"
          style={{
            background: filled
              ? `radial-gradient(circle, ${color} 0%, ${color}88 100%)`
              : "rgba(255,255,255,0.06)",
            border: `1.5px solid ${filled ? color : "rgba(255,255,255,0.12)"}`,
            boxShadow: filled ? `0 0 16px ${glow}` : "none",
          }}
        >
          {filled && (
            <div className="w-2.5 h-2.5 rounded-full bg-white/90" />
          )}
        </div>
        {label && (
          <span
            className="text-[9px] font-bold tracking-wide whitespace-nowrap"
            style={{ color: filled ? color : "rgba(255,255,255,0.3)" }}
          >
            {label}
          </span>
        )}
        {sublabel && (
          <span className="text-[8px] text-white/25 whitespace-nowrap -mt-1">{sublabel}</span>
        )}
      </motion.div>
    </Link>
  );
}

// ─── Zone card ───────────────────────────────────────────────────────────────
function ZoneCard({ zone, progress, index }) {
  const ref = useRef(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const y = useTransform(scrollYProgress, [0, 1], [30, -30]);
  const opacity = useTransform(scrollYProgress, [0, 0.2, 0.8, 1], [0, 1, 1, 0.4]);

  // How many nodes to show (0–4) based on progress %
  const nodeCount = Math.max(1, Math.round((progress / 100) * 4));

  // Static node positions (within each zone card)
  const nodes = [
    { x: 20, y: 35, label: "Start",    sublabel: null },
    { x: 50, y: 60, label: "Mitte",    sublabel: null },
    { x: 78, y: 30, label: "Fortschritt", sublabel: null },
    { x: 55, y: 15, label: "Meister",  sublabel: null },
  ];

  return (
    <motion.div
      ref={ref}
      style={{ opacity }}
      className="relative rounded-3xl overflow-hidden"
      initial={{ opacity: 0, y: 40 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-60px" }}
      transition={{ duration: 0.7, delay: index * 0.12, ease: [0.25, 0.46, 0.45, 0.94] }}
    >
      {/* Background */}
      <div
        className="absolute inset-0"
        style={{
          background: `radial-gradient(ellipse at 30% 40%, ${zone.glow} 0%, transparent 60%), ${zone.dim}`,
          backdropFilter: "blur(1px)",
        }}
      />
      {/* Top border accent */}
      <div
        className="absolute top-0 left-6 right-6 h-px"
        style={{ background: `linear-gradient(90deg, transparent, ${zone.color}66, transparent)` }}
      />

      {/* Floating orbs (parallax layer) */}
      <motion.div className="absolute inset-0 pointer-events-none" style={{ y }}>
        <FloatingOrb color={zone.orbs[0]} size={80} x={10} y={10} duration={4.5} delay={0} />
        <FloatingOrb color={zone.orbs[1]} size={60} x={70} y={55} duration={5.5} delay={1.2} />
      </motion.div>

      {/* Content */}
      <div className="relative z-10 p-6" style={{ minHeight: 200 }}>
        {/* Header */}
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2.5">
            <span className="text-2xl">{zone.emoji}</span>
            <div>
              <p className="text-base font-black text-white leading-none">{zone.label}</p>
              <p className="text-[10px] mt-0.5" style={{ color: zone.color }}>
                {progress}% erreicht
              </p>
            </div>
          </div>
          {/* Progress pill */}
          <div
            className="px-3 py-1 rounded-full text-[10px] font-bold"
            style={{
              background: `${zone.color}22`,
              border: `1px solid ${zone.color}44`,
              color: zone.color,
            }}
          >
            Lvl {nodeCount}
          </div>
        </div>

        {/* Progress bar */}
        <div className="h-1 rounded-full bg-white/8 mb-5 overflow-hidden">
          <motion.div
            className="h-full rounded-full"
            style={{ background: zone.color }}
            initial={{ width: 0 }}
            whileInView={{ width: `${progress}%` }}
            viewport={{ once: true }}
            transition={{ duration: 1.2, delay: 0.3 + index * 0.1, ease: "easeOut" }}
          />
        </div>

        {/* Node map */}
        <div className="relative" style={{ height: 100 }}>
          {/* Connecting line */}
          <svg className="absolute inset-0 w-full h-full pointer-events-none" style={{ overflow: "visible" }}>
            {nodes.slice(0, 4).map((n, i) => {
              if (i === 0) return null;
              const prev = nodes[i - 1];
              const isFilled = i < nodeCount;
              return (
                <motion.line
                  key={i}
                  x1={`${prev.x}%`} y1={`${prev.y}%`}
                  x2={`${n.x}%`}   y2={`${n.y}%`}
                  stroke={isFilled ? zone.color : "rgba(255,255,255,0.08)"}
                  strokeWidth="1"
                  strokeDasharray="4 4"
                  initial={{ pathLength: 0 }}
                  whileInView={{ pathLength: 1 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.8, delay: 0.6 + i * 0.15 }}
                />
              );
            })}
          </svg>
          {nodes.map((node, i) => (
            <ProgressNode
              key={i}
              color={zone.color}
              glow={zone.glow}
              filled={i < nodeCount}
              label={node.label}
              x={node.x}
              y={node.y}
              page={zone.page}
              delay={0.4 + i * 0.1 + index * 0.05}
            />
          ))}
        </div>
      </div>

      {/* Bottom border */}
      <div
        className="absolute bottom-0 left-0 right-0 h-px"
        style={{ background: `linear-gradient(90deg, transparent, ${zone.color}33, transparent)` }}
      />
    </motion.div>
  );
}

// ─── World intro divider ──────────────────────────────────────────────────────
function WorldDivider() {
  return (
    <div className="relative py-8 flex flex-col items-center gap-3">
      {/* Vertical line */}
      <motion.div
        className="w-px bg-gradient-to-b from-transparent via-white/20 to-transparent"
        style={{ height: 48 }}
        initial={{ scaleY: 0 }}
        whileInView={{ scaleY: 1 }}
        viewport={{ once: true }}
        transition={{ duration: 0.6 }}
      />
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{ duration: 0.5, delay: 0.3 }}
        className="flex flex-col items-center gap-1"
      >
        <p className="text-[10px] font-bold tracking-widest uppercase text-white/30">Deine Welt</p>
        <p className="text-xs text-white/20">Scroll zum Erkunden</p>
      </motion.div>
      <motion.div
        className="w-px bg-gradient-to-b from-white/20 to-transparent"
        style={{ height: 32 }}
        initial={{ scaleY: 0 }}
        whileInView={{ scaleY: 1 }}
        viewport={{ once: true }}
        transition={{ duration: 0.5, delay: 0.4 }}
      />
    </div>
  );
}

// ─── Main component ───────────────────────────────────────────────────────────
export default function ProgressWorld({ profile, todayQuests, skillProgress = [] }) {
  const containerRef = useRef(null);
  const { scrollYProgress } = useScroll({ target: containerRef });

  // Derive per-category progress from skill data + daily quests
  const completedToday = todayQuests?.filter(q => q.status === "completed") || [];

  function getCategoryProgress(cat) {
    // Try skill progress first
    const sp = skillProgress.find(s => s.category === cat);
    if (sp && sp.xp > 0) return Math.min(100, Math.round((sp.xp / 400) * 100));
    // Fall back to quest completion rate for this category today
    const catQuests = todayQuests?.filter(q => q.category === cat) || [];
    if (catQuests.length > 0) {
      const done = catQuests.filter(q => q.status === "completed").length;
      return Math.round((done / catQuests.length) * 100);
    }
    // Use overall XP level as baseline so the world isn't completely empty
    const baseLevel = Math.min(40, (profile?.level || 1) * 5);
    return baseLevel;
  }

  const zoneData = ZONES.map(z => ({
    ...z,
    progress: getCategoryProgress(z.category),
  }));

  return (
    <div ref={containerRef} className="relative">
      <WorldDivider />

      {/* World background gradient */}
      <div
        className="relative rounded-3xl overflow-hidden mx-0"
        style={{
          background: "linear-gradient(180deg, rgba(15,10,30,0) 0%, rgba(10,8,20,0.95) 8%, rgba(8,6,18,1) 100%)",
          paddingBottom: 32,
        }}
      >
        {/* Ambient stars layer */}
        <AmbientStars />

        {/* Section title */}
        <motion.div
          className="px-4 pt-6 pb-2 text-center"
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 0.8 }}
        >
          <p className="text-xs font-bold tracking-widest uppercase text-white/25 mb-1">Fortschritts-Welt</p>
          <h3 className="text-xl font-black text-white/80">
            {(profile?.display_name || "Dein") + "s Universum"}
          </h3>
        </motion.div>

        {/* Zone cards grid */}
        <div className="px-4 pt-4 space-y-4">
          {zoneData.map((zone, i) => (
            <ZoneCard key={zone.key} zone={zone} progress={zone.progress} index={i} />
          ))}
        </div>

        {/* Bottom fade */}
        <div
          className="absolute bottom-0 left-0 right-0 h-16 pointer-events-none"
          style={{ background: "linear-gradient(to bottom, transparent, rgba(8,6,18,0.8))" }}
        />
      </div>
    </div>
  );
}

// ─── Ambient background stars ─────────────────────────────────────────────────
function AmbientStars() {
  const stars = React.useMemo(() => (
    Array.from({ length: 30 }, (_, i) => ({
      id: i,
      x: Math.random() * 100,
      y: Math.random() * 100,
      size: Math.random() * 1.5 + 0.5,
      dur: 2.5 + Math.random() * 3,
      delay: Math.random() * 3,
    }))
  ), []);

  return (
    <div className="absolute inset-0 pointer-events-none overflow-hidden">
      {stars.map(s => (
        <motion.div
          key={s.id}
          className="absolute rounded-full bg-white"
          style={{
            width: s.size,
            height: s.size,
            left: `${s.x}%`,
            top: `${s.y}%`,
          }}
          animate={{ opacity: [0.1, 0.5, 0.1] }}
          transition={{ duration: s.dur, delay: s.delay, repeat: Infinity, ease: "easeInOut" }}
        />
      ))}
    </div>
  );
}