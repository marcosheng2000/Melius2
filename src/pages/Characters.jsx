import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useTabState } from "@/lib/TabStateContext";
import { motion, AnimatePresence } from "framer-motion";
import { Coins, Star, X, Lock, Heart, Swords, Zap, ArrowUp } from "lucide-react";
import { base44 } from "@/api/base44Client";
import auth from "@/services/auth";
import { UserProfileRepo } from "@/services/db";
import PullToRefresh from "@/components/ui/PullToRefresh";
import { CHARACTERS, RARITY, PULL_COSTS, DUPLICATE_REFUND, BOND_XP_TO_EVOLVE, pullCharacters } from "@/lib/characters";
import { toast } from "sonner";

const BOND_XP_PER_QUEST = 1;

function CompanionCard({ uc, charDef, isActive, onSelect }) {
  const r = RARITY[charDef.rarity];
  const bondXp = uc.bond_xp || 0;
  const stage = charDef.stage;
  const xpNeeded = BOND_XP_TO_EVOLVE[stage];
  const canEvolve = xpNeeded && bondXp >= xpNeeded && charDef.evolvesTo;
  const progressPct = xpNeeded ? Math.min((bondXp / xpNeeded) * 100, 100) : 100;

  return (
    <motion.div
      layout
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      className={`relative rounded-2xl p-4 border transition-all cursor-pointer ${
        isActive
          ? "border-violet-500 bg-violet-950/60 shadow-lg shadow-violet-800/40"
          : `${r.border} ${r.bg} hover:border-violet-500/40`
      }`}
      onClick={() => onSelect(uc)}
    >
      {isActive && (
        <div className="absolute top-2 right-2 bg-violet-500 text-white text-[9px] font-black px-2 py-0.5 rounded-full flex items-center gap-1">
          <Heart className="w-2.5 h-2.5" /> Aktiv
        </div>
      )}
      {canEvolve && (
        <div className="absolute top-2 left-2 bg-amber-400 text-black text-[9px] font-black px-2 py-0.5 rounded-full flex items-center gap-1 animate-pulse">
          <ArrowUp className="w-2.5 h-2.5" /> Bereit!
        </div>
      )}

      <img src={charDef.image} alt={charDef.name} className="w-20 h-20 object-contain mx-auto" />
      <p className="text-center text-sm font-black text-foreground mt-1">{charDef.name}</p>
      <p className={`text-center text-[10px] font-bold ${r.color}`}>{r.label}</p>

      <div className="flex justify-center gap-0.5 mt-1">
        {Array.from({ length: charDef.stage }).map((_, i) => (
          <Star key={i} className="w-2.5 h-2.5 text-amber-400 fill-amber-400" />
        ))}
      </div>

      {xpNeeded && (
        <div className="mt-2">
          <div className="flex justify-between text-[9px] text-muted-foreground mb-0.5">
            <span>Bond</span>
            <span>{bondXp}/{xpNeeded} Quests</span>
          </div>
          <div className="h-1.5 bg-white/10 rounded-full overflow-hidden">
            <motion.div
              className={`h-full rounded-full ${canEvolve ? "bg-amber-400" : "bg-violet-500"}`}
              initial={{ width: 0 }}
              animate={{ width: `${progressPct}%` }}
              transition={{ duration: 0.5 }}
            />
          </div>
        </div>
      )}

      <div className="flex items-center justify-center gap-1 mt-2 text-[10px] text-muted-foreground">
        <Swords className="w-3 h-3" />
        <span>{uc.quests_together || 0} Quests</span>
      </div>
    </motion.div>
  );
}

export default function Characters() {
  const queryClient = useQueryClient();
  const { getTab, setTab: saveTab } = useTabState();
  const [tab, setTab] = useState(() => getTab("Characters") ?? "collection");
  const [pullResult, setPullResult] = useState(null);
  const [selectedChar, setSelectedChar] = useState(null);

  // Fetch user once
  const { data: user } = useQuery({
    queryKey: ["auth-user"],
    queryFn: () => auth.me(),
    staleTime: Infinity,
  });

  // Fetch profile
  const { data: profile } = useQuery({
    queryKey: ["profile", user?.email],
    queryFn: () => UserProfileRepo.filter({ created_by: user.email }).then(r => r[0] ?? null),
    enabled: !!user,
  });

  // Fetch owned characters
  const { data: owned = [], isLoading } = useQuery({
    queryKey: ["characters", user?.email],
    queryFn: () => base44.entities.UserCharacter.filter({ user_email: user.email }),
    enabled: !!user,
  });

  // Pull mutation with optimistic updates
  const pullMutation = useMutation({
    mutationFn: async ({ count, cost }) => {
      const results = pullCharacters(count);
      let refundTotal = 0;
      const newOwned = [];
      const resultWithStatus = [];
      const sessionOwnedIds = new Set(owned.map(o => o.character_id));

      const isCharOrEvolutionOwned = (charId) => {
        let c = CHARACTERS.find(x => x.id === charId);
        while (c) {
          if (sessionOwnedIds.has(c.id)) return true;
          c = c.evolvesTo ? CHARACTERS.find(x => x.id === c.evolvesTo) : null;
        }
        return false;
      };

      for (const char of results) {
        const isDuplicate = isCharOrEvolutionOwned(char.id);
        if (isDuplicate) {
          const refund = DUPLICATE_REFUND[char.rarity] || 20;
          refundTotal += refund;
          resultWithStatus.push({ ...char, isDuplicate: true, refund });
        } else {
          const record = await base44.entities.UserCharacter.create({
            user_email: user.email,
            character_id: char.id,
            character_name: char.name,
            rarity: char.rarity,
            evolution_stage: char.stage,
            obtained_via: "pull",
            bond_xp: 0,
            quests_together: 0,
            minutes_together: 0,
          });
          newOwned.push(record);
          sessionOwnedIds.add(char.id);
          resultWithStatus.push({ ...char, isDuplicate: false, refund: 0 });
        }
      }

      const newBalance = (profile.coin_balance || 0) - cost + refundTotal;
      await UserProfileRepo.update(profile.id, { coin_balance: newBalance });
      await base44.entities.Transaction.create({
        user_email: user.email, type: "spend", amount: -(cost - refundTotal),
        reason: `Charakter-Ziehung (${count}x)${refundTotal > 0 ? `, +${refundTotal} Duplikat-Erstattung` : ""}`,
      });

      return { newOwned, newBalance, resultWithStatus };
    },
    onMutate: async ({ cost }) => {
      await queryClient.cancelQueries({ queryKey: ["profile", user?.email] });
      const prevProfile = queryClient.getQueryData(["profile", user?.email]);
      queryClient.setQueryData(["profile", user?.email], p => p ? { ...p, coin_balance: (p.coin_balance || 0) - cost } : p);
      return { prevProfile };
    },
    onSuccess: ({ newOwned, newBalance, resultWithStatus }) => {
      queryClient.setQueryData(["profile", user?.email], p => p ? { ...p, coin_balance: newBalance } : p);
      if (newOwned.length > 0) {
        queryClient.setQueryData(["characters", user?.email], old => [...(old || []), ...newOwned]);
      }
      setPullResult(resultWithStatus);
    },
    onError: (_err, _vars, ctx) => {
      queryClient.setQueryData(["profile", user?.email], ctx.prevProfile);
      toast.error("Ziehung fehlgeschlagen");
    },
  });

  // Activate companion mutation
  const activateMutation = useMutation({
    mutationFn: ({ ucId }) => UserProfileRepo.update(profile.id, { active_companion_id: ucId }),
    onMutate: async ({ ucId, name }) => {
      await queryClient.cancelQueries({ queryKey: ["profile", user?.email] });
      const prev = queryClient.getQueryData(["profile", user?.email]);
      queryClient.setQueryData(["profile", user?.email], p => p ? { ...p, active_companion_id: ucId } : p);
      return { prev };
    },
    onSuccess: (_, { name }) => {
      toast.success(`${name} ist jetzt dein Begleiter! 🎉`);
      setSelectedChar(null);
    },
    onError: (_err, _vars, ctx) => {
      queryClient.setQueryData(["profile", user?.email], ctx.prev);
    },
  });

  // Evolve mutation
  const evolveMutation = useMutation({
    mutationFn: async ({ ucId, nextCharDef }) => {
      return base44.entities.UserCharacter.update(ucId, {
        character_id: nextCharDef.id,
        character_name: nextCharDef.name,
        rarity: nextCharDef.rarity,
        evolution_stage: nextCharDef.stage,
        bond_xp: 0,
      });
    },
    onMutate: async ({ ucId, nextCharDef, charName, nextName }) => {
      await queryClient.cancelQueries({ queryKey: ["characters", user?.email] });
      const prev = queryClient.getQueryData(["characters", user?.email]);
      queryClient.setQueryData(["characters", user?.email], old =>
        (old || []).map(o => o.id === ucId
          ? { ...o, character_id: nextCharDef.id, character_name: nextCharDef.name, rarity: nextCharDef.rarity, evolution_stage: nextCharDef.stage, bond_xp: 0 }
          : o
        )
      );
      return { prev };
    },
    onSuccess: (_, { charName, nextName }) => {
      toast.success(`✨ ${charName} hat sich zu ${nextName} entwickelt!`);
      setSelectedChar(null);
    },
    onError: (_err, _vars, ctx) => {
      queryClient.setQueryData(["characters", user?.email], ctx.prev);
    },
  });

  const handlePull = (count) => {
    if (!profile || !user) return;
    const cost = count === 1 ? PULL_COSTS.single : PULL_COSTS.multi;
    if ((profile.coin_balance || 0) < cost) { toast.error("Nicht genug Coins!"); return; }
    pullMutation.mutate({ count, cost });
  };

  const handleSelectCompanion = (uc) => {
    const charDef = CHARACTERS.find(c => c.id === uc.character_id);
    if (!charDef) return;
    setSelectedChar({ uc, charDef });
  };

  const handleActivateCompanion = () => {
    if (!selectedChar || !profile) return;
    activateMutation.mutate({ ucId: selectedChar.uc.id, name: selectedChar.charDef.name });
  };

  const handleEvolve = (uc, charDef) => {
    const nextCharDef = CHARACTERS.find(c => c.id === charDef.evolvesTo);
    if (!nextCharDef) return;
    evolveMutation.mutate({ ucId: uc.id, nextCharDef, charName: charDef.name, nextName: nextCharDef.name });
  };

  const handleRefresh = async () => {
    await queryClient.invalidateQueries({ queryKey: ["characters", user?.email] });
    await queryClient.invalidateQueries({ queryKey: ["profile", user?.email] });
  };

  const ownedIds = new Set(owned.map(o => o.character_id));
  const level = profile?.level || 1;
  const activeCompanionRecord = owned.find(o => o.id === profile?.active_companion_id);
  const activeCompanionDef = activeCompanionRecord ? CHARACTERS.find(c => c.id === activeCompanionRecord.character_id) : null;

  if (isLoading || !user) {
    return (
      <div className="flex items-center justify-center min-h-[70vh]">
        <div className="w-8 h-8 border-2 border-violet-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <>
      <PullToRefresh onRefresh={handleRefresh}>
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

        {/* Aktiver Begleiter Banner */}
        {activeCompanionDef && activeCompanionRecord && (
          <div className="bg-violet-950/60 border border-violet-500/40 rounded-2xl p-4 flex items-center gap-4">
            <img src={activeCompanionDef.image} alt={activeCompanionDef.name} className="w-14 h-14 object-contain" />
            <div className="flex-1 min-w-0">
              <p className="text-[10px] font-bold text-violet-400 uppercase tracking-widest">Aktiver Begleiter</p>
              <p className="text-sm font-black text-foreground">{activeCompanionDef.name}</p>
              <div className="flex items-center gap-2 mt-1 text-[11px] text-muted-foreground">
                <Swords className="w-3 h-3" /> {activeCompanionRecord.quests_together || 0} Quests
                <Heart className="w-3 h-3 ml-1" /> {activeCompanionRecord.bond_xp || 0} Bond XP
              </div>
            </div>
            <Zap className="w-5 h-5 text-violet-400" />
          </div>
        )}

        {/* Tabs */}
        <div className="flex bg-card border border-white/10 rounded-2xl p-1 gap-1">
          {[
            { key: "collection", label: `Sammlung (${owned.length})` },
            { key: "pull", label: "✨ Ziehen" }
          ].map(t => (
            <button key={t.key} onClick={() => { setTab(t.key); saveTab("Characters", t.key); }}
              className={`flex-1 py-2.5 rounded-xl text-sm font-bold transition-all ${tab === t.key ? "bg-violet-600 text-white" : "text-muted-foreground hover:text-foreground"}`}>
              {t.label}
            </button>
          ))}
        </div>

        {/* ── PULL TAB ── */}
        {tab === "pull" && (
          <div className="space-y-4">
            <div className="bg-card border border-white/10 rounded-2xl p-4 space-y-3">
              <p className="text-xs font-bold text-muted-foreground uppercase tracking-widest">Wahrscheinlichkeiten</p>
              {Object.entries(RARITY).map(([key, r]) => (
                <div key={key} className="flex items-center justify-between">
                  <span className={`text-sm font-bold ${r.color}`}>{r.label}</span>
                  <span className="text-xs text-muted-foreground">{r.pullChance}%</span>
                </div>
              ))}
            </div>

            <div className="bg-card border border-white/10 rounded-2xl p-4 space-y-2">
              <p className="text-xs font-bold text-muted-foreground uppercase tracking-widest">Duplikat-Erstattung</p>
              {Object.entries(DUPLICATE_REFUND).map(([key, coins]) => (
                <div key={key} className="flex items-center justify-between">
                  <span className={`text-sm font-bold ${RARITY[key]?.color}`}>{RARITY[key]?.label}</span>
                  <div className="flex items-center gap-1">
                    <Coins className="w-3 h-3 text-amber-400" />
                    <span className="text-xs text-amber-300 font-bold">+{coins}</span>
                  </div>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <button onClick={() => handlePull(1)} disabled={pullMutation.isPending || (profile?.coin_balance || 0) < PULL_COSTS.single}
                aria-label={`1 Charakter ziehen für ${PULL_COSTS.single} Coins`}
                className="bg-card border border-white/10 hover:border-violet-500/40 rounded-2xl p-4 text-center space-y-2 disabled:opacity-40 transition-all min-h-[100px]">
                <p className="text-2xl">🎲</p>
                <p className="text-sm font-black text-foreground">1 Ziehung</p>
                <div className="flex items-center justify-center gap-1">
                  <Coins className="w-3.5 h-3.5 text-amber-400" />
                  <span className="text-sm font-bold text-amber-300">{PULL_COSTS.single}</span>
                </div>
              </button>
              <button onClick={() => handlePull(10)} disabled={pullMutation.isPending || (profile?.coin_balance || 0) < PULL_COSTS.multi}
                aria-label={`10 Charaktere ziehen für ${PULL_COSTS.multi} Coins`}
                className="bg-gradient-to-br from-violet-600/20 to-indigo-600/20 border border-violet-500/40 hover:border-violet-500/70 rounded-2xl p-4 text-center space-y-2 disabled:opacity-40 transition-all relative overflow-hidden min-h-[100px]">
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
              <>
                <p className="text-xs text-muted-foreground">Tippe auf einen Charakter um ihn als Begleiter zu wählen oder zu entwickeln.</p>
                <div className="grid grid-cols-2 gap-3">
                  {owned.map(oc => {
                    const char = CHARACTERS.find(c => c.id === oc.character_id);
                    if (!char) return null;
                    return (
                      <CompanionCard
                        key={oc.id}
                        uc={oc}
                        charDef={char}
                        isActive={profile?.active_companion_id === oc.id}
                        onSelect={handleSelectCompanion}
                      />
                    );
                  })}
                </div>
              </>
            )}

            {/* Nicht-entdeckte Charaktere als Silhouetten */}
            {(() => {
              const unownedChars = CHARACTERS.filter(c => !ownedIds.has(c.id) && !c.levelUnlock);
              if (unownedChars.length === 0) return null;
              return (
                <div>
                  <div className="flex items-center gap-2 mb-3">
                    <div className="h-px flex-1 bg-white/10" />
                    <p className="text-xs font-bold text-muted-foreground uppercase tracking-widest px-2">Noch nicht entdeckt ({unownedChars.length})</p>
                    <div className="h-px flex-1 bg-white/10" />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    {unownedChars.map(char => {
                      const r = RARITY[char.rarity];
                      return (
                        <div key={char.id} className={`relative rounded-2xl p-4 border ${r.border} bg-slate-800/40`}>
                          <div className="relative w-20 h-20 mx-auto mb-1">
                            <img
                              src={char.image}
                              alt="???"
                              className="w-20 h-20 object-contain"
                              style={{ filter: "brightness(0) saturate(100%)", opacity: 0.35 }}
                            />
                          </div>
                          <p className="text-center text-sm font-black text-muted-foreground mt-1">???</p>
                          <p className={`text-center text-[10px] font-bold ${r.color}`}>{r.label}</p>
                          <div className="flex justify-center gap-0.5 mt-1">
                            {Array.from({ length: char.stage }).map((_, i) => (
                              <Star key={i} className="w-2.5 h-2.5 text-slate-600 fill-slate-600" />
                            ))}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })()}
          </div>
        )}
      </div>
      </PullToRefresh>

      {/* Charakter-Detail Modal */}
      <AnimatePresence>
        {selectedChar && (
          <div className="fixed inset-0 z-50 flex items-end justify-center">
            <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setSelectedChar(null)} />
            <motion.div
              initial={{ y: "100%" }} animate={{ y: 0 }} exit={{ y: "100%" }}
              transition={{ type: "spring", damping: 28, stiffness: 260 }}
              className="relative w-full max-w-lg bg-card border-t border-white/10 rounded-t-3xl p-6 pb-28 space-y-4 z-10"
            >
              <button
                className="absolute top-2 right-2 w-11 h-11 flex items-center justify-center rounded-xl hover:bg-white/5 transition-colors"
                onClick={() => setSelectedChar(null)}
                aria-label="Schließen"
              >
                <X className="w-5 h-5 text-muted-foreground" />
              </button>

              {(() => {
                const { uc, charDef } = selectedChar;
                const r = RARITY[charDef.rarity];
                const bondXp = uc.bond_xp || 0;
                const xpNeeded = BOND_XP_TO_EVOLVE[charDef.stage];
                const canEvolve = xpNeeded && bondXp >= xpNeeded && charDef.evolvesTo;
                const isActive = profile?.active_companion_id === uc.id;
                const nextChar = charDef.evolvesTo ? CHARACTERS.find(c => c.id === charDef.evolvesTo) : null;

                return (
                  <>
                    <div className="text-center">
                      <img src={charDef.image} alt={charDef.name} className="w-28 h-28 object-contain mx-auto" />
                      <h2 className={`text-xl font-black mt-2 ${r.color}`}>{charDef.name}</h2>
                      <p className="text-xs text-muted-foreground mt-1">{charDef.desc}</p>
                      <div className="flex justify-center gap-1 mt-2">
                        {Array.from({ length: charDef.stage }).map((_, i) => (
                          <Star key={i} className="w-4 h-4 text-amber-400 fill-amber-400" />
                        ))}
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-3 text-center">
                      <div className="bg-white/5 rounded-xl p-3">
                        <p className="text-lg font-black text-foreground">{uc.quests_together || 0}</p>
                        <p className="text-[10px] text-muted-foreground">Quests</p>
                      </div>
                      <div className="bg-white/5 rounded-xl p-3">
                        <p className="text-lg font-black text-foreground">{uc.minutes_together || 0}</p>
                        <p className="text-[10px] text-muted-foreground">Minuten</p>
                      </div>
                      <div className="bg-white/5 rounded-xl p-3">
                        <p className={`text-lg font-black ${r.color}`}>{charDef.stage}</p>
                        <p className="text-[10px] text-muted-foreground">Stufe</p>
                      </div>
                    </div>

                    {xpNeeded && (
                      <div className="space-y-1">
                        <div className="flex justify-between text-xs">
                          <span className="text-muted-foreground font-bold">Bond-Fortschritt → {nextChar?.name}</span>
                          <span className={canEvolve ? "text-amber-400 font-black" : "text-muted-foreground"}>{bondXp}/{xpNeeded}</span>
                        </div>
                        <div className="h-2 bg-white/10 rounded-full overflow-hidden">
                          <motion.div
                            className={`h-full rounded-full ${canEvolve ? "bg-amber-400" : "bg-violet-500"}`}
                            animate={{ width: `${Math.min((bondXp / xpNeeded) * 100, 100)}%` }}
                          />
                        </div>
                        {!canEvolve && (
                          <p className="text-[10px] text-muted-foreground text-center">
                            Noch {xpNeeded - bondXp} Quests bis zur Entwicklung
                          </p>
                        )}
                      </div>
                    )}

                    <div className="space-y-2">
                      {canEvolve && (
                        <button
                          onClick={() => handleEvolve(uc, charDef)}
                          disabled={evolveMutation.isPending}
                          className="w-full py-3 rounded-2xl bg-gradient-to-r from-amber-500 to-orange-500 text-white font-black text-sm flex items-center justify-center gap-2 min-h-[48px] disabled:opacity-60"
                        >
                          <ArrowUp className="w-4 h-4" /> Jetzt entwickeln zu {nextChar?.name}!
                        </button>
                      )}
                      {!isActive ? (
                        <button
                          onClick={handleActivateCompanion}
                          disabled={activateMutation.isPending}
                          className="w-full py-3 rounded-2xl bg-violet-600 text-white font-bold text-sm flex items-center justify-center gap-2 min-h-[48px] disabled:opacity-60"
                        >
                          <Heart className="w-4 h-4" /> Als Begleiter wählen
                        </button>
                      ) : (
                        <div className="w-full py-3 rounded-2xl bg-violet-600/20 border border-violet-500/40 text-violet-400 font-bold text-sm text-center">
                          ✓ Aktiver Begleiter
                        </div>
                      )}
                    </div>
                  </>
                );
              })()}
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Pull-Ergebnis Modal */}
      <AnimatePresence>
        {pullResult && (
          <div className="fixed inset-0 z-50 flex items-end justify-center">
            <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setPullResult(null)} />
            <motion.div
              initial={{ y: "100%" }} animate={{ y: 0 }} exit={{ y: "100%" }}
              transition={{ type: "spring", damping: 28, stiffness: 260 }}
              className="relative w-full max-w-lg bg-card border-t border-white/10 rounded-t-3xl p-6 pb-28 space-y-4 z-10 max-h-[80vh] overflow-y-auto"
            >
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-black text-foreground">✨ Ziehungs-Ergebnis</h2>
                <button
                  onClick={() => setPullResult(null)}
                  aria-label="Ergebnis schließen"
                  className="w-11 h-11 flex items-center justify-center rounded-xl hover:bg-white/5 transition-colors -mr-2"
                >
                  <X className="w-5 h-5 text-muted-foreground" />
                </button>
              </div>

              {pullResult.some(c => c.isDuplicate) && (
                <div className="bg-amber-950/50 border border-amber-700/40 rounded-xl p-3 text-center">
                  <p className="text-xs text-amber-300 font-bold">
                    💰 Duplikat-Erstattung: +{pullResult.reduce((s, c) => s + (c.refund || 0), 0)} Coins zurück!
                  </p>
                </div>
              )}

              <div className="grid grid-cols-3 gap-3">
                {pullResult.map((char, i) => {
                  const r = RARITY[char.rarity];
                  return (
                    <motion.div key={i}
                      initial={{ opacity: 0, scale: 0.5, rotate: -10 }}
                      animate={{ opacity: 1, scale: 1, rotate: 0 }}
                      transition={{ delay: i * 0.08, type: "spring", damping: 14 }}
                      className={`${r.bg} border ${r.border} rounded-2xl p-3 text-center space-y-1.5 shadow-xl ${r.glow} relative`}
                    >
                      {char.isDuplicate && (
                        <div className="absolute -top-1 -right-1 bg-amber-400 text-black text-[8px] font-black px-1.5 py-0.5 rounded-full">
                          +{char.refund}
                        </div>
                      )}
                      {char.rarity === "legendary" && !char.isDuplicate && (
                        <div className="absolute -top-1 -right-1 bg-amber-400 text-black text-[8px] font-black px-1.5 py-0.5 rounded-full">LEGEND</div>
                      )}
                      <img src={char.image} alt={char.name} className="w-14 h-14 object-contain mx-auto" />
                      <p className="text-[11px] font-black text-foreground">{char.name}</p>
                      <p className={`text-[9px] font-bold ${r.color}`}>{char.isDuplicate ? "Duplikat" : r.label}</p>
                    </motion.div>
                  );
                })}
              </div>

              <button onClick={() => setPullResult(null)}
                className="w-full py-3 rounded-2xl bg-violet-600 text-white font-bold text-sm min-h-[48px]">
                Super! 🎉
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}