/**
 * DATABASE SERVICE
 * ══════════════════════════════════════════════════════════════════════
 * Abstraktionsschicht über den Daten-Provider.
 *
 * AKTUELL:  Base44 Entities
 *
 * MIGRATION → Eigenes Backend / Supabase / Firebase:
 *   1. Setze API_PROVIDER = "custom" in services/config.js
 *   2. Setze VITE_API_BASE_URL auf deine Backend-URL
 *   3. Der Rest der App bleibt unverändert
 *
 * Dein Backend muss folgende REST-Endpunkte bereitstellen:
 *   GET    /{entity}           → list / filter (query params: sort, limit, ...filter)
 *   GET    /{entity}/:id       → get single
 *   POST   /{entity}           → create
 *   POST   /{entity}/bulk      → bulkCreate
 *   PATCH  /{entity}/:id       → update
 *   DELETE /{entity}/:id       → delete
 *
 * Jede Entität hat automatisch: id, created_date, updated_date, created_by
 * ══════════════════════════════════════════════════════════════════════
 */

import { base44 } from "@/api/base44Client";
import { API_PROVIDER, API_BASE_URL, API_AUTH_HEADER } from "./config";

// ── Custom REST-Client ─────────────────────────────────────────────────────
function getAuthToken() {
  // TODO (Migration): Hole JWT-Token aus deinem Auth-Store
  // z.B. return localStorage.getItem("melius_token");
  return null;
}

function customRepo(entityName) {
  const base = `${API_BASE_URL}/${entityName.toLowerCase()}`;
  const headers = () => {
    const token = getAuthToken();
    return {
      "Content-Type": "application/json",
      ...(token ? { [API_AUTH_HEADER]: `Bearer ${token}` } : {}),
    };
  };

  return {
    list: async (sort, limit) => {
      const params = new URLSearchParams();
      if (sort)  params.set("sort", sort);
      if (limit) params.set("limit", limit);
      const res = await fetch(`${base}?${params}`, { headers: headers() });
      return res.json();
    },
    filter: async (query, sort, limit) => {
      const params = new URLSearchParams();
      if (sort)  params.set("sort", sort);
      if (limit) params.set("limit", limit);
      Object.entries(query || {}).forEach(([k, v]) => params.set(k, v));
      const res = await fetch(`${base}?${params}`, { headers: headers() });
      return res.json();
    },
    get: async (id) => {
      const res = await fetch(`${base}/${id}`, { headers: headers() });
      return res.json();
    },
    create: async (data) => {
      const res = await fetch(base, { method: "POST", headers: headers(), body: JSON.stringify(data) });
      return res.json();
    },
    bulkCreate: async (items) => {
      const res = await fetch(`${base}/bulk`, { method: "POST", headers: headers(), body: JSON.stringify(items) });
      return res.json();
    },
    update: async (id, data) => {
      const res = await fetch(`${base}/${id}`, { method: "PATCH", headers: headers(), body: JSON.stringify(data) });
      return res.json();
    },
    delete: async (id) => {
      await fetch(`${base}/${id}`, { method: "DELETE", headers: headers() });
    },
    subscribe: (cb, intervalMs = 5000) => {
      // REALTIME – Polling-Fallback für Custom Provider
      //
      // MIGRATION → Echte Realtime-Lösung:
      //
      //   Option A – Supabase Realtime:
      //     const channel = supabase.channel('entity')
      //       .on('postgres_changes', { event: '*', schema: 'public', table: entityName }, cb)
      //       .subscribe();
      //     return () => supabase.removeChannel(channel);
      //
      //   Option B – WebSocket (eigener Server):
      //     const ws = new WebSocket(`${WS_BASE_URL}/subscribe/${entityName}`);
      //     ws.onmessage = (e) => cb(JSON.parse(e.data));
      //     return () => ws.close();
      //
      //   Option C – Server-Sent Events:
      //     const es = new EventSource(`${API_BASE_URL}/${entityName}/stream`);
      //     es.onmessage = (e) => cb(JSON.parse(e.data));
      //     return () => es.close();
      //
      // AKTUELL: Polling alle {intervalMs}ms als Fallback
      let lastData = null;
      const timer = setInterval(async () => {
        try {
          const fresh = await customRepo(entityName).list("-updated_date", 50);
          const json = JSON.stringify(fresh);
          if (json !== lastData) {
            lastData = json;
            cb({ type: "sync", data: fresh });
          }
        } catch (e) {
          console.warn(`[DB:polling] ${entityName}:`, e.message);
        }
      }, intervalMs);
      return () => clearInterval(timer);
    },
  };
}

// ── Base44-Client ──────────────────────────────────────────────────────────
function base44Repo(entityName) {
  const entity = base44.entities[entityName];
  return {
    list:       (sort, limit)         => entity.list(sort, limit),
    filter:     (query, sort, limit)  => entity.filter(query, sort, limit),
    get:        (id)                  => entity.get(id),
    create:     (data)                => entity.create(data),
    bulkCreate: (items)               => entity.bulkCreate(items),
    update:     (id, data)            => entity.update(id, data),
    delete:     (id)                  => entity.delete(id),
    subscribe:  (cb)                  => entity.subscribe(cb),
  };
}

// ── Factory ────────────────────────────────────────────────────────────────
function makeRepo(entityName) {
  return API_PROVIDER === "custom"
    ? customRepo(entityName)
    : base44Repo(entityName);
}

// ── Repositories (eine Zeile pro Entity) ──────────────────────────────────
export const UserProfileRepo        = makeRepo("UserProfile");
export const DailyChallengeRepo     = makeRepo("DailyChallenge");
export const ChallengeTemplateRepo  = makeRepo("ChallengeTemplate");
export const TransactionRepo        = makeRepo("Transaction");
export const InventoryRepo          = makeRepo("Inventory");
export const ProductRepo            = makeRepo("Product");
export const OrderRepo              = makeRepo("Order");
export const CouponRepo             = makeRepo("Coupon");
export const UserCouponRepo         = makeRepo("UserCoupon");
export const VirtualItemRepo        = makeRepo("VirtualItem");
export const SkillNodeRepo          = makeRepo("SkillNode");
export const SkillProgressRepo      = makeRepo("SkillProgress");
export const PlannedChallengeRepo   = makeRepo("PlannedChallenge");
export const MessageRepo            = makeRepo("Message");
export const FriendshipRepo         = makeRepo("Friendship");
export const CalendarGoalRepo       = makeRepo("CalendarGoal");
export const UserCharacterRepo      = makeRepo("UserCharacter");
export const CharacterRepo          = makeRepo("Character");
export const QuestRepo              = makeRepo("Quest");
export const AchievementRepo        = makeRepo("Achievement");
export const WeeklyGoalRepo         = makeRepo("WeeklyGoal");
export const EventPrepPlanRepo      = makeRepo("EventPrepPlan");
export const AvatarRepo             = makeRepo("Avatar");