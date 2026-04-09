/**
 * AI SERVICE
 * ══════════════════════════════════════════════════════════════════════
 * EINZIGER Einstiegspunkt für alle KI-Aufrufe in der App.
 *
 * Provider: OpenAI GPT-4o-mini via functions/aiInvoke.js (serverseitig)
 * → Kein Base44-internes LLM (kein Core.InvokeLLM)
 * → API-Key nur serverseitig (Deno environment secret)
 * → Alle Calls laufen über Backend-Funktion
 *
 * FALLBACK: Wenn OpenAI nicht verfügbar → regelbasierter Fallback
 * MIGRATION: Nur functions/aiInvoke.js austauschen – dieser Service bleibt.
 * ══════════════════════════════════════════════════════════════════════
 */

import { base44 } from "@/api/base44Client";

/**
 * Universeller LLM-Aufruf via eigene Backend-Funktion.
 * @param {object} params
 * @param {string}  params.prompt
 * @param {object}  [params.responseJsonSchema] - JSON Schema für strukturierte Ausgabe
 * @returns {Promise<string|object|null>}
 */
export async function invokeLLM({ prompt, responseJsonSchema = null }) {
  try {
    const response = await base44.functions.invoke("aiInvoke", {
      prompt,
      response_json_schema: responseJsonSchema || undefined,
    });
    return response.data?.result ?? null;
  } catch (err) {
    console.warn("[AI] Aufruf fehlgeschlagen, Fallback aktiv:", err?.message);
    return null;
  }
}

/**
 * Generiert eine Quest aus einem Template + Nutzerprofil.
 * @param {object} template  - Quest-Template mit title, description
 * @param {object} userData  - Nutzerprofil (goals, interests, personal_text, etc.)
 * @returns {Promise<{title, description, duration_minutes, coin_reward, xp_reward}|null>}
 */
export async function generateQuestFromTemplate(template, userData) {
  const prompt = `Du bist ein persönlicher Coach in der Melius App.
Personalisiere diese Quest für den Nutzer:

Template: "${template.title}" – ${template.description}
Nutzerziele: ${userData?.personal_text || "nicht angegeben"}
Interessen: ${JSON.stringify(userData?.interests || {})}
Schwierigkeit: ${userData?.difficulty || "mittel"}

Passe Titel und Beschreibung konkret an den Nutzer an. Antworte NUR mit JSON.`;

  return invokeLLM({
    prompt,
    responseJsonSchema: {
      type: "object",
      properties: {
        title: { type: "string" },
        description: { type: "string" },
        duration_minutes: { type: "number" },
        coin_reward: { type: "number" },
        xp_reward: { type: "number" },
      },
      required: ["title", "description", "duration_minutes"],
    },
  });
}

/**
 * Analysiert Nutzer-Freitext aus dem Onboarding / Profil.
 * Erkennt Ziele, Kategorien, Schmerzpunkte und Empfehlungen.
 *
 * @param {string} text         – Freitext des Nutzers
 * @param {string[]} categories – gewählte Kategorien
 * @returns {Promise<object>}   – { summary, focus_areas, pain_points, motivation_type, recommendations }
 */
export async function analyzeImprovementDirection(text, categories = []) {
  if (!text?.trim()) return _fallbackImprovementAnalysis(text, categories);

  const result = await invokeLLM({
    prompt: `Analysiere die persönlichen Ziele und Herausforderungen dieses Nutzers für eine Self-Improvement App.

Nutzereingabe: "${text}"
Gewählte Kategorien: ${categories.join(", ") || "keine"}

Erkenne:
- Welche Hauptziele hat der Nutzer?
- Welche Kategorien sind besonders relevant?
- Welche Hindernisse oder Schmerzpunkte werden genannt?
- Welche Art von Quests wäre besonders passend?

Antworte auf Deutsch mit strukturierten Daten.`,
    responseJsonSchema: {
      type: "object",
      properties: {
        summary: { type: "string", description: "2-3 Sätze: Kernziele des Nutzers" },
        focus_areas: { type: "array", items: { type: "string" }, description: "Relevante Kategorien" },
        pain_points: { type: "array", items: { type: "string" }, description: "Genannte Hindernisse" },
        motivation_type: { type: "string", description: "intrinsisch / extrinsisch / mixed" },
        recommendations: { type: "array", items: { type: "string" }, description: "Empfohlene Quest-Arten" },
      },
      required: ["summary", "focus_areas", "motivation_type"],
    },
  });

  return result || _fallbackImprovementAnalysis(text, categories);
}

/**
 * Analysiert Nutzerfeedback nach Abschluss einer Quest.
 * Gibt strukturierte Anpassungsempfehlungen zurück.
 *
 * @param {string} feedbackText  – freier Feedback-Text
 * @param {object} questContext  – { title, category, difficulty, duration_minutes }
 * @returns {Promise<object>}    – { difficulty_adjustment, sentiment, preferences, summary }
 */
export async function analyzeUserFeedback(feedbackText, questContext = {}) {
  if (!feedbackText?.trim()) return _fallbackFeedbackAnalysis(feedbackText);

  const result = await invokeLLM({
    prompt: `Analysiere das Feedback eines Nutzers nach einer Self-Improvement Quest.

Feedback: "${feedbackText}"
Quest: "${questContext.title || "unbekannt"}" (${questContext.category || ""}, ${questContext.difficulty || ""}, ${questContext.duration_minutes || "?"}min)

Bestimme:
- War die Quest zu leicht, zu schwer oder passend?
- Hat der Nutzer die Quest gemocht?
- Wie sollte die Schwierigkeit angepasst werden? (-2 bis +2)
- Welche Muster zeigt das Feedback?`,
    responseJsonSchema: {
      type: "object",
      properties: {
        difficulty_adjustment: { type: "number", description: "-2 = viel leichter, 0 = gleich, +2 = viel schwerer" },
        sentiment: { type: "string", description: "positive / negative / neutral" },
        perceived_difficulty: { type: "string", description: "zu_leicht / genau_richtig / zu_schwer" },
        likes_quest_type: { type: "boolean" },
        summary: { type: "string", description: "1 Satz Zusammenfassung" },
      },
      required: ["difficulty_adjustment", "sentiment", "perceived_difficulty", "likes_quest_type"],
    },
  });

  return result || _fallbackFeedbackAnalysis(feedbackText);
}

/**
 * Analysiert ein neues Kalender-Ereignis des Nutzers.
 * Klassifiziert, schlägt Vorbereitungsdauer vor und empfiehlt Quests.
 *
 * @param {object} eventInput – { title, description, type, date }
 * @param {object} userProfile
 * @returns {Promise<object>} – { event_type, importance, prep_days, categories, quest_suggestions, summary }
 */
export async function analyzeCalendarEvent(eventInput, userProfile = {}) {
  if (!eventInput?.title?.trim()) return _fallbackEventAnalysis(eventInput);

  const daysUntil = eventInput.date
    ? Math.max(0, Math.round((new Date(eventInput.date) - new Date()) / 86400000))
    : null;

  const result = await invokeLLM({
    prompt: `Analysiere dieses bevorstehende Ereignis eines Nutzers in einer Self-Improvement App.

Ereignis: "${eventInput.title}" (Typ: ${eventInput.type || "unbekannt"})
Beschreibung: "${eventInput.description || "keine"}"
${daysUntil !== null ? `Tage bis zum Ereignis: ${daysUntil}` : ""}
Nutzerkategorien: ${userProfile.goals?.join(", ") || "allgemein"}

Bestimme:
- Um welche Art von Ereignis handelt es sich?
- Wie wichtig ist es (1=niedrig, 3=hoch)?
- Wie viele Vorbereitungstage sind sinnvoll?
- Welche Kategorien sind für die Vorbereitung relevant?
- Welche Arten von Quests wären zur Vorbereitung geeignet?`,
    responseJsonSchema: {
      type: "object",
      properties: {
        event_type: { type: "string", description: "pruefung / praesentation / sportevent / reise / persoenliches_ziel / sonstiges" },
        importance: { type: "number", description: "1 = niedrig, 2 = mittel, 3 = hoch" },
        prep_days: { type: "number", description: "Empfohlene Vorbereitungstage" },
        categories: { type: "array", items: { type: "string" }, description: "Relevante Kategorien" },
        quest_suggestions: { type: "array", items: { type: "string" }, description: "Empfohlene Quest-Typen" },
        summary: { type: "string", description: "1-2 Sätze Einschätzung" },
      },
      required: ["event_type", "importance", "prep_days", "categories"],
    },
  });

  return result || _fallbackEventAnalysis(eventInput);
}

// ── FALLBACK-LOGIK (regelbasiert, kein KI-Aufruf) ─────────────────────────

function _fallbackImprovementAnalysis(text, categories) {
  const lower = (text || "").toLowerCase();
  const detected = [];
  if (/sport|fitness|laufen|gym|training/.test(lower))     detected.push("fitness");
  if (/lern|schul|studier|prüfung|buch/.test(lower))       detected.push("lernen");
  if (/stress|pause|atem|medit|ruhig/.test(lower))         detected.push("achtsamkeit");
  if (/prokrastin|aufgab|arbeit|fokus|produktiv/.test(lower)) detected.push("produktivitaet");
  if (/ess|ernähr|gemüse|zucker|gewicht/.test(lower))      detected.push("ernaehrung");
  if (/schlaf|müde|ausgeruht/.test(lower))                 detected.push("schlaf");

  return {
    summary: "Deine Ziele wurden gespeichert und fließen in die Quest-Auswahl ein.",
    focus_areas: detected.length > 0 ? detected : categories,
    pain_points: [],
    motivation_type: "mixed",
    recommendations: ["kurze_aufgaben", "aufbauende_schwierigkeit"],
    analysis_mode: "fallback",
  };
}

function _fallbackFeedbackAnalysis(text) {
  const lower = (text || "").toLowerCase();
  let difficulty_adjustment = 0;
  let perceived_difficulty = "genau_richtig";
  let sentiment = "neutral";

  if (/zu leicht|einfach|langweilig|mehr|leicht/.test(lower)) {
    difficulty_adjustment = 1; perceived_difficulty = "zu_leicht";
  } else if (/zu schwer|schwierig|geschafft nicht|unmöglich|überfordert/.test(lower)) {
    difficulty_adjustment = -1; perceived_difficulty = "zu_schwer";
  }
  if (/toll|super|klasse|top|motiviert|gerne|mag/.test(lower)) sentiment = "positive";
  if (/langweilig|nervt|mag nicht|schlecht/.test(lower)) sentiment = "negative";

  return {
    difficulty_adjustment,
    sentiment,
    perceived_difficulty,
    likes_quest_type: sentiment === "positive",
    summary: "Feedback gespeichert.",
    analysis_mode: "fallback",
  };
}

function _fallbackEventAnalysis(eventInput) {
  const title = (eventInput?.title || "").toLowerCase();
  const type = eventInput?.type || "sonstiges";

  const prepMap = {
    pruefung: 7, praesentation: 5, sportevent: 7,
    training: 3, reise: 3, event: 2, sonstiges: 3,
  };
  const catMap = {
    pruefung: ["lernen", "schule", "produktivitaet"],
    praesentation: ["lernen", "produktivitaet", "soziales"],
    sportevent: ["fitness", "ernaehrung", "schlaf"],
    reise: ["produktivitaet", "achtsamkeit"],
    sonstiges: ["produktivitaet"],
  };

  return {
    event_type: type,
    importance: type === "pruefung" || type === "praesentation" ? 3 : 2,
    prep_days: prepMap[type] || 3,
    categories: catMap[type] || ["produktivitaet"],
    quest_suggestions: ["fokus_session", "wiederholung"],
    summary: `Ereignis "${eventInput?.title}" wurde erkannt. Vorbereitungsplan empfohlen.`,
    analysis_mode: "fallback",
  };
}

/**
 * Personalisiert eine Quest für einen Nutzer.
 * Alias für generateQuestFromTemplate.
 */
export async function personalizeQuest(template, userProfile) {
  return generateQuestFromTemplate(template, userProfile);
}