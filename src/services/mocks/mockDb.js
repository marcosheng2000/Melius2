/**
 * MOCK DATABASE — für Tests ohne Base44
 * ══════════════════════════════════════════════════════════════════════
 * Ermöglicht das Testen der App ohne Base44-Verbindung.
 *
 * AKTIVIEREN:
 *   In services/config.js: API_PROVIDER = "mock"
 *   In services/db.js: makeRepo() erweitern:
 *     if (API_PROVIDER === "mock") return mockRepo(entityName);
 *
 * Ziel: Frontend vollständig ohne Backend testbar machen.
 * ══════════════════════════════════════════════════════════════════════
 */

// In-Memory Store
const stores = {};

function getStore(entityName) {
  if (!stores[entityName]) stores[entityName] = [];
  return stores[entityName];
}

function generateId() {
  return Math.random().toString(36).slice(2, 10);
}

export function mockRepo(entityName) {
  const store = () => getStore(entityName);

  return {
    list: async (sort, limit) => {
      let data = [...store()];
      if (limit) data = data.slice(0, limit);
      return data;
    },
    filter: async (query, sort, limit) => {
      let data = store().filter(item =>
        Object.entries(query || {}).every(([k, v]) => item[k] === v)
      );
      if (limit) data = data.slice(0, limit);
      return data;
    },
    get: async (id) => store().find(item => item.id === id) || null,
    create: async (data) => {
      const record = {
        ...data,
        id: generateId(),
        created_date: new Date().toISOString(),
        updated_date: new Date().toISOString(),
        created_by: "mock@melius.app",
      };
      store().push(record);
      return record;
    },
    bulkCreate: async (items) => {
      const records = items.map(data => ({
        ...data,
        id: generateId(),
        created_date: new Date().toISOString(),
        updated_date: new Date().toISOString(),
        created_by: "mock@melius.app",
      }));
      stores[entityName] = [...store(), ...records];
      return records;
    },
    update: async (id, data) => {
      const idx = store().findIndex(item => item.id === id);
      if (idx === -1) throw new Error(`[Mock] ${entityName} ${id} not found`);
      store()[idx] = { ...store()[idx], ...data, updated_date: new Date().toISOString() };
      return store()[idx];
    },
    delete: async (id) => {
      stores[entityName] = store().filter(item => item.id !== id);
    },
    subscribe: (cb, intervalMs = 3000) => {
      // Mock-Realtime: Nichts zu tun, da Daten lokal
      console.info(`[Mock:subscribe] ${entityName} — no-op (in-memory)`);
      return () => {};
    },
  };
}

/**
 * Mock-Auth für Tests ohne Base44
 * Aktivieren in services/auth.js:
 *   import { mockAuth } from "./mocks/mockDb";
 *   providers.mock = mockAuth;
 *   // dann AUTH_PROVIDER = "mock" in config.js
 */
export const mockAuth = {
  me: async () => ({
    id: "mock-user-1",
    email: "test@melius.app",
    full_name: "Test Nutzer",
    role: "user",
  }),
  isAuthenticated: async () => true,
  updateMe: async (data) => { console.info("[Mock:updateMe]", data); },
  logout: (redirectUrl) => { window.location.href = redirectUrl || "/"; },
  redirectToLogin: (nextUrl) => { console.info("[Mock:redirectToLogin]", nextUrl); },
};

/** Seed-Daten für Tests */
export function seedMockData() {
  stores["UserProfile"] = [{
    id: "profile-1",
    display_name: "Test Nutzer",
    user_id: "#test0001",
    coin_balance: 500,
    current_streak: 3,
    best_streak: 7,
    total_xp: 1200,
    level: 4,
    goals: ["fitness", "lernen"],
    onboarding_complete: true,
    created_by: "test@melius.app",
    created_date: new Date().toISOString(),
    updated_date: new Date().toISOString(),
  }];
}