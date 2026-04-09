/**
 * API CLIENT — ISOLATION POINT
 * ══════════════════════════════════════════════════════════════════════
 * Diese Datei ist der EINZIGE Ort, an dem Base44 SDK initialisiert wird.
 *
 * ALLE anderen services/ und lib/ Dateien dürfen NICHT direkt
 * base44Client.js importieren. Sie nutzen stattdessen:
 *   - services/db.js        → Datenbankzugriff
 *   - services/auth.js      → Authentifizierung
 *   - services/functions.js → Backend-Funktionen
 *   - services/ai.js        → KI-Aufrufe
 *
 * MIGRATION:
 *   Um Base44 zu ersetzen, reicht es:
 *   1. api/base44Client.js ersetzen durch eigenen HTTP-Client
 *   2. services/functions.js → FUNCTIONS_PROVIDER = "custom"
 *   3. services/db.js → API_PROVIDER = "custom"
 *   4. services/auth.js → AUTH_PROVIDER = "supabase" o.ä.
 *
 * Alle anderen Dateien bleiben UNVERÄNDERT.
 * ══════════════════════════════════════════════════════════════════════
 */

// Re-export base44 als interner Implementation-Detail
// Außerhalb von services/ darf dieses Modul NICHT direkt importiert werden
export { base44 } from './base44Client';