import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { motion } from "framer-motion";
import { Plus, Pencil, Trash2, Shield, X, Check } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import AdminUserQuests from "./AdminUserQuests";

const TABS = [
  { key: "challenges", label: "Challenges" },
  { key: "skills", label: "Skills" },
  { key: "items", label: "Items" },
  { key: "products", label: "Produkte" },
  { key: "coupons", label: "Coupons" },
  { key: "user_quests", label: "User-Quests" },
];

const FIELDS = {
  challenges: [
    { key: "title", label: "Titel" },
    { key: "description", label: "Beschreibung", type: "textarea" },
    { key: "category", label: "Kategorie", type: "select", options: ["fitness", "Ernährung", "geistlich Fordernd", "digitale Pause", "Schlaf/Erholung"] },
    { key: "estimated_minutes", label: "Minuten", type: "number", default: 10 },
    { key: "difficulty", label: "Schwierigkeit", type: "select", options: ["leicht", "mittel", "schwer"] },
    { key: "base_coin_reward", label: "Coins", type: "number", default: 10 },
    { key: "base_xp_reward", label: "XP", type: "number", default: 15 },
    { key: "active", label: "Aktiv", type: "boolean" },
  ],
  skills: [
    { key: "name", label: "Name" },
    { key: "description", label: "Beschreibung", type: "textarea" },
    { key: "category", label: "Kategorie", type: "select", options: ["fitness", "Ernährung", "geistlich Fordernd", "digitale Pause", "Schlaf/Erholung"] },
    { key: "max_level", label: "Max Level", type: "number", default: 10 },
    { key: "xp_per_level", label: "XP pro Level", type: "number", default: 100 },
  ],
  items: [
    { key: "name", label: "Name" },
    { key: "description", label: "Beschreibung", type: "textarea" },
    { key: "type", label: "Typ", type: "select", options: ["booster", "streak_schutz", "skin", "komfort"] },
    { key: "price_coins", label: "Preis (Coins)", type: "number", default: 50 },
    { key: "is_cosmetic", label: "Kosmetisch", type: "boolean" },
    { key: "active", label: "Aktiv", type: "boolean" },
  ],
  products: [
    { key: "title", label: "Titel" },
    { key: "description", label: "Beschreibung", type: "textarea" },
    { key: "category", label: "Kategorie", type: "select", options: ["fitness", "lernen", "achtsamkeit", "produktivitaet"] },
    { key: "price_eur", label: "Preis (€)", type: "number", default: 19.99 },
    { key: "image_url", label: "Bild-URL" },
    { key: "rating", label: "Bewertung", type: "number", default: 4.5 },
    { key: "delivery_days", label: "Liefertage", type: "number", default: 3 },
    { key: "active", label: "Aktiv", type: "boolean" },
  ],
  coupons: [
    { key: "code", label: "Code" },
    { key: "title", label: "Titel" },
    { key: "description", label: "Beschreibung", type: "textarea" },
    { key: "discount_percent", label: "Rabatt %", type: "number", default: 5 },
    { key: "streak_requirement", label: "Streak-Tage", type: "number", default: 7 },
    { key: "expires_at", label: "Ablaufdatum (YYYY-MM-DD)" },
    { key: "active", label: "Aktiv", type: "boolean" },
  ],
};

const ENTITY_MAP = {
  challenges: "ChallengeTemplate",
  skills: "SkillNode",
  items: "VirtualItem",
  products: "Product",
  coupons: "Coupon",
};

function EntityDrawer({ open, onClose, fields, entity, item, onSave }) {
  const [formData, setFormData] = useState({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (item) {
      const d = {};
      fields.forEach(f => { d[f.key] = item[f.key] ?? f.default ?? ""; });
      setFormData(d);
    } else {
      const d = {};
      fields.forEach(f => { d[f.key] = f.default ?? ""; });
      setFormData(d);
    }
  }, [item, fields, open]);

  const handleSave = async () => {
    setSaving(true);
    if (item) {
      await entity.update(item.id, formData);
    } else {
      await entity.create(formData);
    }
    toast.success("Gespeichert!");
    setSaving(false);
    onSave();
    onClose();
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50" onClick={onClose}>
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" />
      <motion.div
        initial={{ x: "100%" }}
        animate={{ x: 0 }}
        exit={{ x: "100%" }}
        transition={{ type: "spring", damping: 30, stiffness: 300 }}
        className="absolute right-0 top-0 bottom-0 w-full max-w-sm bg-white shadow-2xl overflow-y-auto"
        onClick={e => e.stopPropagation()}
      >
        <div className="sticky top-0 bg-white border-b border-slate-100 px-5 py-4 flex items-center justify-between">
          <h3 className="font-bold text-slate-800">{item ? "Bearbeiten" : "Neu erstellen"}</h3>
          <button onClick={onClose} aria-label="Schließen" className="w-11 h-11 rounded-full bg-slate-100 flex items-center justify-center hover:bg-slate-200">
            <X className="w-4 h-4 text-slate-500" aria-hidden="true" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          {fields.map(f => (
            <div key={f.key}>
              <Label className="text-xs text-slate-500 font-semibold mb-1.5 block">{f.label}</Label>
              {f.type === "select" ? (
                <Select value={String(formData[f.key] || "")} onValueChange={v => setFormData({ ...formData, [f.key]: v })}>
                  <SelectTrigger className="rounded-xl">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {f.options.map(o => <SelectItem key={o} value={o}>{o}</SelectItem>)}
                  </SelectContent>
                </Select>
              ) : f.type === "textarea" ? (
                <Textarea
                  value={formData[f.key] || ""}
                  onChange={e => setFormData({ ...formData, [f.key]: e.target.value })}
                  className="rounded-xl resize-none"
                  rows={3}
                />
              ) : f.type === "number" ? (
                <Input
                  type="number"
                  value={formData[f.key] ?? ""}
                  onChange={e => setFormData({ ...formData, [f.key]: parseFloat(e.target.value) || 0 })}
                  className="rounded-xl"
                />
              ) : f.type === "boolean" ? (
                <Select value={String(formData[f.key] ?? true)} onValueChange={v => setFormData({ ...formData, [f.key]: v === "true" })}>
                  <SelectTrigger className="rounded-xl"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="true">Ja</SelectItem>
                    <SelectItem value="false">Nein</SelectItem>
                  </SelectContent>
                </Select>
              ) : (
                <Input
                  value={formData[f.key] || ""}
                  onChange={e => setFormData({ ...formData, [f.key]: e.target.value })}
                  className="rounded-xl"
                />
              )}
            </div>
          ))}
          <button
            disabled={saving}
            onClick={handleSave}
            className="w-full py-3.5 rounded-xl font-semibold text-sm bg-gradient-to-r from-violet-500 to-indigo-600 text-white disabled:opacity-50 hover:opacity-90 mt-2"
          >
            {saving ? "Speichern..." : "Speichern"}
          </button>
        </div>
      </motion.div>
    </div>
  );
}

const ADMIN_PASSWORD = "WirtschaftundRecht";

export default function Admin() {
  const navigate = useNavigate();
  const [tab, setTab] = useState("challenges");
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [authenticated, setAuthenticated] = useState(() => sessionStorage.getItem("admin_auth") === "1");
  const [pwInput, setPwInput] = useState("");
  const [pwError, setPwError] = useState(false);

  const handlePasswordSubmit = (e) => {
    e.preventDefault();
    if (pwInput === ADMIN_PASSWORD) {
      sessionStorage.setItem("admin_auth", "1");
      setAuthenticated(true);
    } else {
      setPwError(true);
      setPwInput("");
    }
  };

  useEffect(() => {
    if (authenticated) checkAdmin();
  }, [authenticated]);

  useEffect(() => {
    loadItems();
  }, [tab]);

  const checkAdmin = async () => {
    const u = await base44.auth.me();
    if (u.role !== "admin") navigate(createPageUrl("Home"));
  };

  const loadItems = async () => {
    setLoading(true);
    const entityName = ENTITY_MAP[tab];
    const data = await base44.entities[entityName].list("-created_date", 100);
    setItems(data);
    setLoading(false);
  };

  const handleDelete = async (item) => {
    if (!confirm("Wirklich löschen?")) return;
    await base44.entities[ENTITY_MAP[tab]].delete(item.id);
    toast.success("Gelöscht!");
    loadItems();
  };

  const entity = base44.entities[ENTITY_MAP[tab]];
  const fields = FIELDS[tab];

  if (!authenticated) {
    return (
      <div className="min-h-screen flex items-center justify-center px-6 bg-background">
        <div className="w-full max-w-sm space-y-5">
          <div className="text-center space-y-2">
            <div className="w-14 h-14 rounded-2xl bg-violet-600/20 border border-violet-600/30 flex items-center justify-center mx-auto">
              <Shield className="w-7 h-7 text-violet-400" />
            </div>
            <h1 className="text-xl font-black text-foreground">Admin-Bereich</h1>
            <p className="text-sm text-muted-foreground">Bitte Passwort eingeben</p>
          </div>
          <form onSubmit={handlePasswordSubmit} className="space-y-3">
            <Input
              type="password"
              placeholder="Passwort"
              value={pwInput}
              onChange={e => { setPwInput(e.target.value); setPwError(false); }}
              className={`rounded-2xl text-center text-base tracking-widest ${pwError ? "border-red-500" : ""}`}
              autoFocus
            />
            {pwError && <p className="text-xs text-red-400 text-center">Falsches Passwort</p>}
            <button type="submit"
              className="w-full py-3 rounded-2xl bg-violet-600 text-white font-black text-sm hover:bg-violet-500 transition-colors">
              Zugang
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="max-w-lg mx-auto px-4 pt-5 pb-6 space-y-5 overflow-y-auto">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-slate-100 flex items-center justify-center">
            <Shield className="w-4 h-4 text-slate-500" />
          </div>
          <div>
            <p className="text-xs font-semibold text-violet-400 uppercase tracking-widest">Administration</p>
            <h1 className="text-xl font-bold text-slate-800">Admin-Panel</h1>
          </div>
        </div>

        {/* Tab bar */}
        <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
          {TABS.map(t => (
            <button
              key={t.key}
              onClick={() => setTab(t.key)}
              className={`px-4 py-2 rounded-full text-xs font-semibold whitespace-nowrap transition-all ${
                tab === t.key ? "bg-violet-500 text-white shadow-sm" : "bg-white border border-slate-100 text-slate-500 hover:border-slate-200"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Toolbar */}
        {tab === "user_quests" && null}
        <div className={`flex items-center justify-between ${tab === "user_quests" ? "hidden" : ""}`}>
          <p className="text-sm text-slate-400">{items.length} Einträge</p>
          <button
            onClick={() => { setEditingItem(null); setDrawerOpen(true); }}
            className="flex items-center gap-2 px-4 py-2 bg-violet-500 text-white rounded-xl text-sm font-semibold hover:bg-violet-600 transition-colors"
          >
            <Plus className="w-4 h-4" /> Neu
          </button>
        </div>

        {/* User-Quests Tab */}
        {tab === "user_quests" && <AdminUserQuests />}

        {/* Item list */}
        {tab !== "user_quests" && (
          loading ? (
            <div className="flex items-center justify-center py-12">
              <div className="w-6 h-6 border-2 border-violet-500 border-t-transparent rounded-full animate-spin" />
            </div>
          ) : (
            <div className="space-y-2">
              {items.map((item, i) => (
                <motion.div
                  key={item.id}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.02 }}
                  className="bg-white rounded-2xl border border-slate-100 shadow-sm p-4 flex items-center gap-3"
                >
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-sm text-slate-800 truncate">
                      {item.title || item.name || item.code || "—"}
                    </p>
                    <p className="text-xs text-slate-400 mt-0.5 truncate">
                      {item.category || item.type || item.difficulty || item.partner || ""}
                      {item.base_coin_reward ? ` · ${item.base_coin_reward} Coins` : ""}
                      {item.price_eur ? ` · ${item.price_eur}€` : ""}
                      {item.price_coins ? ` · ${item.price_coins} Coins` : ""}
                      {item.discount_percent ? ` · -${item.discount_percent}%` : ""}
                    </p>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => { setEditingItem(item); setDrawerOpen(true); }}
                      aria-label={`${item.title || item.name || "Eintrag"} bearbeiten`}
                      className="w-11 h-11 rounded-xl bg-slate-100 flex items-center justify-center hover:bg-slate-200 transition-colors"
                    >
                      <Pencil className="w-4 h-4 text-slate-500" aria-hidden="true" />
                    </button>
                    <button
                      onClick={() => handleDelete(item)}
                      aria-label={`${item.title || item.name || "Eintrag"} löschen`}
                      className="w-11 h-11 rounded-xl bg-red-50 flex items-center justify-center hover:bg-red-100 transition-colors"
                    >
                      <Trash2 className="w-4 h-4 text-red-400" aria-hidden="true" />
                    </button>
                  </div>
                </motion.div>
              ))}
              {items.length === 0 && (
                <div className="text-center py-12">
                  <p className="text-sm text-slate-400">Keine Einträge vorhanden.</p>
                </div>
              )}
            </div>
          )
        )}
      </div>

      <EntityDrawer
        open={drawerOpen}
        onClose={() => { setDrawerOpen(false); setEditingItem(null); }}
        fields={fields}
        entity={entity}
        item={editingItem}
        onSave={loadItems}
      />
    </>
  );
}