/**
 * AUTH SERVICE
 * ─────────────────────────────────────────────────────────────────
 * Abstraction layer over the authentication provider.
 * Currently: Base44 auth
 *
 * TO MIGRATE → Supabase Auth / Auth0 / Firebase Auth / own JWT:
 *   Replace each method body below.
 *   The interface stays the same.
 * ─────────────────────────────────────────────────────────────────
 */

import { base44 } from "@/api/base44Client";

const auth = {
  /**
   * Returns the currently logged-in user object, or throws if not authenticated.
   * Shape: { id, email, full_name, role, ...customFields }
   */
  me: () => base44.auth.me(),

  /** Returns true if a valid session exists */
  isAuthenticated: () => base44.auth.isAuthenticated(),

  /**
   * Update fields on the current user profile.
   * Note: id, email, full_name are read-only.
   */
  updateMe: (data) => base44.auth.updateMe(data),

  /**
   * Logs out the current user.
   * @param {string} [redirectUrl] - optional redirect after logout
   */
  logout: (redirectUrl) => base44.auth.logout(redirectUrl),

  /**
   * Redirects user to the login page.
   * @param {string} [nextUrl] - redirect back here after login
   */
  redirectToLogin: (nextUrl) => base44.auth.redirectToLogin(nextUrl),
};

export default auth;