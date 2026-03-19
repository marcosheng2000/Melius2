/**
 * AI SERVICE
 * ══════════════════════════════════════════════════════════════════════
 * Abstraktionsschicht über KI / LLM-Aufrufe.
 *
 * AKTUELL:  Base44 InvokeLLM (Standardmodell)
 *
 * MIGRATION → Gemini AI:
 *   1. Setze AI_PROVIDER = "gemini" in services/config.js
 *   2. Setze VITE_AI_ENDPOINT auf deinen Backend-Proxy
 *      (Das Frontend schickt den Prompt an deinen Server,
 *       dein Server ruft Gemini auf und gibt die Antwort zurück)
 *   3. Keine weiteren Änderungen nötig
 *
 * Dein Backend-Endpunkt erwartet:
 *   POST /ai/invoke
 *   Body: { prompt: string, response_json_schema?: object, web_search?: boolean }
 *   Response: { result: string | object }
 *
 * MIGRATION → OpenAI / Anthropic / eigene API:
 *   Setze AI_PROVIDER = "openai" | "custom"
 *   Setze VITE_AI_ENDPOINT auf deinen Proxy-Endpunkt
 * ══════════════════════════════════════════════════════════════════════
 */

import { base44 } from "@/api/base44Client";
import { AI_PROVIDER, AI_ENDPOINT, GEMINI_MODEL } from "./config";

/**
 * Universeller LLM-Aufruf.
 * @param {object} params
 * @param {string}  params.prompt
 * @param {object}  [params.responseJsonSchema] - JSON Schema für strukturierte Ausgabe
 * @param {boolean} [params.webSearch]          - Internetzugang aktivieren
 * @returns {Promise<string|object>}
 */
export async function invokeLLM({ prompt, responseJsonSchema = null, webSearch = false }) {
  switch (AI_PROVIDER) {

    // ── Gemini / Custom Backend-Proxy ──────────────────────────────────
    case "gemini":
    case "openai":
    case "custom": {
      if (!AI_ENDPOINT) {
        console.error("[AI] AI_ENDPOINT nicht gesetzt. Fallback auf Base44.");
        return _base44LLM({ prompt, responseJsonSchema, webSearch });
      }
      const res = await fetch(AI_ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt,
          response_json_schema: responseJsonSchema,
          web_search: webSearch,
          model: AI_PROVIDER === "gemini" ? GEMINI_MODEL : undefined,
        }),
      });
      if (!res.ok) throw new Error(`[AI] Fehler vom AI-Endpunkt: ${res.status}`);
      const data = await res.json();
      // Erwartet: { result: string | object }
      return data.result;
    }

    // ── Base44 (Standard) ──────────────────────────────────────────────
    case "base44":
    default:
      return _base44LLM({ prompt, responseJsonSchema, webSearch });
  }
}

function _base44LLM({ prompt, responseJsonSchema, webSearch }) {
  return base44.integrations.Core.InvokeLLM({
    prompt,
    response_json_schema: responseJsonSchema,
    add_context_from_internet: webSearch,
  });
}

/**
 * Datei-Upload.
 * @param {File} file
 * @returns {Promise<{ file_url: string }>}
 *
 * MIGRATION: Ersetze durch eigenen Upload-Endpunkt / S3 / Supabase Storage.
 */
export async function uploadFile(file) {
  // TODO (Migration): return fetch(`${API_BASE_URL}/upload`, { method: "POST", body: formData })
  return base44.integrations.Core.UploadFile({ file });
}

/**
 * E-Mail versenden.
 *
 * MIGRATION: Ersetze durch Resend / SendGrid / eigene SMTP-API.
 */
export async function sendEmail({ to, subject, body }) {
  // TODO (Migration): return fetch(`${API_BASE_URL}/email/send`, { ... })
  return base44.integrations.Core.SendEmail({ to, subject, body });
}