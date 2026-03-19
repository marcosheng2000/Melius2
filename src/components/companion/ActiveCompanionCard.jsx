import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { base44 } from "@/api/base44Client";
import { CHARACTERS, BOND_XP_TO_EVOLVE, RARITY } from "@/lib/characters";
import { Sparkles, ChevronRight } from "lucide-react";

export default function ActiveCompanionCard({ profile }) {
  const [companion, setCompanion] = useState(null);

  useEffect(() => {
    if (profile?.active_companion_id) loadCompanion();
  }, [profile?.active_companion_id]);

  const loadCompanion = async () => {
    const records = await base44.entities.UserCharacter.filter({ created_by: profile.created_by });
    const found = records.find(r => r.id === profile.active_companion_id);
    if (found) setCompanion(found);
  };

  if (!profile?.active_companion_id || !companion) {
    return (
      <Link to={createPageUrl("Characters")}
        className="flex items-center gap-3 bg-card border border-dashed border-white/15 rounded-2xl p-4 hover:border-violet-500/40 transition-all group">
        <div className="w-12 h-12 rounded-xl bg-violet-950/50 border border-violet-700/30 flex items-center justify-center text-2xl">
          🐣
        </div>
        <div className="flex-1">
          <p className="text-xs font-bold text-muted-foreground uppercase tracking-widest">Begleiter</p>
          <p className="text-sm font-semibold text-muted-foreground">Noch kein Begleiter gewählt</p>
        </div>
        <ChevronRight className="w-4 h-4 text-muted-foreground group-hover:text-violet-400 transition-colors" />
      </Link>
    );
  }

  const charDef = CHARACTERS.find(c => c.id === companion.character_id);
  const rarity = RARITY[companion.rarity] || RARITY.common;
  const stage = companion.evolution_stage || 1;
  const bondXp = companion.bond_xp || 0;
  const xpNeeded = BOND_XP_TO_EVOLVE[stage] || 99;
  const bondPct = stage >= 3 ? 100 : Math.min(100, Math.round((bondXp / xpNeeded) * 100));

  return (
    <Link to={createPageUrl("Characters")}
      className="flex items-center gap-4 bg-card border border-white/10 rounded-2xl p-4 hover:border-violet-500/40 transition-all group">
      {charDef?.image ? (
        <img src={charDef.image} alt={companion.character_name} className="w-14 h-14 rounded-xl object-cover shrink-0" />
      ) : (
        <div className="w-14 h-14 rounded-xl bg-violet-950/50 flex items-center justify-center text-3xl shrink-0">🐾</div>
      )}
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 mb-0.5">
          <p className="text-sm font-black text-foreground truncate">{companion.character_name}</p>
          <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded-full ${rarity.bg} ${rarity.color} border ${rarity.border}`}>
            Stufe {stage}
          </span>
        </div>
        <p className={`text-[10px] font-semibold ${rarity.color} mb-1.5`}>{rarity.label}</p>
        {/* Bond-Leiste */}
        <div className="space-y-1">
          <div className="flex justify-between items-center">
            <span className="text-[10px] text-muted-foreground flex items-center gap-1">
              <Sparkles className="w-2.5 h-2.5" /> Bond
            </span>
            <span className="text-[10px] text-muted-foreground tabular-nums">
              {stage >= 3 ? "MAX" : `${bondXp}/${xpNeeded}`}
            </span>
          </div>
          <div className="h-1.5 bg-white/10 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-violet-500 to-pink-400 rounded-full transition-all duration-500"
              style={{ width: `${bondPct}%` }}
            />
          </div>
        </div>
      </div>
      <ChevronRight className="w-4 h-4 text-muted-foreground group-hover:text-violet-400 transition-colors shrink-0" />
    </Link>
  );
}