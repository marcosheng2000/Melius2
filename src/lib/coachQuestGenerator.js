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
Erstelle EINE hochgradig personalisierte Quest für heute mit konkretem, spaßigem Auftrag.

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
STIL & QUALITÄTS-REGELN
═══════════════════════════════
1. KONKRETER ARBEITSAUFTRAG: Keine vagen Aufgaben wie "Mache Sport". 
   Stattdessen: "Mache 3 Runden Treppensteigen (je 2 Stockwerke) mit einem Lied als Motivation" 
   oder "Koche heute Abend Pasta mit selbstgemachter Tomatensoße aus 4 Zutaten"
   oder "Lerne 10 neue Vokabeln zum Thema Reisen mit Karteikartenmethode"
2. SPASSFAKTOR einbauen: Gamification-Elemente, Challenges, kleine Wettkämpfe mit sich selbst, 
   kreative Variationen, unerwartete Twists (z.B. "ohne Handy", "mit Timer", "rückwärts zählen")
3. MESSBARES ZIEL: Immer eine klare Messgröße (Minuten, Anzahl, Seiten, Runden, etc.)
4. MOTIVIERENDER TITEL: Actionorientiert, mit Verb, max. 7 Wörter (kein "Quest" im Titel!)
5. Zeitaufwand realistisch für den Schwierigkeitsgrad:
   - leicht: 5–12 Minuten
   - mittel: 12–30 Minuten
   - schwer: 30–60 Minuten
6. Kategorie wählen aus: fitness, lernen, achtsamkeit, produktivitaet, soziales, kochen, schule
7. Die Quest darf sich NICHT von den letzten 3 Quests inhaltlich wiederholen
8. coach_note: Persönliche, witzige oder ermunternde Nachricht warum DIESE Quest heute perfekt ist

KATEGORIE-SPEZIFISCHE REGELN:
- "schule": Nenne konkretes Fach + Klasse/Niveau wenn möglich (z.B. "Mathe Klasse 8: Brüche", "Englisch: 20 neue Vokabeln"). 5 Schwierigkeitsstufen: sehr leicht (5min), leicht (10min), mittel (20min), schwer (35min), sehr schwer (50min).
- "kochen": Gib ein KONKRETES Rezept mit Zutaten-Übersicht und Schritt-für-Schritt-Hinweis in der Beschreibung. Leicht = 3-4 Zutaten, Mittel = vollständiges Gericht, Schwer = anspruchsvoll mit Technik.
- "fitness": Gib exakte Anzahl Wiederholungen/Sätze/Distanz an. Integriere einen "Spaß-Twist" (z.B. mit Musik, als AMRAP, Rückwärtszählen).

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
      enum: ["fitness", "lernen", "achtsamkeit", "produktivitaet", "soziales", "kochen", "schule"],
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