/**
 * AUTH SERVICE
 * ══════════════════════════════════════════════════════════════════════
 * Abstraktionsschicht über den Auth-Provider.
 *
 * AKTUELL:  Base44 Auth
 *
 * MIGRATION → Supabase / Firebase / eigenes JWT:
 *   1. Setze AUTH_PROVIDER = "supabase" | "firebase" | "custom" in config.js
 *   2. Implementiere die Methoden im jeweiligen Block unten
 *   3. Keine weiteren Änderungen im Rest der App nötig
 *
 * User-Objekt (einheitliches Shape):
 *   { id, email, full_name, role, ...customFields }
 * ══════════════════════════════════════════════════════════════════════
 */

import { base44 } from "@/api/base44Client";
import { supabase } from "@/api/supabaseClient";
import { AUTH_PROVIDER } from "./config";

// ── Supabase Stub ──────────────────────────────────────────────────────────
// import { supabase } from "@/api/supabaseClient";  // TODO: anlegen bei Migration
const supabaseAuth = {
  me: async () => {
    const { data: { user } } = await supabase.auth.getUser();
    return { id: user.id, email: user.email, full_name: user.user_metadata?.full_name, role: user.user_metadata?.role || "user" };
  },
  isAuthenticated: async () => { const { data: { session } } = await supabase.auth.getSession(); return !!session; },
  updateMe: async (data) => supabase.auth.updateUser({ data }),
  logout: async (redirectUrl) => { await supabase.auth.signOut(); if (redirectUrl) window.location.href = redirectUrl; },
  redirectToLogin: (nextUrl) => { window.location.href = `/login?next=${encodeURIComponent(nextUrl || "")}`; },
};

// ── Firebase Stub ──────────────────────────────────────────────────────────
// import { auth as firebaseAuth } from "@/api/firebaseClient";  // TODO: anlegen
const firebaseAuth = null; // Platzhalter — bei Migration durch echten Firebase-Client ersetzen
const firebaseAuthAdapter = {
  me: async () => {
    if (!firebaseAuth) throw new Error("Firebase nicht konfiguriert");
    const user = firebaseAuth.currentUser;
    return { id: user.uid, email: user.email, full_name: user.displayName, role: "user" };
  },
  isAuthenticated: async () => !!(firebaseAuth && firebaseAuth.currentUser),
  updateMe: async (data) => { if (!firebaseAuth) throw new Error("Firebase nicht konfiguriert"); return firebaseAuth.currentUser.updateProfile(data); },
  logout: async (redirectUrl) => { if (!firebaseAuth) throw new Error("Firebase nicht konfiguriert"); await firebaseAuth.signOut(); if (redirectUrl) window.location.href = redirectUrl; },
  redirectToLogin: (nextUrl) => { window.location.href = `/login?next=${encodeURIComponent(nextUrl || "")}`; },
};

// ── Custom JWT Stub ────────────────────────────────────────────────────────
const customAuth = {
  me: async () => {
    const token = localStorage.getItem("melius_token");
    const res = await fetch(`${import.meta.env.VITE_API_BASE_URL}/auth/me`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    return res.json(); // { id, email, full_name, role }
  },
  isAuthenticated: async () => !!localStorage.getItem("melius_token"),
  updateMe: async (data) => {
    const token = localStorage.getItem("melius_token");
    await fetch(`${import.meta.env.VITE_API_BASE_URL}/auth/me`, {
      method: "PATCH",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
  },
  logout: (redirectUrl) => {
    localStorage.removeItem("melius_token");
    window.location.href = redirectUrl || "/";
  },
  redirectToLogin: (nextUrl) => {
    window.location.href = `/login?next=${encodeURIComponent(nextUrl || "")}`;
  },
};

// ── Base44 (aktiv) ─────────────────────────────────────────────────────────
const base44Auth = {
  me:              ()            => base44.auth.me(),
  isAuthenticated: ()            => base44.auth.isAuthenticated(),
  updateMe:        (data)        => base44.auth.updateMe(data),
  logout:          (redirectUrl) => base44.auth.logout(redirectUrl),
  redirectToLogin: (nextUrl)     => base44.auth.redirectToLogin(nextUrl),
};

// ── Aktiver Auth-Provider ──────────────────────────────────────────────────
const providers = {
  base44:   base44Auth,
  supabase: supabaseAuth,
  firebase: firebaseAuthAdapter,
  custom:   customAuth,
};

const auth = providers[AUTH_PROVIDER] || base44Auth;

export default auth;