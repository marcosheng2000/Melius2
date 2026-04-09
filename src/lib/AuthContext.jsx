/**
 * AUTH CONTEXT
 * ══════════════════════════════════════════════════════════════════════
 * Kapselt den Auth-Zustand der App.
 *
 * WICHTIG: Kein direkter Base44-Zugriff hier.
 * Alle Auth-Operationen laufen ausschließlich über services/auth.js.
 *
 * MIGRATION:
 *   Nur services/auth.js + services/config.js (AUTH_PROVIDER) anpassen –
 *   dieser Context bleibt dabei unverändert.
 * ══════════════════════════════════════════════════════════════════════
 */

import React, { createContext, useState, useContext, useEffect, useCallback } from 'react';
import auth from '@/services/auth';

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser]                           = useState(null);
  const [isAuthenticated, setIsAuthenticated]     = useState(false);
  const [isLoadingAuth, setIsLoadingAuth]         = useState(true);
  // Kept for API compatibility with existing consumers (App.jsx spinner logic)
  const [isLoadingPublicSettings]                 = useState(false);
  const [authError, setAuthError]                 = useState(null);

  const checkUserAuth = useCallback(async () => {
    try {
      setIsLoadingAuth(true);
      setAuthError(null);
      const currentUser = await auth.me();
      setUser(currentUser);
      setIsAuthenticated(true);
    } catch (error) {
      setUser(null);
      setIsAuthenticated(false);
      // 401 / 403 → Nutzer nicht eingeloggt
      if (error?.status === 401 || error?.status === 403 || error?.response?.status === 401) {
        setAuthError({ type: 'auth_required', message: 'Bitte anmelden' });
      } else {
        // Andere Fehler (Netzwerk etc.) → trotzdem weiterarbeiten
        console.warn('[AuthContext] auth.me() failed:', error?.message);
      }
    } finally {
      setIsLoadingAuth(false);
    }
  }, []);

  useEffect(() => {
    checkUserAuth();
  }, [checkUserAuth]);

  const logout = (shouldRedirect = true) => {
    setUser(null);
    setIsAuthenticated(false);
    auth.logout(shouldRedirect ? window.location.origin : undefined);
  };

  const navigateToLogin = () => {
    auth.redirectToLogin(window.location.href);
  };

  return (
    <AuthContext.Provider value={{
      user,
      isAuthenticated,
      isLoadingAuth,
      isLoadingPublicSettings,   // always false — kept for compatibility
      authError,
      appPublicSettings: null,   // kept for compatibility
      logout,
      navigateToLogin,
      checkAppState: checkUserAuth,
    }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within an AuthProvider');
  return context;
};