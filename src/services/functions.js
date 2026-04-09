/**
 * BACKEND FUNCTIONS SERVICE
 * ══════════════════════════════════════════════════════════════════════
 * EINZIGER Einstiegspunkt für alle Backend-Funktionsaufrufe.
 *
 * AKTUELL:   Base44 Functions (Deno, gehostet auf Base44)
 *
 * MIGRATION → Eigene serverless Funktionen (Vercel / Lambda / etc.):
 *   1. Setze FUNCTIONS_PROVIDER = "custom"
 *   2. Setze VITE_FUNCTIONS_BASE_URL auf deinen API-Server
 *   3. Dein Server muss POST /{functionName} entgegennehmen
 *      mit JSON-Body und JSON-Response zurückgeben
 *
 * ══════════════════════════════════════════════════════════════════════
 * BASE44-ABHÄNGIGKEIT:
 *   base44.functions.invoke() ist Base44-spezifisch.
 *   Bei Migration: durch fetch() gegen eigenen Endpunkt ersetzen.
 * ══════════════════════════════════════════════════════════════════════
 */

import { base44 } from "@/api/base44Client";

// ── Konfiguration ──────────────────────────────────────────────────────────
const FUNCTIONS_PROVIDER = import.meta.env.VITE_FUNCTIONS_PROVIDER || "base44";
const FUNCTIONS_BASE_URL  = import.meta.env.VITE_FUNCTIONS_BASE_URL || "";

// ── Custom REST-Adapter ────────────────────────────────────────────────────
// Für den Fall, dass Funktionen auf eigenem Server laufen.
// POST /{name}  mit JSON-Body → JSON-Response
async function invokeCustom(name, payload) {
  const token = localStorage.getItem("melius_token");
  const res = await fetch(`${FUNCTIONS_BASE_URL}/${name}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error(`Function ${name} returned ${res.status}`);
  return res.json();
}

// ── Base44-Adapter ─────────────────────────────────────────────────────────
async function invokeBase44(name, payload) {
  const response = await base44.functions.invoke(name, payload);
  return response.data;
}

// ── Öffentliche API ────────────────────────────────────────────────────────

/**
 * Ruft eine Backend-Funktion auf.
 * @param {string} name     - Funktionsname (z.B. "aiInvoke")
 * @param {object} payload  - Parameter
 * @returns {Promise<any>}  - Rückgabe der Funktion
 */
export async function invoke(name, payload = {}) {
  if (FUNCTIONS_PROVIDER === "custom") {
    return invokeCustom(name, payload);
  }
  return invokeBase44(name, payload);
}

/**
 * AUTOMATION-KATALOG
 * ══════════════════════════════════════════════════════════════════════
 * Alle automatisierten Hintergrund-Aufgaben der App.
 * Aktuell läuft das über das Base44 Dashboard.
 *
 * MIGRATION: Jeden Eintrag in einen echten Cron-Job / Scheduler überführen.
 *
 * ┌─────────────────────────────────────────────────────────────────────────┐
 * │ AUTOMATION 1 – Tägliche Quest-Generierung                               │
 * │   Trigger:    Täglich um 00:00 UTC                                      │
 * │   Funktion:   Für jeden Nutzer Quests des Tages generieren              │
 * │   Daten:      UserProfile (goals, difficulty, daily_minutes)            │
 * │   Ergebnis:   Quest-Records für den Tag werden angelegt                 │
 * │   Migration:  Cron → POST /functions/generateDailyQuests                │
 * ├─────────────────────────────────────────────────────────────────────────┤
 * │ AUTOMATION 2 – Streak-Prüfung                                           │
 * │   Trigger:    Täglich um 02:00 UTC (nach Mitternacht)                   │
 * │   Funktion:   Prüft ob last_completed_date = gestern                    │
 * │               Setzt current_streak = 0 wenn kein Abschluss             │
 * │   Daten:      UserProfile (current_streak, last_completed_date)         │
 * │   Ergebnis:   Streak wird auf 0 gesetzt oder Streak Shield verbraucht   │
 * │   Migration:  Cron → POST /functions/checkStreaks                        │
 * ├─────────────────────────────────────────────────────────────────────────┤
 * │ AUTOMATION 3 – Wochenziel-Reset                                         │
 * │   Trigger:    Montags um 00:00 UTC                                      │
 * │   Funktion:   Wochenziele aus Vorwoche auf "failed" setzen              │
 * │               Neue Wochenziele anlegen                                  │
 * │   Daten:      WeeklyGoal (week, status, progress, target)               │
 * │   Ergebnis:   Neue WeeklyGoal-Records für aktuelle KW                   │
 * │   Migration:  Cron → POST /functions/resetWeeklyGoals                   │
 * ├─────────────────────────────────────────────────────────────────────────┤
 * │ AUTOMATION 4 – Event-Vorbereitungsplan aktivieren                       │
 * │   Trigger:    Entity-Trigger: CalendarGoal.create / update              │
 * │   Funktion:   Wenn has_prep_plan=true → EventPrepPlan anlegen           │
 * │               Quest-Plan für Vorbereitungstage generieren               │
 * │   Daten:      CalendarGoal, UserProfile                                 │
 * │   Ergebnis:   EventPrepPlan-Record + geplante Quests                    │
 * │   Migration:  Webhook → POST /functions/createEventPrepPlan             │
 * ├─────────────────────────────────────────────────────────────────────────┤
 * │ AUTOMATION 5 – Tägliche DailyChallenge generieren                      │
 * │   Trigger:    Täglich um 01:00 UTC                                      │
 * │   Funktion:   Zufälligen ChallengeTemplate wählen + Coach-Note via KI  │
 * │   Daten:      UserProfile, ChallengeTemplate                            │
 * │   Ergebnis:   DailyChallenge-Record für jeden Nutzer                    │
 * │   Migration:  Cron → POST /functions/generateDailyChallenges            │
 * ├─────────────────────────────────────────────────────────────────────────┤
 * │ AUTOMATION 6 – Seltene Bonus-Events                                     │
 * │   Trigger:    Zufällig (ca. 1× pro Woche pro Nutzer)                   │
 * │   Funktion:   Seltene Achievement oder Coin-Bonus vergeben              │
 * │   Daten:      UserProfile, Achievement, Transaction                     │
 * │   Ergebnis:   Bonus-Transaktion, Achievement-Unlock                     │
 * │   Migration:  Probability-Queue oder Cron mit Zufallslogik             │
 * └─────────────────────────────────────────────────────────────────────────┘
 */
export const AUTOMATIONS_CATALOG = {
  dailyQuestGeneration:    { trigger: "cron:00:00", provider: "base44_dashboard" },
  streakCheck:             { trigger: "cron:02:00", provider: "base44_dashboard" },
  weeklyGoalReset:         { trigger: "cron:monday:00:00", provider: "base44_dashboard" },
  eventPrepPlanActivation: { trigger: "entity:CalendarGoal:create", provider: "base44_dashboard" },
  dailyChallengeGeneration:{ trigger: "cron:01:00", provider: "base44_dashboard" },
  rareBonusEvents:         { trigger: "scheduled:random", provider: "base44_dashboard" },
};