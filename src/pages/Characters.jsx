import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Coins, Sparkles, Star, Zap, ChevronRight, X, Lock } from "lucide-react";
import { base44 } from "@/api/base44Client";
import auth from "@/services/auth";
import { UserProfileRepo } from "@/services/db";
import { CHARACTERS, RARITY, PULL_COSTS, pullCharacters, getCharactersForLevel } from "@/lib/characters";
import { toast } from "sonner";

export default function Characters() {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [owned, setOwned] = useState([]); // UserCharacter records
  const [tab, setTab] = useState("collection"); // "collection" | "pull"
  const [pulling, setPulling] = useState(false);
  const [pullResult, setPullResult] = useState(null); // Array von gezogenen Chars
  const [loading, setLoading] = useState(true);

  useEffect(() => { init(); }, []);

  const init = async () => {
    const u = await auth.me();
    setUser(u);
    const profiles = await UserProfileRepo.filter({ created_by: u.email });
    if (profiles.length > 0) setProfile(profiles[0]);
    const ownedChars = await base44.entities.UserCharacter.filter({ user_email: u.email });
    setOwned(ownedChars);
    setLoading(false);
  };

  const handlePull = async (count) => {
    if (!profile || !user) return;
    const cost = count === 1 ? PULL_COSTS.single : PULL_COSTS.multi;
    if ((profile.coin_balance || 0) < cost) { toast.error("Nicht genug Coins!"); return; }
    setPulling(true);

    const results = pullCharacters(count);
    const newBalance = (profile.coin_balance || 0) - cost;

    // Coins abziehen
    await UserProfileRepo.update(profile.id, { coin_balance: newBalance });
    setProfile(p => ({ ...p, coin_balance: newBalance }));

    // Charaktere speichern
    const newOwned = [];
    for (const char of results) {
      const existing = owned.find(o => o.character_id === char.id);
      if (!existing) {
        const record = await base44.entities.UserCharacter.create({
          user_email: user.email,
          character_id: char.id,
          character_name: char.name,
          rarity: char.rarity,
          evolution_stage: char.stage,
          obtained_via: "pull",
        });
        newOwned.push(record);
      }
    }
    setOwned(prev => [...prev, ...newOwned]);

    await base44.entities.Transaction.create({
      user_email: user.email, type: "spend", amount: -cost,
      reason: `Charakter-Ziehung (${count}x)`,
    });

    setPullResult(results);
    setPulling(false);
  };

  const ownedIds = new Set(owned.map(o => o.character_id));
  const level = profile?.level || 1;

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[70vh]">
        <div className="w-8 h-8 border-2 border-violet-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <>
      <div className="max-w-lg mx-auto px-4 pt-5 pb-6 space-y-5">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs font-bold text-violet-400 uppercase tracking-widest">🐾 Sammlung</p>
            <h1 className="text-2xl font-black text-foreground mt-1">Charaktere</h1>
          </div>
          <div className="flex items-center gap-1.5 bg-amber-950/50 px-3 py-2 rounded-xl border border-amber-800/40">
            <Coins className="w-4 h-4 text-amber-400" />
            <span className="font-bold text-amber-300 tabular-nums">{(profile?.coin_balance || 0).toLocaleString()}</span>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex bg-card border border-white/10 rounded-2xl p-1 gap-1">
          {[{ key: "collection", label: `Sammlung (${owned.length})` }, { key: "pull", label: "✨ Ziehen" }].map(t => (
            <button key={t.key} onClick={() => setTab(t.key)}
              className={`flex-1 py-2.5 rounded-xl text-sm font-bold transition-all ${tab === t.key ? "bg-violet-600 text-white" : "text-muted-foreground hover:text-foreground"}`}>
              {t.label}
            </button>
          ))}
        </div>

        {/* ── PULL TAB ── */}
        {tab === "pull" && (
          <div className="space-y-4">
            {/* Wahrscheinlichkeiten */}
            <div className="bg-card border border-white/10 rounded-2xl p-4 space-y-3">
              <p className="text-xs font-bold text-muted-foreground uppercase tracking-widest">Wahrscheinlichkeiten</p>
              {Object.entries(RARITY).map(([key, r]) => (
                <div key={key} className="flex items-center justify-between">
                  <span className={`text-sm font-bold ${r.color}`}>{r.label}</span>
                  <span className="text-xs text-muted-foreground">{r.pullChance}%</span>
                </div>
              ))}
            </div>

            {/* Pull Buttons */}
            <div className="grid grid-cols-2 gap-3">
              <button onClick={() => handlePull(1)} disabled={pulling || (profile?.coin_balance || 0) < PULL_COSTS.single}
                className="bg-card border border-white/10 hover:border-violet-500/40 rounded-2xl p-4 text-center space-y-2 disabled:opacity-40 transition-all">
                <p className="text-2xl">🎲</p>
                <p className="text-sm font-black text-foreground">1 Ziehung</p>
                <div className="flex items-center justify-center gap-1">
                  <Coins className="w-3.5 h-3.5 text-amber-400" />
                  <span className="text-sm font-bold text-amber-300">{PULL_COSTS.single}</span>
                </div>
              </button>
              <button onClick={() => handlePull(10)} disabled={pulling || (profile?.coin_balance || 0) < PULL_COSTS.multi}
                className="bg-gradient-to-br from-violet-600/20 to-indigo-600/20 border border-violet-500/40 hover:border-violet-500/70 rounded-2xl p-4 text-center space-y-2 disabled:opacity-40 transition-all relative overflow-hidden">
                <div className="absolute top-2 right-2 bg-emerald-500 text-white text-[9px] font-black px-1.5 py-0.5 rounded-full">-10%</div>
                <p className="text-2xl">🎰</p>
                <p className="text-sm font-black text-foreground">10 Ziehungen</p>
                <div className="flex items-center justify-center gap-1">
                  <Coins className="w-3.5 h-3.5 text-amber-400" />
                  <span className="text-sm font-bold text-amber-300">{PULL_COSTS.multi}</span>
                </div>
              </button>
            </div>

            {/* Level-Belohnungen */}
            <div className="bg-card border border-white/10 rounded-2xl p-4 space-y-3">
              <p className="text-xs font-bold text-amber-400 uppercase tracking-widest">🏆 Level-Belohnungen</p>
              {CHARACTERS.filter(c => c.levelUnlock > 0).map(c => {
                const r = RARITY[c.rarity];
                const unlocked = level >= c.levelUnlock;
                const alreadyOwned = ownedIds.has(c.id);
                return (
                  <div key={c.id} className={`flex items-center gap-3 p-2 rounded-xl border ${r.border} ${r.bg} ${unlocked ? "" : "opacity-50"}`}>
                    {c.image ? <img src={c.image} alt={c.name} className="w-10 h-10 object-contain" /> : <span className="text-2xl">❓</span>}
                    <div className="flex-1 min-w-0">
                      <p className={`text-sm font-black ${r.color}`}>{c.name}</p>
                      <p className="text-[10px] text-muted-foreground">Ab Level {c.levelUnlock}</p>
                    </div>
                    {alreadyOwned ? (
                      <span className="text-[10px] text-emerald-400 font-bold">✓ Erhalten</span>
                    ) : unlocked ? (
                      <span className="text-[10px] text-violet-400 font-bold">Verfügbar!</span>
                    ) : (
                      <div className="flex items-center gap-1 text-[10px] text-muted-foreground">
                        <Lock className="w-3 h-3" /> Lv. {c.levelUnlock}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ── SAMMLUNG TAB ── */}
        {tab === "collection" && (
          <div className="space-y-4">
            {owned.length === 0 ? (
              <div className="text-center py-12 space-y-2">
                <p className="text-4xl">📦</p>
                <p className="text-sm font-bold text-foreground">Noch keine Charaktere</p>
                <p className="text-xs text-muted-foreground">Gehe zu "Ziehen" um deine ersten Charaktere zu erhalten!</p>
              </div>
            ) : (
              <div className="grid grid-cols-3 gap-3">
                {owned.map(oc => {
                  const char = CHARACTERS.find(c => c.id === oc.character_id);
                  if (!char) return null;
                  const r = RARITY[char.rarity];
                  return (
                    <motion.div key={oc.id}
                      initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }}
                      className={`${r.bg} border ${r.border} rounded-2xl p-3 text-center space-y-1.5 shadow-lg ${r.glow}`}>
                      {char.image ? <img src={char.image} alt={char.name} className="w-16 h-16 object-contain mx-auto" /> : <p className="text-3xl leading-none">❓</p>}
                      <p className="text-[11px] font-black text-foreground leading-tight">{char.name}</p>
                      <p className={`text-[9px] font-bold ${r.color}`}>{r.label}</p>
                      <div className="flex justify-center gap-0.5">
                        {Array.from({ length: char.stage }).map((_, i) => (
                          <Star key={i} className="w-2.5 h-2.5 text-amber-400 fill-amber-400" />
                        ))}
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            )}

            {/* Nicht-freigeschaltete Slots */}
            <div>
              <p className="text-xs font-bold text-muted-foreground uppercase tracking-widest mb-3">Noch nicht entdeckt</p>
              <div className="grid grid-cols-3 gap-3">
                {CHARACTERS.filter(c => !ownedIds.has(c.id) && c.levelUnlock === 0).slice(0, 6).map(char => {
                  const r = RARITY[char.rarity];
                  return (
                    <div key={char.id} className="bg-card border border-white/10 rounded-2xl p-3 text-center space-y-1.5 opacity-40">
                      <p className="text-3xl leading-none">❓</p>
                      <p className="text-[11px] font-black text-muted-foreground">???</p>
                      <p className={`text-[9px] font-bold ${r.color}`}>{r.label}</p>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Pull-Ergebnis Modal */}
      <AnimatePresence>
        {pullResult && (
          <div className="fixed inset-0 z-50 flex items-end justify-center">
            <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setPullResult(null)} />
            <motion.div
              initial={{ y: "100%" }} animate={{ y: 0 }} exit={{ y: "100%" }}
              transition={{ type: "spring", damping: 28, stiffness: 260 }}
              className="relative w-full max-w-lg bg-card border-t border-white/10 rounded-t-3xl p-6 space-y-5 z-10 max-h-[80vh] overflow-y-auto"
            >
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-black text-foreground">✨ Ziehungs-Ergebnis</h2>
                <button onClick={() => setPullResult(null)}>
                  <X className="w-5 h-5 text-muted-foreground" />
                </button>
              </div>
              <div className="grid grid-cols-3 gap-3">
                {pullResult.map((char, i) => {
                  const r = RARITY[char.rarity];
                  const isNew = !owned.find(o => o.character_id === char.id && o.id); // rough check
                  return (
                    <motion.div key={i}
                      initial={{ opacity: 0, scale: 0.5, rotate: -10 }}
                      animate={{ opacity: 1, scale: 1, rotate: 0 }}
                      transition={{ delay: i * 0.08, type: "spring", damping: 14 }}
                      className={`${r.bg} border ${r.border} rounded-2xl p-3 text-center space-y-1.5 shadow-xl ${r.glow} relative`}
                    >
                      {char.rarity === "legendary" && (
                        <div className="absolute -top-1 -right-1 bg-amber-400 text-black text-[8px] font-black px-1.5 py-0.5 rounded-full">LEGEND</div>
                      )}
                      {char.image ? <img src={char.image} alt={char.name} className="w-16 h-16 object-contain mx-auto" /> : <p className="text-3xl leading-none">❓</p>}
                      <p className="text-[11px] font-black text-foreground">{char.name}</p>
                      <p className={`text-[9px] font-bold ${r.color}`}>{r.label}</p>
                    </motion.div>
                  );
                })}
              </div>
              <button onClick={() => setPullResult(null)}
                className="w-full py-3 rounded-2xl bg-violet-600 text-white font-bold text-sm">
                Super! 🎉
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}