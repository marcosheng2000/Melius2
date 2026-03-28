/**
 * EMAIL SERVICE
 * ══════════════════════════════════════════════════════════════════════
 * Abstraktionsschicht über E-Mail-Versand.
 *
 * AKTUELL:  Base44 Core.SendEmail
 *
 * MIGRATION → Resend / SendGrid / eigene SMTP-API:
 *   1. Setze EMAIL_PROVIDER = "resend" | "sendgrid" | "custom" in config.js
 *   2. Setze VITE_EMAIL_ENDPOINT auf deinen Backend-Endpunkt
 *   3. Keine weiteren Änderungen im Rest der App nötig
 *
 * Dein Endpunkt erwartet:
 *   POST /email/send
 *   Body: { to, subject, body }
 * ══════════════════════════════════════════════════════════════════════
 */

import { base44 } from "@/api/base44Client";
import { API_BASE_URL } from "./config";

const EMAIL_PROVIDER = import.meta.env.VITE_EMAIL_PROVIDER || "base44";

/**
 * Sendet eine E-Mail.
 * @param {{ to: string, subject: string, body: string }} params
 */
export async function sendEmail({ to, subject, body }) {
  switch (EMAIL_PROVIDER) {
    case "resend":
    case "sendgrid":
    case "custom": {
      const endpoint = import.meta.env.VITE_EMAIL_ENDPOINT || `${API_BASE_URL}/email/send`;
      await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ to, subject, body }),
      });
      return;
    }
    case "base44":
    default:
      return base44.integrations.Core.SendEmail({ to, subject, body });
  }
}