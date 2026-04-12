/**
 * BACKEND FUNCTIONS SERVICE
 * ══════════════════════════════════════════════════════════════════════
 * EINZIGER Einstiegspunkt für alle Backend-Funktionsaufrufe.
 *
 * AKTUELL:   Base44 Functions (Deno, gehostet auf Base44)
 *
 * MIGRATION → Eigene serverless Funktionen (Vercel / Lambda / etc.):
 *   1. Setze VITE_FUNCTIONS_PROVIDER = "custom"
 *   2. Setze VITE_FUNCTIONS_BASE_URL auf deinen API-Server
 *   3. Dein Server muss POST /{functionName} entgegennehmen
 *      mit JSON-Body und JSON-Response zurückgeben
 * ══════════════════════════════════════════════════════════════════════
 */

import { base44 } from "@/api/base44Client";
import { request } from "@/api/httpClient";

const FUNCTIONS_PROVIDER = import.meta.env.VITE_FUNCTIONS_PROVIDER || "base44";

// ── Custom REST-Adapter ────────────────────────────────────────────────────
async function invokeCustom(name, payload) {
  return request(`/${name}`, { method: "POST", body: JSON.stringify(payload) });
}

// ── Base44-Adapter ─────────────────────────────────────────────────────────
async function invokeBase44(name, payload) {
  const response = await base44.functions.invoke(name, payload);
  return response.data;
}

// ── Öffentliche API ────────────────────────────────────────────────────────
export async function invoke(name, payload = {}) {
  if (FUNCTIONS_PROVIDER === "custom") {
    return invokeCustom(name, payload);
  }
  return invokeBase44(name, payload);
}

/**
 * AUTOMATION-KATALOG
 * ══════════════════════════════════════════════════════════════════════
 * MIGRATION: Jeden Eintrag in einen echten Cron-Job / Scheduler überführen.
 *
 * │ AUTOMATION 1 – Tägliche Quest-Generierung   │ Cron: 00:00 UTC
 * │ AUTOMATION 2 – Streak-Prüfung               │ Cron: 02:00 UTC
 * │ AUTOMATION 3 – Wochenziel-Reset             │ Cron: Montag 00:00 UTC
 * │ AUTOMATION 4 – Event-Vorbereitungsplan      │ Entity-Trigger: CalendarGoal.create
 * │ AUTOMATION 5 – Tägliche DailyChallenge      │ Cron: 01:00 UTC
 * │ AUTOMATION 6 – Seltene Bonus-Events         │ Zufällig ~1×/Woche
 * ══════════════════════════════════════════════════════════════════════
 */
export const AUTOMATIONS_CATALOG = {
  dailyQuestGeneration:    { trigger: "cron:00:00",           endpoint: "POST /functions/generateDailyQuests" },
  streakCheck:             { trigger: "cron:02:00",           endpoint: "POST /functions/checkStreaks" },
  weeklyGoalReset:         { trigger: "cron:monday:00:00",    endpoint: "POST /functions/resetWeeklyGoals" },
  eventPrepPlanActivation: { trigger: "entity:CalendarGoal",  endpoint: "POST /functions/createEventPrepPlan" },
  dailyChallengeGeneration:{ trigger: "cron:01:00",           endpoint: "POST /functions/generateDailyChallenges" },
  rareBonusEvents:         { trigger: "scheduled:random",     endpoint: "POST /functions/rareBonusEvents" },
};