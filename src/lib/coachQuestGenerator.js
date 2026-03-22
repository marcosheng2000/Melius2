/**
 * COACH QUEST GENERATOR
 * ══════════════════════════════════════════════════════════════════════
 * Generiert personalisierte Quests über den AI-Service.
 * Nutzt Nutzerprofil + Quest-Verlauf für maximale Personalisierung.
 *
 * MIGRATION: Nur services/ai.js muss angepasst werden (z.B. → Gemini).
 * Diese Datei bleibt unverändert.
 * ══════════════════════════════════════════════════════════════════════
 */

import { invokeLLM } from "@/services/ai";
import { DailyChallengeRepo, PlannedChallengeRepo } from "@/services/db";
import moment from "moment";

/**
 * Erstellt eine personalisierte Quest für den Nutzer.
 *
 * @param {object} params
 * @param {object} params.user       – Auth-User { email, full_name }
 * @param {object} params.profile    – UserProfile Entität
 * @param {string} [params.extraContext] – Optionaler Zusatzkontext vom Nutzer
 * @returns {Promise<object>} Quest-Objekt
 */
export async function generateCoachQuest({ user, profile, extraContext = "" }) {
  const today = moment().format("YYYY-MM-DD");

  // Letzte 5 abgeschlossene Quests laden
  const recentCompleted = await DailyChallengeRepo.filter(
    { user_email: user.email, status: "completed" },
    "-completed_at",
    5
  );

  const lastThreeTitles = recentCompleted.slice(0, 3).map(c => c.title);
  const completedCount = recentCompleted.length;

  const prompt = buildPrompt({
    name: profile.display_name || user.full_name || "Nutzer",
    alter: profile.alter || null,
    interessen: profile.goals || [],
    ziele: profile.personal_text || "",
    aiAnalysis: profile.ai_analysis || {},
    level: profile.difficulty || "mittel",
    verlauf: lastThreeTitles,
    gesamtAbgeschlossen: completedCount,
    streak: profile.current_streak || 0,
    extraContext,
  });

  const result = await invokeLLM({
    prompt,
    responseJsonSchema: QUEST_SCHEMA,
  });

  return {
    ...result,
    planned_date: today,
    user_email: user.email,
    status: "planned",
  };
}

/**
 * Speichert eine generierte Quest als PlannedChallenge.
 */
export async function saveCoachQuest(quest) {
  return PlannedChallengeRepo.create(quest);
}

// ── Prompt Builder ─────────────────────────────────────────────────────────
function buildPrompt({ name, alter, interessen, ziele, aiAnalysis, level, verlauf, gesamtAbgeschlossen, streak, extraContext }) {
  const interessenText = Array.isArray(interessen) ? interessen.join(", ") : interessen;
  const verlaufText = verlauf.length > 0
    ? verlauf.map((t, i) => `${i + 1}. ${t}`).join("\n")
    : "Noch keine abgeschlossenen Quests.";
  const analyseText = aiAnalysis.nutzerziele
    ? `Erkannte Ziele: ${aiAnalysis.nutzerziele.join(", ")}${aiAnalysis.probleme?.length ? ` | Herausforderungen: ${aiAnalysis.probleme.join(", ")}` : ""}`
    : "";

  return `Du bist ein persönlicher Coaching-Assistent in der Melius Self-Improvement App.
Erstelle EINE personalisierte Quest (Aufgabe) für heute, die perfekt zu dieser Person passt.

═══════════════════════════════
NUTZERPROFIL
═══════════════════════════════
Name: ${name}
${alter ? `Alter: ${alter}` : ""}
Interessen/Kategorien: ${interessenText || "nicht angegeben"}
Persönliche Ziele: ${ziele || "nicht angegeben"}
${analyseText}
Bevorzugter Schwierigkeitsgrad: ${level}
Aktueller Streak: ${streak} Tage
Gesamte abgeschlossene Quests: ${gesamtAbgeschlossen}

═══════════════════════════════
LETZTE 3 QUESTS (NICHT WIEDERHOLEN)
═══════════════════════════════
${verlaufText}

${extraContext ? `═══════════════════════════════\nZUSATZINFO VOM NUTZER\n═══════════════════════════════\n${extraContext}\n` : ""}

═══════════════════════════════
REGELN
═══════════════════════════════
1. Die Quest muss HEUTE machbar sein (konkret, klar, umsetzbar)
2. Sie muss zur Person passen (Interessen, Alter, Ziele)
3. Sie darf sich NICHT von den letzten 3 Quests inhaltlich wiederholen
4. Motivierende, positive Sprache auf Deutsch
5. Zeitaufwand realistisch für den Schwierigkeitsgrad:
   - leicht: 2–10 Minuten
   - mittel: 10–25 Minuten
   - schwer: 25–45 Minuten
6. Wähle die passende Kategorie: fitness, lernen, achtsamkeit, produktivitaet, soziales

Antworte NUR mit dem JSON-Objekt.`;
}

// ── JSON Schema für strukturierten Output ─────────────────────────────────
const QUEST_SCHEMA = {
  type: "object",
  properties: {
    title: { type: "string", description: "Kurzer, motivierender Titel (max. 8 Wörter)" },
    description: { type: "string", description: "Beschreibung in genau 2 Sätzen, motivierend formuliert" },
    category: {
      type: "string",
      enum: ["fitness", "lernen", "achtsamkeit", "produktivitaet", "soziales"],
    },
    difficulty: {
      type: "string",
      enum: ["leicht", "mittel", "schwer"],
    },
    estimated_minutes: { type: "number" },
    coin_reward: { type: "number" },
    xp_reward: { type: "number" },
    coach_note: { type: "string", description: "Kurze persönliche Nachricht vom Coach (1 Satz, warum diese Quest)" },
  },
  required: ["title", "description", "category", "difficulty", "estimated_minutes", "coin_reward", "xp_reward"],
};