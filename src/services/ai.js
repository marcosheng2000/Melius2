/**
 * AI SERVICE
 * ══════════════════════════════════════════════════════════════════════
 * Abstraktionsschicht über KI / LLM-Aufrufe.
 *
 * AKTUELL: OpenAI GPT-4o-mini via Backend-Funktion (functions/aiInvoke.js)
 * → Kein Base44-interner LLM-Aufruf
 * → Vollständig unabhängig von Base44-KI
 *
 * MIGRATION → anderer Provider:
 *   Nur functions/aiInvoke.js ändern – dieser Service bleibt unverändert.
 *
 * FALLBACK:
 *   Falls OpenAI nicht verfügbar → result: null
 *   → questGenerator.js nutzt automatisch Template-Fallback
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
 * Passt die Schwierigkeit einer Quest an Nutzerfeedback an.
 * @param {"easier"|"harder"} direction
 * @param {object} userData
 * @returns {Promise<string|null>} - neuer Schwierigkeitsgrad
 */
export async function adjustDifficulty(direction, userData) {
  const prompt = `Nutzer möchte Quests ${direction === "easier" ? "leichter" : "schwerer"}.
Aktuelles Level: ${userData?.total_xp || 0} XP
Abschlussrate: ${userData?.completion_rate || "unbekannt"}

Empfehle einen Schwierigkeitsgrad: effortless | everyday | hard | unbreakable
Antworte NUR mit dem Schlüsselwort.`;

  return invokeLLM({ prompt });
}

/**
 * Personalisiert eine Quest für einen Nutzer.
 * Alias für generateQuestFromTemplate.
 */
export async function personalizeQuest(template, userProfile) {
  return generateQuestFromTemplate(template, userProfile);
}