/**
 * DATABASE SERVICE
 * ══════════════════════════════════════════════════════════════════════
 * Abstraktionsschicht über den Daten-Provider.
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
import http from "@/api/httpClient";
import { API_PROVIDER } from "./config";

// ── Custom REST-Client ─────────────────────────────────────────────────────
function customRepo(entityName) {
  const base = `/${entityName.toLowerCase()}`;
  return {
    list: (sort, limit) =>
      http.get(`${base}?${new URLSearchParams({ ...(sort ? { sort } : {}), ...(limit ? { limit } : {}) })}`),
    filter: (query, sort, limit) =>
      http.get(`${base}?${new URLSearchParams({ ...query, ...(sort ? { sort } : {}), ...(limit ? { limit } : {}) })}`),
    get:        (id)       => http.get(`${base}/${id}`),
    create:     (data)     => http.post(base, data),
    bulkCreate: (items)    => http.post(`${base}/bulk`, items),
    update:     (id, data) => http.patch(`${base}/${id}`, data),
    delete:     (id)       => http.delete(`${base}/${id}`),
    subscribe: (cb, intervalMs = 5000) => {
      // Polling-Fallback — bei Migration durch Supabase Realtime / WebSocket ersetzen
      let lastData = null;
      const timer = setInterval(async () => {
        try {
          const fresh = await http.get(`${base}?sort=-updated_date&limit=50`);
          const json = JSON.stringify(fresh);
          if (json !== lastData) { lastData = json; cb({ type: "sync", data: fresh }); }
        } catch (e) { console.warn(`[DB:polling] ${entityName}:`, e.message); }
      }, intervalMs);
      return () => clearInterval(timer);
    },
  };
}

// ── Base44-Client ──────────────────────────────────────────────────────────
function base44Repo(entityName) {
  const entity = base44.entities[entityName];
  return {
    list:       (sort, limit)        => entity.list(sort, limit),
    filter:     (query, sort, limit) => entity.filter(query, sort, limit),
    get:        (id)                 => entity.get(id),
    create:     (data)               => entity.create(data),
    bulkCreate: (items)              => entity.bulkCreate(items),
    update:     (id, data)           => entity.update(id, data),
    delete:     (id)                 => entity.delete(id),
    subscribe:  (cb)                 => entity.subscribe(cb),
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