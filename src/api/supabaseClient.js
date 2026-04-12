/**
 * SUPABASE CLIENT — Migrations-Template
 * ══════════════════════════════════════════════════════════════════════
 * SCHRITT 1: npm install @supabase/supabase-js
 * SCHRITT 2: Env-Variablen setzen:
 *   VITE_SUPABASE_URL=https://xxxx.supabase.co
 *   VITE_SUPABASE_ANON_KEY=eyJ...
 * SCHRITT 3: Den import-Kommentar unten entkommentieren
 * SCHRITT 4: In services/config.js setzen:
 *   AUTH_PROVIDER = "supabase"
 *   API_PROVIDER  = "custom"   (+ VITE_API_BASE_URL auf Supabase PostgREST URL)
 * ══════════════════════════════════════════════════════════════════════
 */

// import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL      = import.meta.env.VITE_SUPABASE_URL      || "";
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY || "";

function notConfigured() {
  throw new Error(
    "[Supabase] Nicht konfiguriert. Bitte VITE_SUPABASE_URL und " +
    "VITE_SUPABASE_ANON_KEY setzen und den Import in api/supabaseClient.js entkommentieren."
  );
}

// Wird durch echten Supabase-Client ersetzt sobald npm-Package installiert ist
// export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
export const supabase = new Proxy({}, {
  get: () => notConfigured,
  apply: () => notConfigured(),
});