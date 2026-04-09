/**
 * QUEST GENERATOR – Thin Wrapper für Backward-Kompatibilität
 * ═══════════════════════════════════════════════════════════════════════
 * Delegiert alle Aufrufe an services/questGenerator.js.
 * Die Quests-Page und andere Komponenten importieren von hier.
 *
 * MIGRATION: Nur services/questGenerator.js austauschen.
 * ═══════════════════════════════════════════════════════════════════════
 */

export {
  generateDailyQuestSet,
  rerollAdaptiveQuest,
} from "@/services/questGenerator";

import { internalToVisibleDifficulty } from "@/services/templateSelector";

// ── Difficulty-Konstanten (weiterhin kompatibel mit Quests-Page) ────────

export const DIFFICULTY_TIERS = [
  {
    key: "effortless",
    label: "Effortless",
    emoji: "🌱",
    color: "emerald",
    description: "Kurz & leicht – für den Start",
    xpThreshold: 0,
  },
  {
    key: "everyday",
    label: "Everyday",
    emoji: "⚡",
    color: "sky",
    description: "Normales Niveau, 5–25 Min",
    xpThreshold: 200,
  },
  {
    key: "hard",
    label: "Hard",
    emoji: "🔥",
    color: "orange",
    description: "Anspruchsvoll, 25–50 Min",
    xpThreshold: 700,
  },
  {
    key: "unbreakable",
    label: "Unbreakable",
    emoji: "💀",
    color: "red",
    description: "Extreme Disziplin, 50–90 Min",
    xpThreshold: 2000,
  },
];

export const DIFFICULTY_DURATIONS = {
  effortless:  { min: 2,  max: 10, coins: [200,  500],  xp: [10, 25] },
  everyday:    { min: 5,  max: 25, coins: [350,  750],  xp: [20, 50] },
  hard:        { min: 20, max: 50, coins: [700, 1100],  xp: [45, 80] },
  unbreakable: { min: 45, max: 90, coins: [900, 1500],  xp: [70, 120] },
};

/**
 * Gibt den sichtbaren Difficulty-Key aus XP zurück (für Anzeige).
 * @param {number} totalXp
 * @returns {"effortless"|"everyday"|"hard"|"unbreakable"}
 */
export function getDifficultyForXp(totalXp = 0) {
  if (totalXp < 200)  return "effortless";
  if (totalXp < 700)  return "everyday";
  if (totalXp < 2000) return "hard";
  return "unbreakable";
}

/**
 * Alias: einzelne adaptive Quest generieren (Reroll-Wrapper mit alter Signatur).
 * Für Teile der App die noch die alte Signatur verwenden.
 */
export async function generateAdaptiveQuest({ user, profile, category, difficulty, dur, tier, userName, today, templates }) {
  const { rerollAdaptiveQuest } = await import("@/services/questGenerator");
  return rerollAdaptiveQuest({
    user,
    profile,
    category,
    currentTemplateId: null,
    recentQuests: [],
    rerollCount: 0,
  });
}