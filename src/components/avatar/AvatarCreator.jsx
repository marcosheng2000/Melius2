/**
 * AVATAR CREATOR
 * Charakter-Erstellung – spielerisch, visuell, App-Store-ready.
 * Kein langweiliges Formular. Klare Auswahl + Echtzeit-Vorschau.
 */

import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ChevronRight, ChevronLeft } from "lucide-react";

// ── Daten ────────────────────────────────────────────────────────────────────

export const SPECIES = [
  { key: "warrior",  emoji: "⚔️",  label: "Krieger",   desc: "Stark & ausdauernd",    bg: "from-red-900/60 to-red-950/40",    border: "border-red-600/40",    glow: "shadow-red-700/30" },
  { key: "mage",     emoji: "🔮",  label: "Magier",    desc: "Klug & fokussiert",      bg: "from-violet-900/60 to-violet-950/40", border: "border-violet-600/40", glow: "shadow-violet-700/30" },
  { key: "rogue",    emoji: "🗡️",  label: "Schatten",  desc: "Schnell & diszipliniert",bg: "from-slate-800/60 to-slate-950/40", border: "border-slate-500/40",  glow: "shadow-slate-600/30" },
  { key: "ranger",   emoji: "🏹",  label: "Ranger",    desc: "Ausdauernd & naturnah",  bg: "from-emerald-900/60 to-emerald-950/40", border: "border-emerald-600/40", glow: "shadow-emerald-700/30" },
  { key: "monk",     emoji: "🧘",  label: "Mönch",     desc: "Achtsam & ausgeglichen", bg: "from-amber-900/60 to-amber-950/40", border: "border-amber-600/40",  glow: "shadow-amber-700/30" },
  { key: "scholar",  emoji: "📚",  label: "Gelehrter", desc: "Wissenshungrig & neugierig", bg: "from-sky-900/60 to-sky-950/40", border: "border-sky-600/40",    glow: "shadow-sky-700/30" },
];

const COLOR_THEMES = [
  { key: "violet",   label: "Violett",   from: "#7c3aed", to: "#6d28d9", ring: "ring-violet-500" },
  { key: "amber",    label: "Gold",      from: "#d97706", to: "#b45309", ring: "ring-amber-500" },
  { key: "emerald",  label: "Smaragd",   from: "#059669", to: "#047857", ring: "ring-emerald-500" },
  { key: "rose",     label: "Rose",      from: "#e11d48", to: "#be123c", ring: "ring-rose-500" },
  { key: "sky",      label: "Himmel",    from: "#0284c7", to: "#0369a1", ring: "ring-sky-500" },
  { key: "slate",    label: "Stahl",     from: "#475569", to: "#334155", ring: "ring-slate-500" },
];

const VIBES = [
  { key: "focused",    emoji: "🎯", label: "Fokussiert", desc: "Zielstrebig & präzise" },
  { key: "energetic",  emoji: "⚡", label: "Energetisch", desc: "Lebendig & explosiv" },
  { key: "chill",      emoji: "🌊", label: "Entspannt",   desc: "Gelassen & stabil" },
  { key: "mysterious", emoji: "🌑", label: "Geheimnisvoll", desc: "Tief & intensiv" },
  { key: "balanced",   emoji: "☯️", label: "Ausgeglichen", desc: "Harmonie & Stärke" },
];

const OUTFITS = [
  { key: "casual",    emoji: "👕", label: "Casual" },
  { key: "armor",     emoji: "🛡️", label: "Rüstung" },
  { key: "robe",      emoji: "🥋", label: "Robe" },
  { key: "hoodie",    emoji: "🧥", label: "Hoodie" },
  { key: "cloak",     emoji: "🦸", label: "Umhang" },
];

const ACCESSORIES = [
  { key: "none",      emoji: "✨", label: "Keine" },
  { key: "headband",  emoji: "🎽", label: "Stirnband" },
  { key: "glasses",   emoji: "🕶️", label: "Brille" },
  { key: "crown",     emoji: "👑", label: "Krone" },
  { key: "scarf",     emoji: "🧣", label: "Schal" },
];

// ── Avatar Preview ────────────────────────────────────────────────────────────

export function AvatarPreview({ avatar, size = "lg", animate = true, showLevel = false }) {
  const sp = SPECIES.find(s => s.key === avatar?.species) || SPECIES[1];
  const theme = COLOR_THEMES.find(c => c.key === avatar?.color_theme) || COLOR_THEMES[0];
  const outfit = OUTFITS.find(o => o.key === avatar?.outfit);
  const acc = ACCESSORIES.find(a => a.key === avatar?.accessory);

  const sizes = {
    sm: { outer: "w-14 h-14", emoji: "text-2xl", ring: "ring-2" },
    md: { outer: "w-20 h-20", emoji: "text-3xl", ring: "ring-2" },
    lg: { outer: "w-32 h-32", emoji: "text-5xl", ring: "ring-4" },
    xl: { outer: "w-44 h-44", emoji: "text-7xl", ring: "ring-4" },
  };
  const s = sizes[size] || sizes.lg;

  const inner = (
    <div className={`${s.outer} relative flex items-center justify-center rounded-3xl ${s.ring} ring-white/10 shadow-2xl overflow-hidden`}
      style={{ background: `linear-gradient(135deg, ${theme.from}33, ${theme.to}55)` }}>
      {/* Glow */}
      <div className="absolute inset-0 opacity-20"
        style={{ background: `radial-gradient(circle at 50% 30%, ${theme.from}, transparent 70%)` }} />

      {/* Accessory (top) */}
      {acc && acc.key !== "none" && (
        <span className="absolute top-1 right-1 text-base leading-none">{acc.emoji}</span>
      )}

      {/* Main emoji */}
      <span className={`${s.emoji} relative z-10 select-none`}>{sp.emoji}</span>

      {/* Outfit (bottom) */}
      {outfit && outfit.key !== "none" && size === "lg" || size === "xl" ? (
        <span className="absolute bottom-2 text-sm leading-none">{outfit?.emoji}</span>
      ) : null}
    </div>
  );

  if (!animate) return inner;

  return (
    <motion.div
      animate={{ y: [0, -5, 0] }}
      transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
    >
      {inner}
    </motion.div>
  );
}

// ── Creator Steps ─────────────────────────────────────────────────────────────

function StepSpecies({ avatar, setAvatar }) {
  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-2xl font-black text-foreground">Wähle deine Klasse</h2>
        <p className="text-sm text-muted-foreground mt-1">Jede Klasse hat einen eigenen Stil und Vibe.</p>
      </div>
      <div className="grid grid-cols-2 gap-3">
        {SPECIES.map(sp => (
          <motion.button key={sp.key} whileTap={{ scale: 0.96 }}
            onClick={() => setAvatar(a => ({ ...a, species: sp.key }))}
            className={`relative p-4 rounded-2xl border-2 text-left transition-all bg-gradient-to-br ${sp.bg}
              ${avatar.species === sp.key ? `${sp.border} shadow-lg ${sp.glow}` : "border-white/8"}`}>
            <span className="text-3xl block mb-2">{sp.emoji}</span>
            <p className={`font-black text-sm ${avatar.species === sp.key ? "text-white" : "text-foreground"}`}>{sp.label}</p>
            <p className="text-[11px] text-muted-foreground mt-0.5">{sp.desc}</p>
            {avatar.species === sp.key && (
              <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }}
                className="absolute top-2 right-2 w-4 h-4 bg-white rounded-full flex items-center justify-center">
                <div className="w-2 h-2 rounded-full bg-violet-600" />
              </motion.div>
            )}
          </motion.button>
        ))}
      </div>
    </div>
  );
}

function StepAppearance({ avatar, setAvatar }) {
  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-2xl font-black text-foreground">Dein Look</h2>
        <p className="text-sm text-muted-foreground mt-1">Farbe, Outfit und Accessoire.</p>
      </div>

      {/* Farbe */}
      <div className="space-y-2">
        <p className="text-xs font-bold text-muted-foreground uppercase tracking-widest">Farb-Thema</p>
        <div className="flex gap-2.5 flex-wrap">
          {COLOR_THEMES.map(c => (
            <button key={c.key} onClick={() => setAvatar(a => ({ ...a, color_theme: c.key }))}
              className={`w-10 h-10 rounded-full ring-offset-background transition-all ${
                avatar.color_theme === c.key ? `ring-2 ring-offset-2 ${c.ring} scale-110` : "opacity-70"
              }`}
              style={{ background: `linear-gradient(135deg, ${c.from}, ${c.to})` }}
              title={c.label}
            />
          ))}
        </div>
      </div>

      {/* Outfit */}
      <div className="space-y-2">
        <p className="text-xs font-bold text-muted-foreground uppercase tracking-widest">Outfit</p>
        <div className="flex gap-2 flex-wrap">
          {OUTFITS.map(o => (
            <button key={o.key} onClick={() => setAvatar(a => ({ ...a, outfit: o.key }))}
              className={`flex flex-col items-center gap-1 px-3 py-2.5 rounded-xl border-2 transition-all ${
                avatar.outfit === o.key
                  ? "border-violet-500 bg-violet-950/40"
                  : "border-white/8 bg-card"
              }`}>
              <span className="text-xl">{o.emoji}</span>
              <span className="text-[10px] font-semibold text-muted-foreground">{o.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Accessoire */}
      <div className="space-y-2">
        <p className="text-xs font-bold text-muted-foreground uppercase tracking-widest">Accessoire</p>
        <div className="flex gap-2 flex-wrap">
          {ACCESSORIES.map(a => (
            <button key={a.key} onClick={() => setAvatar(av => ({ ...av, accessory: a.key }))}
              className={`flex flex-col items-center gap-1 px-3 py-2.5 rounded-xl border-2 transition-all ${
                avatar.accessory === a.key
                  ? "border-violet-500 bg-violet-950/40"
                  : "border-white/8 bg-card"
              }`}>
              <span className="text-xl">{a.emoji}</span>
              <span className="text-[10px] font-semibold text-muted-foreground">{a.label}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

function StepVibe({ avatar, setAvatar }) {
  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-2xl font-black text-foreground">Dein Vibe</h2>
        <p className="text-sm text-muted-foreground mt-1">Wie gehst du an Herausforderungen heran?</p>
      </div>
      <div className="space-y-2.5">
        {VIBES.map(v => (
          <motion.button key={v.key} whileTap={{ scale: 0.98 }}
            onClick={() => setAvatar(a => ({ ...a, vibe: v.key }))}
            className={`w-full flex items-center gap-4 p-4 rounded-2xl border-2 text-left transition-all ${
              avatar.vibe === v.key
                ? "border-violet-500 bg-violet-950/40"
                : "border-white/8 bg-card"
            }`}>
            <span className="text-3xl w-10">{v.emoji}</span>
            <div>
              <p className="font-black text-foreground">{v.label}</p>
              <p className="text-xs text-muted-foreground mt-0.5">{v.desc}</p>
            </div>
            {avatar.vibe === v.key && (
              <div className="ml-auto w-5 h-5 rounded-full bg-violet-500 flex items-center justify-center">
                <div className="w-2 h-2 bg-white rounded-full" />
              </div>
            )}
          </motion.button>
        ))}
      </div>
    </div>
  );
}

function StepName({ avatar, setAvatar }) {
  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-2xl font-black text-foreground">Nenne deinen Helden</h2>
        <p className="text-sm text-muted-foreground mt-1">Optional – du kannst auch deinen eigenen Namen nutzen.</p>
      </div>
      <input
        type="text"
        placeholder="z.B. Shadow, Blaze, Nova…"
        value={avatar.avatar_name || ""}
        onChange={e => setAvatar(a => ({ ...a, avatar_name: e.target.value }))}
        maxLength={20}
        className="w-full px-4 py-4 rounded-2xl border border-white/10 bg-card text-foreground text-lg font-bold
          focus:outline-none focus:ring-2 focus:ring-violet-500 placeholder:text-muted-foreground/40"
      />
    </div>
  );
}

// ── Main AvatarCreator Component ──────────────────────────────────────────────

const STEPS = ["species", "appearance", "vibe", "name"];

export default function AvatarCreator({ onComplete, initialAvatar = {} }) {
  const [step, setStep] = useState(0);
  const [dir, setDir] = useState(1);
  const [avatar, setAvatar] = useState({
    species: "mage",
    color_theme: "violet",
    outfit: "casual",
    accessory: "none",
    vibe: "focused",
    avatar_name: "",
    ...initialAvatar,
  });

  const go = (d) => { setDir(d); setStep(s => s + d); };

  const stepComponents = [
    <StepSpecies avatar={avatar} setAvatar={setAvatar} />,
    <StepAppearance avatar={avatar} setAvatar={setAvatar} />,
    <StepVibe avatar={avatar} setAvatar={setAvatar} />,
    <StepName avatar={avatar} setAvatar={setAvatar} />,
  ];

  const isLast = step === STEPS.length - 1;

  return (
    <div className="flex flex-col h-full">
      {/* Progress */}
      <div className="flex gap-1.5 mb-5">
        {STEPS.map((_, i) => (
          <div key={i} className={`h-1 flex-1 rounded-full transition-all duration-400 ${i <= step ? "bg-violet-500" : "bg-white/15"}`} />
        ))}
      </div>

      {/* Preview */}
      <div className="flex justify-center mb-5">
        <AvatarPreview avatar={avatar} size="lg" animate />
      </div>

      {/* Step content */}
      <div className="flex-1 overflow-y-auto">
        <AnimatePresence mode="wait">
          <motion.div
            key={step}
            initial={{ opacity: 0, x: dir * 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -dir * 20 }}
            transition={{ duration: 0.18 }}
          >
            {stepComponents[step]}
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Nav */}
      <div className="pt-4 space-y-2.5 shrink-0">
        <button
          onClick={() => isLast ? onComplete(avatar) : go(1)}
          className="w-full py-4 rounded-2xl font-black text-base text-white bg-violet-600 hover:bg-violet-500 active:scale-[0.98] transition-all flex items-center justify-center gap-2"
        >
          {isLast ? "Avatar erstellen →" : <>Weiter <ChevronRight className="w-4 h-4" /></>}
        </button>
        {step > 0 && (
          <button onClick={() => go(-1)}
            className="w-full py-3 rounded-2xl text-sm text-muted-foreground hover:text-foreground transition-colors flex items-center justify-center gap-1">
            <ChevronLeft className="w-4 h-4" /> Zurück
          </button>
        )}
      </div>
    </div>
  );
}