/**
 * HTTP CLIENT — Generischer REST-Client für eigenes Backend
 * ══════════════════════════════════════════════════════════════════════
 * Wird genutzt wenn API_PROVIDER = "custom" oder FUNCTIONS_PROVIDER = "custom"
 *
 * MIGRATION: getToken() anpassen je nach Auth-Provider:
 *   localStorage.getItem("melius_token")                               → Custom JWT
 *   (await supabase.auth.getSession()).data.session?.access_token      → Supabase
 * ══════════════════════════════════════════════════════════════════════
 */

const BASE_URL = import.meta.env.VITE_API_BASE_URL || "";

// ── Token-Quelle ─────────────────────────────────────────────────────────────
// TODO (Migration): Hier den Token aus deinem Auth-Store holen
export function getToken() {
  return localStorage.getItem("melius_token") || null;
}

// ── Basis-Request ─────────────────────────────────────────────────────────────
export async function request(path, options = {}) {
  const token = getToken();
  const res = await fetch(`${BASE_URL}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {}),
    },
  });

  if (!res.ok) {
    const text = await res.text().catch(() => res.statusText);
    throw new Error(`[HTTP ${res.status}] ${path}: ${text}`);
  }

  if (res.status === 204) return null;
  return res.json();
}

// ── Shorthand-Methoden ────────────────────────────────────────────────────────
export const http = {
  get:    (path)       => request(path),
  post:   (path, body) => request(path, { method: "POST",   body: JSON.stringify(body) }),
  patch:  (path, body) => request(path, { method: "PATCH",  body: JSON.stringify(body) }),
  delete: (path)       => request(path, { method: "DELETE" }),
};

export default http;