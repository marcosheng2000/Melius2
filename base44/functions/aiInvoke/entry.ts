/**
 * AI INVOKE – Backend Function
 * ══════════════════════════════════════════════════════════════════════
 *
 * ARCHITEKTUR:
 *   Diese Funktion ist in zwei klare Schichten aufgeteilt:
 *
 *   1. BUSINESS-LOGIK (portierbar, framework-unabhängig)
 *      → callOpenAI()         – OpenAI-API-Aufruf
 *      → buildRequestBody()   – Request-Aufbau
 *      → parseResponse()      – Response-Verarbeitung
 *
 *   2. HOSTING-SCHICHT (Base44 / Deno-spezifisch)
 *      → Deno.serve()         – Deno Runtime (ersetzen bei Migration)
 *      → createClientFromRequest() – Base44 Auth (ersetzen)
 *      → Deno.env.get()       – Env-Variablen (in anderen Runtimes: process.env)
 *
 * MIGRATION → Node.js / Express / Lambda / Vercel:
 *   1. Business-Logik-Funktionen 1:1 übernehmen
 *   2. Deno.serve() → express.post('/aiInvoke', handler) oder Lambda-Handler
 *   3. createClientFromRequest(req) → eigene JWT-Middleware
 *   4. Deno.env.get("OPENAI_API_KEY") → process.env.OPENAI_API_KEY
 *
 * ══════════════════════════════════════════════════════════════════════
 */

// ── HOSTING-SCHICHT (Base44 / Deno-spezifisch) ────────────────────────────
import { createClientFromRequest } from 'npm:@base44/sdk@0.8.23';

// ── KONFIGURATION ─────────────────────────────────────────────────────────
// MIGRATION: Deno.env.get() → process.env oder secrets manager
const OPENAI_API_KEY = Deno.env.get("OPENAI_API_KEY");
const OPENAI_MODEL   = "gpt-4o-mini";

// ════════════════════════════════════════════════════════════════════════════
// BUSINESS-LOGIK – portierbar, framework-unabhängig
// Diese Funktionen können 1:1 in jedes andere Backend übernommen werden.
// ════════════════════════════════════════════════════════════════════════════

/**
 * Erstellt den OpenAI-Request-Body.
 * @param {string} prompt
 * @param {object|null} response_json_schema
 * @returns {object} OpenAI-kompatibler Request-Body
 */
function buildRequestBody(prompt, response_json_schema) {
  const messages = [
    {
      role: "system",
      content: "Du bist ein hilfreicher KI-Coach für die Melius Self-Improvement App. Antworte immer auf Deutsch.",
    },
    {
      role: "user",
      content: response_json_schema
        ? `${prompt}\n\nAntworte NUR mit einem validen JSON-Objekt gemäß diesem Schema: ${JSON.stringify(response_json_schema)}`
        : prompt,
    },
  ];

  const body = {
    model: OPENAI_MODEL,
    messages,
    temperature: 0.7,
  };

  if (response_json_schema) {
    body.response_format = { type: "json_object" };
  }

  return body;
}

/**
 * Ruft die OpenAI API auf.
 * @param {object} requestBody - buildRequestBody() Ergebnis
 * @param {string} apiKey
 * @returns {Promise<string|null>} - Rohtext der Antwort
 */
async function callOpenAI(requestBody, apiKey) {
  const res = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify(requestBody),
  });

  if (!res.ok) {
    const err = await res.text();
    console.error("[aiInvoke] OpenAI error:", err);
    return null;
  }

  const data = await res.json();
  return data.choices?.[0]?.message?.content || null;
}

/**
 * Verarbeitet die OpenAI-Antwort.
 * Falls JSON-Schema angegeben → parsen, sonst Rohtext zurückgeben.
 * @param {string|null} content
 * @param {object|null} response_json_schema
 * @returns {string|object|null}
 */
function parseResponse(content, response_json_schema) {
  if (!content) return null;
  if (!response_json_schema) return content;
  try {
    return JSON.parse(content);
  } catch {
    return null;
  }
}

// ════════════════════════════════════════════════════════════════════════════
// HOSTING-SCHICHT – Deno / Base44 spezifisch
// MIGRATION: Diesen Block durch Express/Lambda/etc. Handler ersetzen.
// ════════════════════════════════════════════════════════════════════════════

Deno.serve(async (req) => {
  try {
    // AUTH – Base44-spezifisch
    // MIGRATION: durch eigene JWT-Middleware ersetzen
    //   z.B. const user = verifyJwt(req.headers.get("Authorization"));
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { prompt, response_json_schema } = await req.json();

    if (!prompt) {
      return Response.json({ error: "prompt is required" }, { status: 400 });
    }

    // Fallback wenn kein API-Key gesetzt
    if (!OPENAI_API_KEY) {
      return Response.json({ result: null }, { status: 200 });
    }

    // ── BUSINESS-LOGIK aufrufen ────────────────────────────────────────────
    const requestBody = buildRequestBody(prompt, response_json_schema);
    const rawContent  = await callOpenAI(requestBody, OPENAI_API_KEY);
    const result      = parseResponse(rawContent, response_json_schema);
    // ── Ende Business-Logik ───────────────────────────────────────────────

    return Response.json({ result });

  } catch (error) {
    console.error("[aiInvoke] Error:", error.message);
    return Response.json({ result: null }, { status: 200 });
  }
});