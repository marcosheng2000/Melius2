import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { motion } from "framer-motion";
import { Search, Pencil, Trash2, X, Check, ChevronDown } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";

const STATUS_OPTIONS = ["pending", "in_progress", "completed", "skipped"];
const DIFFICULTY_OPTIONS = ["leicht", "mittel", "schwer"];

function QuestEditDrawer({ quest, onClose, onSave }) {
  const [form, setForm] = useState({
    title: quest.title || "",
    description: quest.description || "",
    status: quest.status || "pending",
    difficulty: quest.difficulty || "mittel",
    coin_reward: quest.coin_reward || 10,
    xp_reward: quest.xp_reward || 15,
    estimated_minutes: quest.estimated_minutes || 10,
    note: quest.note || "",
  });
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    setSaving(true);
    await base44.entities.DailyChallenge.update(quest.id, form);
    toast.success("Quest aktualisiert!");
    setSaving(false);
    onSave();
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50" onClick={onClose}>
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" />
      <motion.div
        initial={{ x: "100%" }} animate={{ x: 0 }} exit={{ x: "100%" }}
        transition={{ type: "spring", damping: 30, stiffness: 300 }}
        className="absolute right-0 top-0 bottom-0 w-full max-w-sm bg-white shadow-2xl overflow-y-auto"
        onClick={e => e.stopPropagation()}
      >
        <div className="sticky top-0 bg-white border-b border-slate-100 px-5 py-4 flex items-center justify-between">
          <h3 className="font-bold text-slate-800 text-sm truncate">{quest.title}</h3>
          <button onClick={onClose} className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center">
            <X className="w-4 h-4 text-slate-500" />
          </button>
        </div>
        <div className="p-5 space-y-4">
          <div>
            <Label className="text-xs text-slate-500 font-semibold mb-1.5 block">Titel</Label>
            <Input value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} className="rounded-xl" />
          </div>
          <div>
            <Label className="text-xs text-slate-500 font-semibold mb-1.5 block">Beschreibung</Label>
            <Textarea value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} className="rounded-xl resize-none" rows={3} />
          </div>
          <div>
            <Label className="text-xs text-slate-500 font-semibold mb-1.5 block">Status</Label>
            <Select value={form.status} onValueChange={v => setForm({ ...form, status: v })}>
              <SelectTrigger className="rounded-xl"><SelectValue /></SelectTrigger>
              <SelectContent>
                {STATUS_OPTIONS.map(o => <SelectItem key={o} value={o}>{o}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label className="text-xs text-slate-500 font-semibold mb-1.5 block">Schwierigkeit</Label>
            <Select value={form.difficulty} onValueChange={v => setForm({ ...form, difficulty: v })}>
              <SelectTrigger className="rounded-xl"><SelectValue /></SelectTrigger>
              <SelectContent>
                {DIFFICULTY_OPTIONS.map(o => <SelectItem key={o} value={o}>{o}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <Label className="text-xs text-slate-500 font-semibold mb-1.5 block">Coins</Label>
              <Input type="number" value={form.coin_reward} onChange={e => setForm({ ...form, coin_reward: parseFloat(e.target.value) || 0 })} className="rounded-xl" />
            </div>
            <div>
              <Label className="text-xs text-slate-500 font-semibold mb-1.5 block">XP</Label>
              <Input type="number" value={form.xp_reward} onChange={e => setForm({ ...form, xp_reward: parseFloat(e.target.value) || 0 })} className="rounded-xl" />
            </div>
            <div>
              <Label className="text-xs text-slate-500 font-semibold mb-1.5 block">Minuten</Label>
              <Input type="number" value={form.estimated_minutes} onChange={e => setForm({ ...form, estimated_minutes: parseFloat(e.target.value) || 0 })} className="rounded-xl" />
            </div>
          </div>
          <div>
            <Label className="text-xs text-slate-500 font-semibold mb-1.5 block">Notiz</Label>
            <Textarea value={form.note} onChange={e => setForm({ ...form, note: e.target.value })} className="rounded-xl resize-none" rows={2} />
          </div>
          <button
            disabled={saving}
            onClick={handleSave}
            className="w-full py-3.5 rounded-xl font-semibold text-sm bg-gradient-to-r from-violet-500 to-indigo-600 text-white disabled:opacity-50"
          >
            {saving ? "Speichern..." : "Speichern"}
          </button>
        </div>
      </motion.div>
    </div>
  );
}

export default function AdminUserQuests() {
  const [users, setUsers] = useState([]);
  const [selectedEmail, setSelectedEmail] = useState("");
  const [search, setSearch] = useState("");
  const [quests, setQuests] = useState([]);
  const [loading, setLoading] = useState(false);
  const [editingQuest, setEditingQuest] = useState(null);

  useEffect(() => {
    base44.entities.UserProfile.list("-created_date", 200).then(profiles => {
      setUsers(profiles.map(p => ({ email: p.created_by, name: p.display_name })));
    });
  }, []);

  useEffect(() => {
    if (selectedEmail) loadQuests();
  }, [selectedEmail]);

  const loadQuests = async () => {
    setLoading(true);
    const data = await base44.entities.DailyChallenge.filter({ user_email: selectedEmail }, "-date", 100);
    setQuests(data);
    setLoading(false);
  };

  const handleDelete = async (quest) => {
    if (!confirm("Quest löschen?")) return;
    await base44.entities.DailyChallenge.delete(quest.id);
    toast.success("Gelöscht!");
    loadQuests();
  };

  const filtered = quests.filter(q =>
    !search || q.title?.toLowerCase().includes(search.toLowerCase()) || q.date?.includes(search)
  );

  const statusColor = {
    completed: "bg-emerald-100 text-emerald-700",
    in_progress: "bg-blue-100 text-blue-700",
    pending: "bg-slate-100 text-slate-500",
    skipped: "bg-red-100 text-red-400",
  };

  return (
    <div className="space-y-4">
      {/* User auswählen */}
      <div>
        <Label className="text-xs text-slate-500 font-semibold mb-1.5 block">User auswählen</Label>
        <Select value={selectedEmail} onValueChange={setSelectedEmail}>
          <SelectTrigger className="rounded-xl bg-white border-slate-200">
            <SelectValue placeholder="User wählen..." />
          </SelectTrigger>
          <SelectContent>
            {users.map(u => (
              <SelectItem key={u.email} value={u.email}>{u.name} ({u.email})</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {selectedEmail && (
        <>
          <Input
            placeholder="Suche nach Titel oder Datum..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="rounded-xl bg-white border-slate-200"
          />

          {loading ? (
            <div className="flex items-center justify-center py-8">
              <div className="w-6 h-6 border-2 border-violet-500 border-t-transparent rounded-full animate-spin" />
            </div>
          ) : (
            <div className="space-y-2">
              <p className="text-xs text-slate-400">{filtered.length} Quests</p>
              {filtered.map((q, i) => (
                <motion.div
                  key={q.id}
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.02 }}
                  className="bg-white rounded-2xl border border-slate-100 shadow-sm p-4 flex items-center gap-3"
                >
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-sm text-slate-800 truncate">{q.title}</p>
                    <div className="flex items-center gap-2 mt-1 flex-wrap">
                      <span className="text-[10px] text-slate-400">{q.date}</span>
                      <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${statusColor[q.status] || "bg-slate-100 text-slate-500"}`}>
                        {q.status}
                      </span>
                      <span className="text-[10px] text-slate-400">{q.coin_reward} Coins · {q.xp_reward} XP</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => setEditingQuest(q)}
                      className="w-8 h-8 rounded-xl bg-slate-100 flex items-center justify-center hover:bg-slate-200"
                    >
                      <Pencil className="w-3.5 h-3.5 text-slate-500" />
                    </button>
                    <button
                      onClick={() => handleDelete(q)}
                      className="w-8 h-8 rounded-xl bg-red-50 flex items-center justify-center hover:bg-red-100"
                    >
                      <Trash2 className="w-3.5 h-3.5 text-red-400" />
                    </button>
                  </div>
                </motion.div>
              ))}
              {filtered.length === 0 && (
                <p className="text-center text-sm text-slate-400 py-8">Keine Quests gefunden.</p>
              )}
            </div>
          )}
        </>
      )}

      {editingQuest && (
        <QuestEditDrawer
          quest={editingQuest}
          onClose={() => setEditingQuest(null)}
          onSave={loadQuests}
        />
      )}
    </div>
  );
}