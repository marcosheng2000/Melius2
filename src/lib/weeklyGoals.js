/**
 * WEEKLY GOALS SYSTEM
 * Generiert Wochenziele basierend auf Nutzerprofil.
 * Trackt Fortschritt und gibt Belohnungen.
 */
import moment from "moment";

export function getCurrentWeekKey() {
  return moment().format("GGGG-[W]WW");
}

export const WEEKLY_GOAL_TEMPLATES = [
  { type: "quests",   title: "Quest-Woche",         description: "Schließe {target} Quests diese Woche ab.",             target: (level) => Math.min(5 + Math.floor(level / 3), 14), coins: 80,  xp: 120 },
  { type: "streak",   title: "Konsistenz-Woche",    description: "Sei {target} Tage diese Woche aktiv.",                 target: (level) => Math.min(3 + Math.floor(level / 5), 7),  coins: 100, xp: 150 },
  { type: "category", title: "Kategorie-Fokus",     description: "Schließe {target} Quests in einer Kategorie ab.",      target: (level) => Math.min(3 + Math.floor(level / 4), 7),  coins: 60,  xp: 80  },
  { type: "xp",       title: "XP-Sprint",           description: "Verdiene {target} XP diese Woche.",                   target: (level) => (2 + Math.floor(level / 3)) * 50,         coins: 70,  xp: 100 },
];

/**
 * Erstellt 2–3 Wochenziele für den Nutzer.
 */
export function generateWeeklyGoals({ user, profile, category }) {
  const week = getCurrentWeekKey();
  const level = profile?.level || 1;

  // Wähle 2 passende Templates
  const selected = [WEEKLY_GOAL_TEMPLATES[0], WEEKLY_GOAL_TEMPLATES[1]];
  if (level >= 5) selected.push({ ...WEEKLY_GOAL_TEMPLATES[3] });

  return selected.map(tmpl => {
    const target = tmpl.target(level);
    return {
      user_email: user.email,
      week,
      title: tmpl.title,
      description: tmpl.description.replace("{target}", target),
      target,
      progress: 0,
      category: category || profile?.goals?.[0] || "fitness",
      type: tmpl.type,
      coin_reward: tmpl.coins + Math.floor(level * 5),
      xp_reward: tmpl.xp + Math.floor(level * 8),
      status: "active",
    };
  });
}

/**
 * Seltene Bonus-Belohnung (5–10% Chance bei schweren Quests oder Streak).
 */
export function rollRareBonus({ difficulty, streak }) {
  const chance =
    difficulty === "unbreakable" ? 0.15 :
    difficulty === "hard"        ? 0.08 :
    streak >= 7                  ? 0.06 : 0.03;

  if (Math.random() < chance) {
    const rewards = [
      { type: "coins", amount: 25, label: "+25 Bonus Coins! 🎲", emoji: "🪙" },
      { type: "xp",    amount: 30, label: "+30 Bonus XP! ✨",    emoji: "⚡" },
      { type: "coins", amount: 50, label: "+50 Lucky Coins! 🌠",  emoji: "🌠" },
    ];
    return rewards[Math.floor(Math.random() * rewards.length)];
  }
  return null;
}