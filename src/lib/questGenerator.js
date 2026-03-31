/**
 * QUEST GENERATOR
 * 1 reguläre Quest + 1 adaptive Quest pro Tag pro Kategorie.
 * Schwierigkeit steigt mit XP.
 * Templates dienen als Basis – KI personalisiert.
 * Max. 3 Rerolls pro Tag für adaptive Quest.
 */

import { invokeLLM } from "@/services/ai";
import moment from "moment";
import { getTemplatesForDifficulty } from "./questTemplates";

export const DIFFICULTY_TIERS = [
  {
    key: "effortless",
    label: "Effortless",
    emoji: "🌱",
    color: "emerald",
    description: "2–5 Min, sehr leicht",
    xpThreshold: 0,
  },
  {
    key: "everyday",
    label: "Everyday",
    emoji: "⚡",
    color: "sky",
    description: "5–15 Min, normal",
    xpThreshold: 200,
  },
  {
    key: "hard",
    label: "Hard",
    emoji: "🔥",
    color: "orange",
    description: "20–45 Min, anspruchsvoll",
    xpThreshold: 700,
  },
  {
    key: "unbreakable",
    label: "Unbreakable",
    emoji: "💀",
    color: "red",
    description: "45–90 Min, extreme Disziplin",
    xpThreshold: 2000,
  },
];

export function getDifficultyForXp(totalXp = 0) {
  const tiers = [...DIFFICULTY_TIERS].reverse();
  return (tiers.find(t => totalXp >= t.xpThreshold) || DIFFICULTY_TIERS[0]).key;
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
 * Generiert 2 Quests für heute:
 * [0] = reguläre Quest (template-basiert, schnell)
 * [1] = adaptive Quest (KI-personalisiert, höhere Belohnung)
 */
export async function generateDailyQuestSet({ user, profile, category }) {
  const today = moment().format("YYYY-MM-DD");
  const totalXp = profile?.total_xp || 0;
  const difficulty = getDifficultyForXp(totalXp);
  const tier = DIFFICULTY_TIERS.find(t => t.key === difficulty);
  const dur = DIFFICULTY_DURATIONS[difficulty];
  const userName = profile?.display_name || user?.full_name || "Nutzer";

  // 1) Reguläre Quest aus Template-Pool
  const templates = getTemplatesForDifficulty(category, difficulty, 2);
  const templateQuest = templates[0] || { title: "Fokus-Session", description: "Widme dich 10 Minuten konzentriert dieser Kategorie.", duration: 10 };
  const regular = {
    title: templateQuest.title.replace("{X}", String(templateQuest.duration || dur.min)),
    description: templateQuest.description.replace("{X}", String(templateQuest.duration || dur.min)),
    difficulty,
    duration_minutes: templateQuest.duration || dur.min,
    coin_reward: Math.round(dur.coins[0] + Math.random() * (dur.coins[1] - dur.coins[0])),
    xp_reward: Math.round(dur.xp[0] + Math.random() * (dur.xp[1] - dur.xp[0])),
    user_email: user.email,
    date: today,
    category,
    status: "pending",
    source: "system",
    is_adaptive: false,
  };

  // 2) Adaptive Quest via KI (höhere Belohnung, personalisiert)
  const adaptive = await generateAdaptiveQuest({ user, profile, category, difficulty, dur, tier, userName, today, templates });

  return [regular, adaptive];
}

/**
 * Generiert eine adaptive Quest via KI (für Reroll nutzbar).
 */
export async function generateAdaptiveQuest({ user, profile, category, difficulty, dur, tier, userName, today, templates }) {
  const catContext = CATEGORY_CONTEXT[category] || category;
  const templateHints = (templates || getTemplatesForDifficulty(category, difficulty, 3))
    .map(t => `- "${t.title}": ${t.description}`)
    .join("\n");
  const _dur = dur || DIFFICULTY_DURATIONS[difficulty] || DIFFICULTY_DURATIONS.everyday;
  const _tier = tier || DIFFICULTY_TIERS.find(t => t.key === difficulty) || DIFFICULTY_TIERS[1];

  const prompt = `Du bist ein persönlicher Coach in der Melius Self-Improvement App.
Erstelle eine personalisierte Quest für ${userName || "den Nutzer"} in der Kategorie "${category}" (${catContext}).

Schwierigkeit: ${difficulty} – ${_tier?.description}
Zeitrahmen: ${_dur.min}–${_dur.max} Minuten
Nutzerziele: ${profile?.personal_text || "nicht angegeben"}
Interessen: ${JSON.stringify(profile?.interests || {})}

Nutze diese Templates als Inspiration, aber passe sie auf ${userName} an:
${templateHints}

WICHTIG:
- Konkret, sofort umsetzbar, klare Messgröße
- Motivierender Titel (max. 7 Wörter, kein "Quest" im Titel)
- Beschreibung: 1–2 Sätze mit konkreter Anleitung
- Mach es PERSÖNLICH – verwende Kontext aus den Nutzerzielen
- coin_reward: ${Math.round(_dur.coins[1] * 1.3)} (höher als normal = adaptive Belohnung)
- xp_reward: ${Math.round(_dur.xp[1] * 1.3)}
- duration_minutes: ${_dur.min}–${_dur.max}

Antworte NUR mit JSON.`;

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
    result = null;
  }

  if (!result?.title) {
    const tmpl = (templates || getTemplatesForDifficulty(category, difficulty, 2))[1] || getTemplatesForDifficulty(category, difficulty, 1)[0];
    result = {
      title: (tmpl?.title || "Fokus-Session").replace("{X}", String(_dur.max)),
      description: (tmpl?.description || "Setze dich 100% ein.").replace("{X}", String(_dur.max)),
      duration_minutes: tmpl?.duration || _dur.max,
      coin_reward: Math.round(_dur.coins[1] * 1.3),
      xp_reward: Math.round(_dur.xp[1] * 1.3),
    };
  }

  const today_ = today || moment().format("YYYY-MM-DD");
  return {
    ...result,
    difficulty,
    user_email: user.email,
    date: today_,
    category,
    status: "pending",
    source: "ai",
    is_adaptive: true,
  };
}