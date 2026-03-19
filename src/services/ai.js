/**
 * AI SERVICE
 * ─────────────────────────────────────────────────────────────────
 * Abstraction layer over AI / LLM calls.
 * Currently: Base44 InvokeLLM integration
 *
 * TO MIGRATE → OpenAI / Anthropic / own endpoint:
 *   Replace the `invokeLLM` body.
 *   Keep the same function signature.
 * ─────────────────────────────────────────────────────────────────
 */

import { base44 } from "@/api/base44Client";

/**
 * Call the LLM with a prompt and optional JSON schema for structured output.
 * @param {string} prompt
 * @param {object} [responseJsonSchema] - if provided, returns parsed JSON object
 * @param {boolean} [webSearch] - enable internet context
 * @returns {Promise<string|object>}
 */
export async function invokeLLM({ prompt, responseJsonSchema = null, webSearch = false }) {
  return base44.integrations.Core.InvokeLLM({
    prompt,
    response_json_schema: responseJsonSchema,
    add_context_from_internet: webSearch,
  });
}

/**
 * Upload a file and get back a public URL.
 * @param {File} file
 * @returns {Promise<{ file_url: string }>}
 */
export async function uploadFile(file) {
  return base44.integrations.Core.UploadFile({ file });
}

/**
 * Send an email via the platform.
 */
export async function sendEmail({ to, subject, body }) {
  return base44.integrations.Core.SendEmail({ to, subject, body });
}