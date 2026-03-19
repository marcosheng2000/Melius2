/**
 * BACKEND FUNCTIONS SERVICE
 * ─────────────────────────────────────────────────────────────────
 * Abstraction layer over backend function calls.
 * Currently: Base44 functions
 *
 * TO MIGRATE → own REST API / serverless functions:
 *   Replace `invoke` with fetch() calls to your own endpoints.
 * ─────────────────────────────────────────────────────────────────
 */

import { base44 } from "@/api/base44Client";

/**
 * Invoke a backend function by name.
 * @param {string} name - function name
 * @param {object} payload - parameters
 * @returns {Promise<any>} - response.data from the function
 */
export async function invoke(name, payload = {}) {
  const response = await base44.functions.invoke(name, payload);
  return response.data;
}