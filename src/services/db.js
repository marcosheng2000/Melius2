/**
 * DATABASE SERVICE
 * ─────────────────────────────────────────────────────────────────
 * Abstraction layer over the database provider.
 * Currently: Base44 entities
 *
 * TO MIGRATE → Supabase / Firebase / own API:
 *   Replace each method body below with your own implementation.
 *   The interface (method names + signatures) stays the same.
 * ─────────────────────────────────────────────────────────────────
 */

import { base44 } from "@/api/base44Client";

// Helper: wrap a Base44 entity with standard CRUD
function makeRepo(entityName) {
  const entity = base44.entities[entityName];
  return {
    /** List all records, optional sort & limit */
    list: (sort, limit) => entity.list(sort, limit),
    /** Filter by query object */
    filter: (query, sort, limit) => entity.filter(query, sort, limit),
    /** Get single record by id */
    get: (id) => entity.get(id),
    /** Create a new record */
    create: (data) => entity.create(data),
    /** Bulk-create records */
    bulkCreate: (items) => entity.bulkCreate(items),
    /** Update a record by id */
    update: (id, data) => entity.update(id, data),
    /** Delete a record by id */
    delete: (id) => entity.delete(id),
    /** Subscribe to real-time changes */
    subscribe: (cb) => entity.subscribe(cb),
  };
}

// ── Repositories ──────────────────────────────────────────────────
export const UserProfileRepo    = makeRepo("UserProfile");
export const DailyChallengeRepo = makeRepo("DailyChallenge");
export const ChallengeTemplateRepo = makeRepo("ChallengeTemplate");
export const TransactionRepo    = makeRepo("Transaction");
export const InventoryRepo      = makeRepo("Inventory");
export const ProductRepo        = makeRepo("Product");
export const OrderRepo          = makeRepo("Order");
export const CouponRepo         = makeRepo("Coupon");
export const UserCouponRepo     = makeRepo("UserCoupon");
export const VirtualItemRepo    = makeRepo("VirtualItem");
export const SkillNodeRepo      = makeRepo("SkillNode");
export const SkillProgressRepo  = makeRepo("SkillProgress");
export const PlannedChallengeRepo = makeRepo("PlannedChallenge");
export const MessageRepo        = makeRepo("Message");