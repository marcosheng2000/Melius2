/**
 * ACHIEVEMENT SYSTEM
 * Definitionen aller Achievements + Check-Logik.
 * Wird nach jeder Quest-Completion aufgerufen.
 */

export const ACHIEVEMENT_DEFINITIONS = [
  // ── Erste Schritte ──────────────────────────────────────────────────
  { key: "first_quest",      emoji: "🎯", title: "Erste Quest",         description: "Schließe deine allererste Quest ab.",         rarity: "common",    coins: 20,  xp: 10,  check: (stats) => stats.totalCompleted >= 1 },
  { key: "quests_5",         emoji: "⚡", title: "Auf Kurs",            description: "5 Quests abgeschlossen.",                      rarity: "common",    coins: 30,  xp: 20,  check: (stats) => stats.totalCompleted >= 5 },
  { key: "quests_10",        emoji: "🔥", title: "Im Rhythmus",         description: "10 Quests abgeschlossen.",                     rarity: "common",    coins: 50,  xp: 30,  check: (stats) => stats.totalCompleted >= 10 },
  { key: "quests_25",        emoji: "🏆", title: "Echter Kämpfer",      description: "25 Quests abgeschlossen.",                     rarity: "rare",      coins: 100, xp: 60,  check: (stats) => stats.totalCompleted >= 25 },
  { key: "quests_50",        emoji: "💎", title: "Diszipliniert",       description: "50 Quests abgeschlossen.",                     rarity: "rare",      coins: 200, xp: 100, check: (stats) => stats.totalCompleted >= 50 },
  { key: "quests_100",       emoji: "👑", title: "Legende",             description: "100 Quests abgeschlossen. Außergewöhnlich.",    rarity: "epic",      coins: 500, xp: 250, check: (stats) => stats.totalCompleted >= 100 },

  // ── Streak ──────────────────────────────────────────────────────────
  { key: "streak_3",         emoji: "🌱", title: "3-Tage-Streak",       description: "3 Tage in Folge aktiv.",                       rarity: "common",    coins: 25,  xp: 15,  check: (stats) => stats.currentStreak >= 3 },
  { key: "streak_7",         emoji: "🚀", title: "Eine Woche",          description: "7 Tage Streak – beeindruckend.",               rarity: "rare",      coins: 75,  xp: 50,  check: (stats) => stats.currentStreak >= 7 },
  { key: "streak_14",        emoji: "⚡", title: "Zwei Wochen",         description: "14 Tage am Stück. Das ist Gewohnheit.",        rarity: "rare",      coins: 150, xp: 80,  check: (stats) => stats.currentStreak >= 14 },
  { key: "streak_30",        emoji: "🔥", title: "Unaufhaltbar",        description: "30 Tage Streak. Du bist unaufhaltbar.",        rarity: "epic",      coins: 300, xp: 150, check: (stats) => stats.currentStreak >= 30 },
  { key: "streak_100",       emoji: "👑", title: "Ehrenwächter",        description: "100 Tage Streak. Wahrhaft legendary.",         rarity: "legendary", coins: 1000, xp: 500, check: (stats) => stats.currentStreak >= 100 },

  // ── Level-Ups ───────────────────────────────────────────────────────
  { key: "level_5",          emoji: "⭐", title: "Level 5",             description: "Level 5 erreicht.",                            rarity: "common",    coins: 50,  xp: 0,   check: (stats) => stats.level >= 5 },
  { key: "level_10",         emoji: "🌟", title: "Level 10",            description: "Level 10 erreicht. Guter Fortschritt!",        rarity: "rare",      coins: 150, xp: 0,   check: (stats) => stats.level >= 10 },
  { key: "level_25",         emoji: "💫", title: "Level 25",            description: "Level 25 – du wächst konstant.",               rarity: "epic",      coins: 500, xp: 0,   check: (stats) => stats.level >= 25 },

  // ── Schwierigkeit ────────────────────────────────────────────────────
  { key: "first_hard",       emoji: "🏋️", title: "Harte Aufgabe",       description: "Erste Hard-Quest abgeschlossen.",              rarity: "rare",      coins: 75,  xp: 40,  check: (stats) => stats.hardCompleted >= 1 },
  { key: "first_unbreakable",emoji: "💀", title: "Unbreakable",         description: "Eine Unbreakable-Quest bestanden.",            rarity: "epic",      coins: 200, xp: 100, check: (stats) => stats.unbreakableCompleted >= 1 },
  { key: "unbreakable_5",    emoji: "🔱", title: "Eisengeist",          description: "5 Unbreakable-Quests abgeschlossen.",          rarity: "legendary", coins: 500, xp: 300, check: (stats) => stats.unbreakableCompleted >= 5 },

  // ── Kategorien ────────────────────────────────────────────────────────
  { key: "fitness_10",       emoji: "💪", title: "Fitness-Fan",         description: "10 Fitness-Quests abgeschlossen.",             rarity: "common",    coins: 50,  xp: 30,  check: (stats) => (stats.byCategory?.fitness || 0) >= 10 },
  { key: "lernen_10",        emoji: "📚", title: "Wissensdurst",        description: "10 Lern-Quests abgeschlossen.",                rarity: "common",    coins: 50,  xp: 30,  check: (stats) => (stats.byCategory?.lernen || 0) >= 10 },
  { key: "achtsamkeit_10",   emoji: "🧘", title: "Innere Ruhe",         description: "10 Achtsamkeits-Quests abgeschlossen.",        rarity: "common",    coins: 50,  xp: 30,  check: (stats) => (stats.byCategory?.achtsamkeit || 0) >= 10 },

  // ── Seltene Überraschungen ─────────────────────────────────────────────
  { key: "lucky_star",       emoji: "🌠", title: "Glücksstern",         description: "Du hattest einen besonders guten Tag.",        rarity: "rare",      coins: 50,  xp: 25,  check: (stats) => stats.luckyTrigger === true },
  { key: "comeback",         emoji: "🦅", title: "Comeback-King",       description: "Nach einer Pause zurückgekommen.",             rarity: "rare",      coins: 40,  xp: 20,  check: (stats) => stats.comebackTrigger === true },
  { key: "perfectweek",      emoji: "✨", title: "Perfekte Woche",      description: "Jeden Tag diese Woche aktiv gewesen.",         rarity: "epic",      coins: 200, xp: 100, check: (stats) => stats.perfectWeek === true },
];

/**
 * Prüft welche Achievements neu freigeschaltet wurden.
 * @returns Array mit neu freigeschalteten Achievement-Definitionen
 */
export function checkNewAchievements(stats, alreadyUnlocked) {
  const unlockedKeys = new Set(alreadyUnlocked.map(a => a.key));
  return ACHIEVEMENT_DEFINITIONS.filter(
    def => !unlockedKeys.has(def.key) && def.check(stats)
  );
}

export const RARITY_STYLES = {
  common:    { bg: "bg-slate-900/60",   border: "border-slate-600/40",   text: "text-slate-300",   glow: "" },
  rare:      { bg: "bg-sky-950/60",     border: "border-sky-600/40",     text: "text-sky-300",     glow: "shadow-sky-900/40" },
  epic:      { bg: "bg-violet-950/60",  border: "border-violet-600/40",  text: "text-violet-300",  glow: "shadow-violet-900/50" },
  legendary: { bg: "bg-amber-950/60",   border: "border-amber-600/40",   text: "text-amber-300",   glow: "shadow-amber-900/50" },
};