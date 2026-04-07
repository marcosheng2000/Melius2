/**
 * QUEST GENERATOR – OpenAI-powered
 * Beide Quests (regulär + adaptiv) werden von OpenAI generiert.
 * Schwierigkeit wird dynamisch aus XP/Level berechnet.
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
    description: "2–5 Min, sehr leicht – für den Einstieg",
    xpThreshold: 0,
  },
  {
    key: "everyday",
    label: "Everyday",
    emoji: "⚡",
    color: "sky",
    description: "5–15 Min, normales Niveau",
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

const DIFFICULTY_DURATIONS = {
  effortless:  { min: 2,  max: 5,  coins: [300,  500],  xp: [10,  20] },
  everyday:    { min: 5,  max: 15, coins: [450,  700],  xp: [20, 40] },
  hard:        { min: 20, max: 45, coins: [700,  1000], xp: [40, 70] },
  unbreakable: { min: 45, max: 90, coins: [900,  1500], xp: [70, 120] },
};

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

/**
 * Generiert 2 Quests für heute via OpenAI:
 * [0] = reguläre Quest (klarer, strukturierter Auftrag)
 * [1] = adaptive Quest (personalisiert, höhere Belohnung)
 */
export async function generateDailyQuestSet({ user, profile, category }) {
  const today = moment().format("YYYY-MM-DD");
  const totalXp = profile?.total_xp || 0;
  const difficulty = getDifficultyForXp(totalXp);
  const tier = DIFFICULTY_TIERS.find(t => t.key === difficulty);
  const dur = DIFFICULTY_DURATIONS[difficulty];
  const userName = profile?.display_name || user?.full_name || "Nutzer";
  const catContext = CATEGORY_CONTEXT[category] || category;
  const templates = getTemplatesForDifficulty(category, difficulty, 4);
  const templateHints = templates.map(t => `- "${t.title}": ${t.description}`).join("\n");

  const schema = {
    type: "object",
    properties: {
      regular: {
        type: "object",
        properties: {
          title: { type: "string" },
          description: { type: "string" },
          duration_minutes: { type: "number" },
          coin_reward: { type: "number" },
          xp_reward: { type: "number" },
        },
        required: ["title", "description", "duration_minutes", "coin_reward", "xp_reward"],
      },
      adaptive: {
        type: "object",
        properties: {
          title: { type: "string" },
          description: { type: "string" },
          duration_minutes: { type: "number" },
          coin_reward: { type: "number" },
          xp_reward: { type: "number" },
        },
        required: ["title", "description", "duration_minutes", "coin_reward", "xp_reward"],
      },
    },
    required: ["regular", "adaptive"],
  };

  const prompt = `Du bist ein persönlicher Coach in der Melius Self-Improvement App.
Passe 2 der folgenden Templates für ${userName} an. Verwende die Templates als Basis – ändere nur Titel und Beschreibung leicht, um sie persönlicher zu machen.

NUTZERPROFIL:
- XP: ${totalXp} (Level: ${tier?.label})
- Schwierigkeit: ${difficulty} – ${tier?.description}
- Persönliche Ziele: ${profile?.personal_text || "nicht angegeben"}
- Interessen: ${JSON.stringify(profile?.interests || {})}

VERFÜGBARE TEMPLATES (Schwierigkeit: ${difficulty}, ${dur.min}–${dur.max} Min):
${templateHints}

REGELN:
- Wähle 2 verschiedene Templates aus der Liste oben
- Quest 1 (regular): Übernehme das Template weitgehend, passe Titel/Beschreibung minimal an ${userName} an
- Quest 2 (adaptive): Passe das Template stärker auf die Nutzerziele an, mache es persönlicher. 30% höhere Belohnung.
- Behalte den Zeitrahmen der Templates bei (duration_minutes)
- Titel max. 7 Wörter, kein "Quest" im Titel
- Beschreibung: 1–2 Sätze, konkrete Anleitung
- coin_reward regular: ${Math.round(dur.coins[0] + (dur.coins[1] - dur.coins[0]) * 0.5)}
- coin_reward adaptive: ${Math.round(dur.coins[1] * 1.3)}
- xp_reward regular: ${Math.round(dur.xp[0] + (dur.xp[1] - dur.xp[0]) * 0.5)}
- xp_reward adaptive: ${Math.round(dur.xp[1] * 1.3)}

Antworte NUR mit JSON gemäß dem Schema.`;

  let result = null;
  try {
    result = await invokeLLM({ prompt, responseJsonSchema: schema });
  } catch {
    result = null;
  }

  // Fallback: Template-basiert wenn OpenAI nicht antwortet
  if (!result?.regular?.title) {
    return generateFallbackSet({ user, profile, category, difficulty, dur, today });
  }

  const regular = {
    ...result.regular,
    difficulty,
    user_email: user.email,
    date: today,
    category,
    status: "pending",
    source: "ai",
    is_adaptive: false,
  };

  const adaptive = {
    ...result.adaptive,
    difficulty,
    user_email: user.email,
    date: today,
    category,
    status: "pending",
    source: "ai",
    is_adaptive: true,
  };

  return [regular, adaptive];
}

/**
 * Generiert eine einzelne adaptive Quest via OpenAI (für Reroll).
 */
export async function generateAdaptiveQuest({ user, profile, category, difficulty, dur, tier, userName, today, templates }) {
  const catContext = CATEGORY_CONTEXT[category] || category;
  const _dur = dur || DIFFICULTY_DURATIONS[difficulty] || DIFFICULTY_DURATIONS.everyday;
  const _tier = tier || DIFFICULTY_TIERS.find(t => t.key === difficulty) || DIFFICULTY_TIERS[1];
  const _userName = userName || profile?.display_name || user?.full_name || "Nutzer";
  const templateHints = (templates || getTemplatesForDifficulty(category, difficulty, 3))
    .map(t => `- "${t.title}": ${t.description}`)
    .join("\n");

  const prompt = `Du bist ein persönlicher Coach in der Melius App.
Wähle ein Template aus der Liste und passe es für ${_userName} an. Das Template ist die Basis – nur Titel und Beschreibung leicht personalisieren.

Schwierigkeit: ${difficulty} – ${_tier?.description}
XP des Nutzers: ${profile?.total_xp || 0} (Level: ${_tier?.label})
Zeitrahmen: ${_dur.min}–${_dur.max} Minuten
Nutzerziele: ${profile?.personal_text || "nicht angegeben"}
Interessen: ${JSON.stringify(profile?.interests || {})}

VERFÜGBARE TEMPLATES (Schwierigkeit: ${difficulty}):
${templateHints}

REGELN:
- Wähle ein anderes Template als zuvor (Reroll = neue Quest)
- Passe Titel und Beschreibung an ${_userName}s Ziele an
- Behalte den Zeitrahmen des Templates bei
- coin_reward: ${Math.round(_dur.coins[1] * 1.3)}
- xp_reward: ${Math.round(_dur.xp[1] * 1.3)}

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

  let result = null;
  try {
    result = await invokeLLM({ prompt, responseJsonSchema: schema });
  } catch {
    result = null;
  }

  // Fallback
  if (!result?.title) {
    const tmpl = getTemplatesForDifficulty(category, difficulty, 2)[1] || getTemplatesForDifficulty(category, difficulty, 1)[0];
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

/**
 * Template-Fallback wenn OpenAI nicht verfügbar.
 */
function generateFallbackSet({ user, profile, category, difficulty, dur, today }) {
  const templates = getTemplatesForDifficulty(category, difficulty, 4);
  const t1 = templates[0] || { title: "Fokus-Session", description: "Widme dich konzentriert dieser Kategorie.", duration: dur.min };
  const t2 = templates[1] || templates[0] || t1;

  const regular = {
    title: t1.title.replace("{X}", String(t1.duration || dur.min)),
    description: t1.description.replace("{X}", String(t1.duration || dur.min)),
    difficulty,
    duration_minutes: t1.duration || dur.min,
    coin_reward: Math.round(dur.coins[0] + (dur.coins[1] - dur.coins[0]) * 0.5),
    xp_reward: Math.round(dur.xp[0] + (dur.xp[1] - dur.xp[0]) * 0.5),
    user_email: user.email,
    date: today,
    category,
    status: "pending",
    source: "system",
    is_adaptive: false,
  };

  const adaptive = {
    title: t2.title.replace("{X}", String(t2.duration || dur.max)),
    description: t2.description.replace("{X}", String(t2.duration || dur.max)),
    difficulty,
    duration_minutes: t2.duration || dur.max,
    coin_reward: Math.round(dur.coins[1] * 1.3),
    xp_reward: Math.round(dur.xp[1] * 1.3),
    user_email: user.email,
    date: today,
    category,
    status: "pending",
    source: "system",
    is_adaptive: true,
  };

  return [regular, adaptive];
}