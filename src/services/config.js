/**
 * MELIUS – ZENTRALE KONFIGURATIONS-DATEI
 * ══════════════════════════════════════════════════════════════════════
 *
 * Hier wird gesteuert, welche Backend-Provider aktiv sind.
 * Für die Migration einfach die jeweilige Variable anpassen –
 * der Rest der App muss NICHT verändert werden.
 *
 * ══════════════════════════════════════════════════════════════════════
 * MIGRATION CHECKLISTE
 * ══════════════════════════════════════════════════════════════════════
 *
 * SCHRITT 1 – Eigenes Backend aufsetzen:
 *   Setze API_PROVIDER = "custom"
 *   Setze API_BASE_URL  auf deine Backend-URL
 *   Implementiere die REST-Endpunkte in deinem Backend
 *   (Endpunkte-Konvention: siehe services/db.js)
 *
 * SCHRITT 2 – Gemini AI aktivieren:
 *   Setze AI_PROVIDER = "gemini"
 *   Setze GEMINI_API_KEY (als Env-Variable in deinem Backend)
 *   Das Frontend ruft dann deinen eigenen /ai/invoke Endpunkt auf
 *
 * SCHRITT 3 – Auth migrieren:
 *   Setze AUTH_PROVIDER = "supabase" | "firebase" | "custom"
 *   Implementiere die Methoden in services/auth.js
 *
 * ══════════════════════════════════════════════════════════════════════
 */

// ── DATENBANK / API ────────────────────────────────────────────────────────
// "base44"  → Aktuell aktiv (Base44 Entities)
// "custom"  → Eigenes REST-Backend (API_BASE_URL muss gesetzt sein)
export const API_PROVIDER = "base44";

// Wird genutzt wenn API_PROVIDER = "custom"
// z.B. "https://api.melius-app.de/v1"
export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "";

// Auth-Token Header-Name für custom Backend
export const API_AUTH_HEADER = "Authorization";

// ── AUTHENTICATION ─────────────────────────────────────────────────────────
// "base44"   → Aktuell aktiv
// "supabase" → Supabase Auth
// "firebase" → Firebase Auth
// "custom"   → Eigenes JWT-System
export const AUTH_PROVIDER = "base44";

// ── AI / LLM ───────────────────────────────────────────────────────────────
// "base44"   → Aktuell aktiv (Base44 InvokeLLM)
// "gemini"   → Google Gemini (direkt oder via eigenem Backend-Endpunkt)
// "openai"   → OpenAI GPT
// "custom"   → Eigener Endpunkt
export const AI_PROVIDER = "base44";

// Gemini-Modell (wird genutzt wenn AI_PROVIDER = "gemini")
export const GEMINI_MODEL = "gemini-2.0-flash";

// Endpunkt für eigenen AI-Proxy (wenn AI_PROVIDER = "gemini" oder "custom")
// z.B. "https://api.melius-app.de/v1/ai/invoke"
export const AI_ENDPOINT = import.meta.env.VITE_AI_ENDPOINT || "";