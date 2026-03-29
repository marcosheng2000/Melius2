/**
 * QUEST GENERATOR
 * Generiert 1 Quest pro Tag pro Kategorie.
 * Schwierigkeit steigt mit XP des Nutzers.
 */

import { invokeLLM } from "@/services/ai";
import moment from "moment";

export const DIFFICULTY_TIERS = [
  {
    key: "effortless",
    label: "Effortless",
    emoji: "🌱",
    color: "emerald",
    description: "2–5 Min, sehr leicht",
    xpThreshold: 0,      // 0–199 XP
  },
  {
    key: "everyday",
    label: "Everyday",
    emoji: "⚡",
    color: "sky",
    description: "5–15 Min, normal",
    xpThreshold: 200,    // 200–699 XP
  },
  {
    key: "hard",
    label: "Hard",
    emoji: "🔥",
    color: "orange",
    description: "20–45 Min, anspruchsvoll",
    xpThreshold: 700,    // 700–1999 XP
  },
  {
    key: "unbreakable",
    label: "Unbreakable",
    emoji: "💀",
    color: "red",
    description: "45–90 Min, extreme Disziplin",
    xpThreshold: 2000,   // 2000+ XP
  },
];

/**
 * Berechnet die Schwierigkeit basierend auf dem Total-XP des Nutzers.
 */
export function getDifficultyForXp(totalXp = 0) {
  const tiers = [...DIFFICULTY_TIERS].reverse();
  const tier = tiers.find(t => totalXp >= t.xpThreshold);
  return tier?.key || "effortless";
}

const CATEGORY_CONTEXT = {
  fitness: "Körperliche Übungen, Sport, Bewegung",
  lernen: "Wissenserwerb, Lesen, neue Fähigkeiten",
  achtsamkeit: "Meditation, Atemübungen, mentale Gesundheit",
  produktivitaet: "Organisation, Deep Work, Aufgaben erledigen",
  soziales: "Soziale Verbindungen, Kommunikation, Networking",
  kochen: "Rezepte ausprobieren, gesund kochen, neue Gerichte",
  schule: "Schulaufgaben, Prüfungsvorbereitung, Hausaufgaben",
  ernaehrung: "Gesunde Ernährung, Trinkgewohnheiten, Mahlzeiten",
  schlaf: "Schlafhygiene, Abendroutinen, Erholung",
  disziplin: "Selbstkontrolle, schlechte Gewohnheiten ablegen, Willenskraft",
  kreativitaet: "Kunst, Musik, Schreiben, kreative Projekte",
};

const DIFFICULTY_DURATIONS = {
  effortless:  { min: 2,  max: 5,  coins: [5,  15],  xp: [5,  10] },
  everyday:    { min: 5,  max: 15, coins: [15, 30],  xp: [10, 20] },
  hard:        { min: 20, max: 45, coins: [30, 60],  xp: [20, 40] },
  unbreakable: { min: 45, max: 90, coins: [60, 120], xp: [40, 80] },
};

/**
 * Generiert 1 Quest für heute basierend auf Kategorie + XP-Schwierigkeit.
 */
export async function generateDailyQuestSet({ user, profile, category }) {
  const today = moment().format("YYYY-MM-DD");
  const totalXp = profile?.total_xp || 0;
  const difficulty = getDifficultyForXp(totalXp);
  const tier = DIFFICULTY_TIERS.find(t => t.key === difficulty);
  const catContext = CATEGORY_CONTEXT[category] || category;
  const userName = profile?.display_name || user?.full_name || "Nutzer";
  const dur = DIFFICULTY_DURATIONS[difficulty];

  const prompt = `Du bist ein Coaching-Assistent für die Melius Self-Improvement App.
Erstelle GENAU 1 Quest für ${userName} in der Kategorie "${category}" (${catContext}).

Schwierigkeit: ${difficulty} – ${tier?.description}
Zeitrahmen: ${dur.min}–${dur.max} Minuten
Nutzer-XP: ${totalXp} (${difficulty}-Level)
Nutzerziele: ${profile?.personal_text || "nicht angegeben"}
Datum: ${today}

REGELN:
- Konkret und sofort umsetzbar
- Klare Messgröße (Minuten, Anzahl, Seiten, etc.)
- Motivierender, actionorientierter Titel (max. 7 Wörter, kein "Quest" im Titel)
- Beschreibung: 1–2 Sätze, konkrete Anleitung
- coin_reward zwischen ${dur.coins[0]} und ${dur.coins[1]}
- xp_reward zwischen ${dur.xp[0]} und ${dur.xp[1]}
- duration_minutes zwischen ${dur.min} und ${dur.max}

Antworte NUR mit dem JSON-Objekt.`;

  const schema = {
    type: "object",
    properties: {
      title: { type: "string" },
      description: { type: "string" },
      duration_minutes: { type: "number" },
      coin_reward: { type: "number" },
      xp_reward: { type: "number" },
    },
    required: ["title", "description", "duration_minutes", "coin_reward", "xp_reward"],
  };

  let result;
  try {
    result = await invokeLLM({ prompt, responseJsonSchema: schema });
  } catch {
    result = makeFallbackQuest(difficulty, category);
  }

  if (!result?.title) result = makeFallbackQuest(difficulty, category);

  return [{
    ...result,
    difficulty,
    user_email: user.email,
    date: today,
    category,
    status: "pending",
    source: "ai",
  }];
}

function makeFallbackQuest(difficulty, category) {
  const fallbacks = {
    effortless: { title: "2-Minuten Atemübung", description: "Atme 2 Minuten tief ein und aus. 4 Sek ein, 4 Sek aus.", duration_minutes: 2, coin_reward: 8, xp_reward: 5 },
    everyday:   { title: "10-Minuten Fokus-Session", description: "Arbeite 10 Minuten ohne Ablenkung an dieser Kategorie.", duration_minutes: 10, coin_reward: 20, xp_reward: 15 },
    hard:       { title: "30-Minuten Deep Work", description: "Volle Konzentration für 30 Minuten. Handy weg, Timer an.", duration_minutes: 30, coin_reward: 45, xp_reward: 30 },
    unbreakable:{ title: "60-Minuten Meister-Session", description: "60 Minuten volle Hingabe. Kein Social Media, maximale Leistung.", duration_minutes: 60, coin_reward: 80, xp_reward: 55 },
  };
  return fallbacks[difficulty] || fallbacks.everyday;
}