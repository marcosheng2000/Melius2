/**
 * QUEST GENERATOR
 * Generiert tägliche Quest-Sets (12 Quests pro Kategorie, 3 pro Tier)
 * via AI-Service. Völlig plattformunabhängig – nur invokeLLM wird genutzt.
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
    durationRange: [2, 5],
    coinRange: [5, 15],
    xpRange: [5, 10],
  },
  {
    key: "everyday",
    label: "Everyday",
    emoji: "⚡",
    color: "sky",
    description: "5–15 Min, normal",
    durationRange: [5, 15],
    coinRange: [15, 30],
    xpRange: [10, 20],
  },
  {
    key: "hard",
    label: "Hard",
    emoji: "🔥",
    color: "orange",
    description: "20–45 Min, anspruchsvoll",
    durationRange: [20, 45],
    coinRange: [30, 60],
    xpRange: [20, 40],
  },
  {
    key: "unbreakable",
    label: "Unbreakable",
    emoji: "💀",
    color: "red",
    description: "45–90 Min, extreme Disziplin",
    durationRange: [45, 90],
    coinRange: [60, 120],
    xpRange: [40, 80],
  },
];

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
 * Generiert 12 Quests (3 pro Tier) für eine Kategorie via AI.
 */
export async function generateDailyQuestSet({ user, profile, category }) {
  const today = moment().format("YYYY-MM-DD");
  const catContext = CATEGORY_CONTEXT[category] || category;
  const userGoals = profile?.personal_text || "";
  const userName = profile?.display_name || user?.full_name || "Nutzer";

  const prompt = `Du bist ein Coaching-Assistent für die Melius Self-Improvement App.
Erstelle genau 12 Quests für die Kategorie "${category}" (${catContext}) für ${userName}.

Nutzerziele: ${userGoals || "nicht angegeben"}
Datum: ${today}

WICHTIG: Erstelle EXAKT 3 Quests pro Schwierigkeitsstufe:

1. effortless (2–5 Minuten): Super einfach, kein Aufwand, sofort machbar
2. everyday (5–15 Minuten): Normal, alltäglich, angenehm herausfordernd  
3. hard (20–45 Minuten): Anspruchsvoll, erfordert echte Anstrengung
4. unbreakable (45–90 Minuten): Extrem, maximale Disziplin, sehr herausfordernd

REGELN:
- Jede Quest muss KONKRET und sofort umsetzbar sein (keine vagen Aufgaben)
- Jede Quest braucht eine klare Messgröße (Minuten, Anzahl, Seiten, etc.)
- Keine Duplikate
- Motivierender, actionorientierter Titel (max. 7 Wörter, kein "Quest" im Titel)
- Beschreibung: 1–2 Sätze, konkrete Anleitung

Antworte NUR mit dem JSON-Array ohne weitere Erklärungen.`;

  const schema = {
    type: "object",
    properties: {
      quests: {
        type: "array",
        items: {
          type: "object",
          properties: {
            title: { type: "string" },
            description: { type: "string" },
            difficulty: { type: "string", enum: ["effortless", "everyday", "hard", "unbreakable"] },
            duration_minutes: { type: "number" },
            coin_reward: { type: "number" },
            xp_reward: { type: "number" },
          },
          required: ["title", "description", "difficulty", "duration_minutes", "coin_reward", "xp_reward"],
        },
      },
    },
    required: ["quests"],
  };

  const result = await invokeLLM({ prompt, responseJsonSchema: schema });
  const rawQuests = result?.quests || [];

  // Sicherstellen: genau 3 pro Tier
  const byTier = {};
  DIFFICULTY_TIERS.forEach(t => { byTier[t.key] = []; });
  rawQuests.forEach(q => {
    if (byTier[q.difficulty] && byTier[q.difficulty].length < 3) {
      byTier[q.difficulty].push(q);
    }
  });

  const finalQuests = [];
  DIFFICULTY_TIERS.forEach(tier => {
    const tierQuests = byTier[tier.key];
    // Fehlende Quests mit Fallback auffüllen
    while (tierQuests.length < 3) {
      tierQuests.push(makeFallbackQuest(tier, category, tierQuests.length));
    }
    tierQuests.forEach(q => {
      finalQuests.push({
        ...q,
        difficulty: tier.key,
        user_email: user.email,
        date: today,
        category,
        status: "pending",
        source: "ai",
      });
    });
  });

  return finalQuests;
}

/**
 * Generiert 1 zusätzliche AI-Quest für eine Kategorie/Schwierigkeit.
 */
export async function generateSingleAiQuest({ user, profile, category, difficulty }) {
  const tier = DIFFICULTY_TIERS.find(t => t.key === difficulty) || DIFFICULTY_TIERS[1];
  const catContext = CATEGORY_CONTEXT[category] || category;
  const today = moment().format("YYYY-MM-DD");

  const prompt = `Erstelle EINE konkrete Quest für Kategorie "${category}" (${catContext}).
Schwierigkeit: ${difficulty} (${tier.description})
Nutzerziele: ${profile?.personal_text || "nicht angegeben"}

WICHTIG: Konkret, sofort umsetzbar, klare Messgröße, motivierender Titel.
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

  const result = await invokeLLM({ prompt, responseJsonSchema: schema });
  return {
    ...result,
    difficulty,
    user_email: user.email,
    date: today,
    category,
    status: "pending",
    source: "ai",
  };
}

function makeFallbackQuest(tier, category, index) {
  const fallbacks = {
    effortless: [
      { title: "2-Minuten Atemübung", description: "Atme 2 Minuten lang tief ein und aus. 4 Sekunden ein, 4 Sekunden aus.", duration_minutes: 2, coin_reward: 8, xp_reward: 5 },
      { title: "Einen Gedanken aufschreiben", description: "Schreibe einen positiven Gedanken oder eine Sache auf, für die du dankbar bist.", duration_minutes: 3, coin_reward: 8, xp_reward: 5 },
      { title: "5 Minuten aufräumen", description: "Räume deinen unmittelbaren Bereich 5 Minuten lang auf. Timer stellen!", duration_minutes: 5, coin_reward: 10, xp_reward: 7 },
    ],
    everyday: [
      { title: "10-Minuten Fokus-Session", description: "Arbeite 10 Minuten ohne Ablenkung an einer Aufgabe in dieser Kategorie.", duration_minutes: 10, coin_reward: 20, xp_reward: 15 },
      { title: "Neue Technik lernen", description: "Lerne 10 Minuten eine neue Technik oder Methode passend zur Kategorie.", duration_minutes: 12, coin_reward: 22, xp_reward: 15 },
      { title: "Fortschritt dokumentieren", description: "Dokumentiere deinen aktuellen Fortschritt und setze ein klares Ziel für morgen.", duration_minutes: 10, coin_reward: 20, xp_reward: 12 },
    ],
    hard: [
      { title: "30-Minuten Deep Work", description: "Vollständige Konzentration für 30 Minuten. Handy weg, Timer an, loslegen.", duration_minutes: 30, coin_reward: 45, xp_reward: 30 },
      { title: "Herausforderung annehmen", description: "Wähle die schwerste Aufgabe in dieser Kategorie und arbeite 35 Minuten daran.", duration_minutes: 35, coin_reward: 50, xp_reward: 35 },
      { title: "Intensiv-Training", description: "40 Minuten intensives Arbeiten in dieser Kategorie mit klarem Ergebnis am Ende.", duration_minutes: 40, coin_reward: 55, xp_reward: 38 },
    ],
    unbreakable: [
      { title: "60-Minuten Meister-Session", description: "60 Minuten volle Hingabe. Kein Social Media, keine Ablenkung, maximale Leistung.", duration_minutes: 60, coin_reward: 80, xp_reward: 55 },
      { title: "Extreme Ausdauer-Challenge", description: "75 Minuten durchgehend arbeiten. Teste deine Grenzen und übertreffe sie.", duration_minutes: 75, coin_reward: 95, xp_reward: 65 },
      { title: "Unbreakable-Modus", description: "90 Minuten absolute Disziplin. Das ist dein härtester Einsatz des Tages.", duration_minutes: 90, coin_reward: 110, xp_reward: 75 },
    ],
  };
  const list = fallbacks[tier.key] || fallbacks.everyday;
  return list[index % list.length];
}