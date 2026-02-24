import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Plus, Pencil, Trash2, Shield, Target, Sparkles, Package, Ticket, Users, BarChart3 } from "lucide-react";
import { toast } from "sonner";

function CrudSection({ entity, entityName, fields, renderItem }) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(null);
  const [formData, setFormData] = useState({});
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => { loadItems(); }, []);

  const loadItems = async () => {
    const data = await entity.list("-created_date", 100);
    setItems(data);
    setLoading(false);
  };

  const handleSave = async () => {
    setSaving(true);
    if (editing) {
      await entity.update(editing.id, formData);
    } else {
      await entity.create(formData);
    }
    await loadItems();
    setOpen(false);
    setEditing(null);
    setFormData({});
    setSaving(false);
    toast.success("Gespeichert!");
  };

  const handleDelete = async (item) => {
    if (!confirm("Wirklich löschen?")) return;
    await entity.delete(item.id);
    await loadItems();
    toast.success("Gelöscht!");
  };

  const openEdit = (item) => {
    setEditing(item);
    const data = {};
    fields.forEach(f => { data[f.key] = item[f.key] ?? ""; });
    setFormData(data);
    setOpen(true);
  };

  const openCreate = () => {
    setEditing(null);
    const data = {};
    fields.forEach(f => { data[f.key] = f.default ?? ""; });
    setFormData(data);
    setOpen(true);
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <p className="text-sm text-slate-500">{items.length} Einträge</p>
        <Button size="sm" className="bg-indigo-500 hover:bg-indigo-600 rounded-lg" onClick={openCreate}>
          <Plus className="w-4 h-4 mr-1" /> Neu
        </Button>
      </div>

      <div className="space-y-2">
        {items.map(item => (
          <div key={item.id} className="bg-white rounded-xl border border-slate-100 p-3 flex items-center gap-3">
            <div className="flex-1 min-w-0">
              {renderItem(item)}
            </div>
            <Button variant="ghost" size="icon" onClick={() => openEdit(item)}>
              <Pencil className="w-4 h-4 text-slate-400" />
            </Button>
            <Button variant="ghost" size="icon" onClick={() => handleDelete(item)}>
              <Trash2 className="w-4 h-4 text-red-400" />
            </Button>
          </div>
        ))}
        {items.length === 0 && !loading && (
          <p className="text-center py-8 text-slate-400 text-sm">Keine {entityName} vorhanden.</p>
        )}
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-md max-h-[80vh] overflow-y-auto rounded-2xl">
          <DialogHeader>
            <DialogTitle>{editing ? `${entityName} bearbeiten` : `${entityName} erstellen`}</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            {fields.map(f => (
              <div key={f.key}>
                <Label className="text-xs text-slate-500">{f.label}</Label>
                {f.type === "select" ? (
                  <Select value={formData[f.key] || ""} onValueChange={v => setFormData({ ...formData, [f.key]: v })}>
                    <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                    <SelectContent>{f.options.map(o => <SelectItem key={o} value={o}>{o}</SelectItem>)}</SelectContent>
                  </Select>
                ) : f.type === "textarea" ? (
                  <Textarea
                    value={formData[f.key] || ""}
                    onChange={e => setFormData({ ...formData, [f.key]: e.target.value })}
                    className="mt-1"
                  />
                ) : f.type === "number" ? (
                  <Input
                    type="number"
                    value={formData[f.key] ?? ""}
                    onChange={e => setFormData({ ...formData, [f.key]: parseFloat(e.target.value) || 0 })}
                    className="mt-1"
                  />
                ) : f.type === "boolean" ? (
                  <Select value={String(formData[f.key] ?? true)} onValueChange={v => setFormData({ ...formData, [f.key]: v === "true" })}>
                    <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="true">Ja</SelectItem>
                      <SelectItem value="false">Nein</SelectItem>
                    </SelectContent>
                  </Select>
                ) : (
                  <Input
                    value={formData[f.key] || ""}
                    onChange={e => setFormData({ ...formData, [f.key]: e.target.value })}
                    className="mt-1"
                  />
                )}
              </div>
            ))}
            <Button className="w-full bg-indigo-500 hover:bg-indigo-600 rounded-xl" onClick={handleSave} disabled={saving}>
              {saving ? "Speichern..." : "Speichern"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default function Admin() {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    checkAdmin();
  }, []);

  const checkAdmin = async () => {
    const u = await base44.auth.me();
    setUser(u);
    if (u.role !== "admin") {
      navigate(createPageUrl("Home"));
      return;
    }
    setLoading(false);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="w-8 h-8 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  const challengeFields = [
    { key: "title", label: "Titel", type: "text" },
    { key: "description", label: "Beschreibung", type: "textarea" },
    { key: "category", label: "Kategorie", type: "select", options: ["fitness", "lernen", "achtsamkeit", "produktivitaet", "soziales"] },
    { key: "estimated_minutes", label: "Minuten", type: "number", default: 10 },
    { key: "difficulty", label: "Schwierigkeit", type: "select", options: ["leicht", "mittel", "schwer"] },
    { key: "base_coin_reward", label: "Coins", type: "number", default: 10 },
    { key: "base_xp_reward", label: "XP", type: "number", default: 15 },
    { key: "active", label: "Aktiv", type: "boolean", default: true },
  ];

  const skillFields = [
    { key: "name", label: "Name", type: "text" },
    { key: "description", label: "Beschreibung", type: "textarea" },
    { key: "category", label: "Kategorie", type: "select", options: ["fitness", "lernen", "achtsamkeit", "produktivitaet", "soziales"] },
    { key: "max_level", label: "Max Level", type: "number", default: 10 },
    { key: "xp_per_level", label: "XP pro Level", type: "number", default: 100 },
  ];

  const itemFields = [
    { key: "name", label: "Name", type: "text" },
    { key: "description", label: "Beschreibung", type: "textarea" },
    { key: "type", label: "Typ", type: "select", options: ["booster", "streak_schutz", "skin", "komfort"] },
    { key: "price_coins", label: "Preis (Coins)", type: "number", default: 50 },
    { key: "is_cosmetic", label: "Kosmetisch", type: "boolean", default: false },
    { key: "active", label: "Aktiv", type: "boolean", default: true },
  ];

  const productFields = [
    { key: "title", label: "Titel", type: "text" },
    { key: "description", label: "Beschreibung", type: "textarea" },
    { key: "category", label: "Kategorie", type: "select", options: ["fitness", "lernen", "achtsamkeit", "produktivitaet"] },
    { key: "price_eur", label: "Preis (€)", type: "number", default: 19.99 },
    { key: "image_url", label: "Bild-URL", type: "text" },
    { key: "rating", label: "Bewertung", type: "number", default: 4.5 },
    { key: "delivery_days", label: "Liefertage", type: "number", default: 3 },
    { key: "active", label: "Aktiv", type: "boolean", default: true },
  ];

  const couponFields = [
    { key: "code", label: "Code", type: "text" },
    { key: "title", label: "Titel", type: "text" },
    { key: "description", label: "Beschreibung", type: "textarea" },
    { key: "discount_percent", label: "Rabatt %", type: "number", default: 5 },
    { key: "streak_requirement", label: "Streak-Tage", type: "number", default: 7 },
    { key: "expires_at", label: "Ablaufdatum", type: "text" },
    { key: "active", label: "Aktiv", type: "boolean", default: true },
  ];

  return (
    <div className="max-w-2xl mx-auto p-4 space-y-6">
      <div className="flex items-center gap-3">
        <Shield className="w-6 h-6 text-indigo-500" />
        <h1 className="text-2xl font-bold text-slate-800">Admin</h1>
      </div>

      <Tabs defaultValue="challenges">
        <TabsList className="w-full flex-wrap h-auto bg-slate-100 rounded-xl p-1">
          <TabsTrigger value="challenges" className="rounded-lg text-xs"><Target className="w-3 h-3 mr-1" />Challenges</TabsTrigger>
          <TabsTrigger value="skills" className="rounded-lg text-xs"><Sparkles className="w-3 h-3 mr-1" />Skills</TabsTrigger>
          <TabsTrigger value="items" className="rounded-lg text-xs"><Package className="w-3 h-3 mr-1" />Items</TabsTrigger>
          <TabsTrigger value="products" className="rounded-lg text-xs"><Package className="w-3 h-3 mr-1" />Produkte</TabsTrigger>
          <TabsTrigger value="coupons" className="rounded-lg text-xs"><Ticket className="w-3 h-3 mr-1" />Coupons</TabsTrigger>
        </TabsList>

        <TabsContent value="challenges" className="mt-4">
          <CrudSection
            entity={base44.entities.ChallengeTemplate}
            entityName="Challenge"
            fields={challengeFields}
            renderItem={item => (
              <div>
                <p className="font-medium text-sm text-slate-800">{item.title}</p>
                <div className="flex gap-2 mt-1">
                  <Badge variant="secondary" className="text-xs">{item.category}</Badge>
                  <Badge variant="secondary" className="text-xs">{item.difficulty}</Badge>
                  <span className="text-xs text-slate-400">{item.base_coin_reward} Coins</span>
                </div>
              </div>
            )}
          />
        </TabsContent>

        <TabsContent value="skills" className="mt-4">
          <CrudSection
            entity={base44.entities.SkillNode}
            entityName="Skill Node"
            fields={skillFields}
            renderItem={item => (
              <div>
                <p className="font-medium text-sm text-slate-800">{item.name}</p>
                <Badge variant="secondary" className="text-xs mt-1">{item.category}</Badge>
              </div>
            )}
          />
        </TabsContent>

        <TabsContent value="items" className="mt-4">
          <CrudSection
            entity={base44.entities.VirtualItem}
            entityName="Item"
            fields={itemFields}
            renderItem={item => (
              <div>
                <p className="font-medium text-sm text-slate-800">{item.name}</p>
                <div className="flex gap-2 mt-1">
                  <Badge variant="secondary" className="text-xs">{item.type}</Badge>
                  <span className="text-xs text-slate-400">{item.price_coins} Coins</span>
                </div>
              </div>
            )}
          />
        </TabsContent>

        <TabsContent value="products" className="mt-4">
          <CrudSection
            entity={base44.entities.Product}
            entityName="Produkt"
            fields={productFields}
            renderItem={item => (
              <div>
                <p className="font-medium text-sm text-slate-800">{item.title}</p>
                <span className="text-xs text-slate-400">{item.price_eur?.toFixed(2)} € · {item.category}</span>
              </div>
            )}
          />
        </TabsContent>

        <TabsContent value="coupons" className="mt-4">
          <CrudSection
            entity={base44.entities.Coupon}
            entityName="Coupon"
            fields={couponFields}
            renderItem={item => (
              <div>
                <p className="font-medium text-sm text-slate-800">{item.title}</p>
                <div className="flex gap-2 mt-1">
                  <code className="text-xs bg-slate-100 px-2 py-0.5 rounded">{item.code}</code>
                  <span className="text-xs text-slate-400">-{item.discount_percent}% · {item.streak_requirement}d Streak</span>
                </div>
              </div>
            )}
          />
        </TabsContent>
      </Tabs>
    </div>
  );
}