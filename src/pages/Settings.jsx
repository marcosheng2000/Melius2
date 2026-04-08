import { useState, useEffect } from "react";
import { useNavigate, Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { base44 } from "@/api/base44Client";
import { useTheme } from "@/lib/ThemeContext";
import { motion } from "framer-motion";
import {
  ArrowLeft, Sun, Moon, Bell, Globe, Shield, FileText,
  Trash2, LogOut, ChevronRight, Check, User, Clock, Zap, Volume2
} from "lucide-react";
import { toast } from "sonner";
import { Sounds } from "@/lib/sounds";
import { SoundSettings } from "@/lib/soundSettings";

const DIFFICULTY_OPTIONS = ["leicht", "mittel", "schwer"];
const MINUTES_OPTIONS = [5, 10, 15, 20, 30, 45, 60];
const REMINDER_OPTIONS = ["06:00", "07:00", "08:00", "09:00", "10:00", "12:00", "18:00", "20:00", "21:00", "22:00"];

export default function Settings() {
  const navigate = useNavigate();
  const { theme, toggleTheme } = useTheme();
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [saving, setSaving] = useState(false);
  const [displayName, setDisplayName] = useState("");
  const [difficulty, setDifficulty] = useState("mittel");
  const [dailyMinutes, setDailyMinutes] = useState(15);
  const [reminderTime, setReminderTime] = useState("08:00");
  const [notificationsEnabled, setNotificationsEnabled] = useState(true);
  const [soundEnabled, setSoundEnabled] = useState(() => SoundSettings.isEnabled());

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    const u = await base44.auth.me();
    setUser(u);
    const profiles = await base44.entities.UserProfile.filter({ created_by: u.email });
    if (profiles.length > 0) {
      const p = profiles[0];
      setProfile(p);
      setDisplayName(p.display_name || "");
      setDifficulty(p.difficulty || "mittel");
      setDailyMinutes(p.daily_minutes || 15);
      setReminderTime(p.reminder_time || "08:00");
    }
  };

  const handleSave = async () => {
    if (!profile) return;
    setSaving(true);
    await base44.entities.UserProfile.update(profile.id, {
      display_name: displayName,
      difficulty,
      daily_minutes: dailyMinutes,
      reminder_time: reminderTime,
    });
    toast.success("Einstellungen gespeichert!");
    setSaving(false);
  };

  return (
    <div className="max-w-lg mx-auto px-4 pt-5 pb-10 space-y-5">
      {/* Header */}
      <div className="flex items-center gap-3">
        <button onClick={() => navigate(-1)} className="w-9 h-9 rounded-xl bg-white/5 flex items-center justify-center hover:bg-white/10 transition-colors">
          <ArrowLeft className="w-4 h-4 text-muted-foreground" />
        </button>
        <div>
          <p className="text-xs font-bold text-violet-400 uppercase tracking-widest">Konto</p>
          <h1 className="text-2xl font-black text-foreground">Einstellungen</h1>
        </div>
      </div>

      {/* Profil */}
      <Section title="Profil" icon={User}>
        <div className="space-y-3">
          <div>
            <label className="text-xs font-semibold text-muted-foreground mb-1.5 block">Anzeigename</label>
            <input
              value={displayName}
              onChange={e => setDisplayName(e.target.value)}
              className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2.5 text-sm text-foreground focus:outline-none focus:border-violet-500 transition-colors"
              placeholder="Dein Name"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-muted-foreground mb-1 block">E-Mail (nicht änderbar)</label>
            <p className="text-sm text-muted-foreground bg-white/5 rounded-xl px-3 py-2.5 border border-white/5">{user?.email}</p>
          </div>
        </div>
      </Section>

      {/* Sound */}
      <Section title="Sound" icon={Volume2}>
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-semibold text-foreground">Sound-Effekte</p>
            <p className="text-xs text-muted-foreground">Klick- und Feedback-Sounds</p>
          </div>
          <button
            onClick={() => {
              const next = !soundEnabled;
              setSoundEnabled(next);
              SoundSettings.setEnabled(next);
              if (next) Sounds.toggle();
            }}
            className={`w-14 h-7 rounded-full transition-colors relative ${soundEnabled ? "bg-violet-600" : "bg-slate-600"}`}
          >
            <span className={`absolute top-0.5 w-6 h-6 rounded-full bg-white shadow transition-all ${soundEnabled ? "left-7" : "left-0.5"}`} />
          </button>
        </div>
      </Section>

      {/* Erscheinungsbild */}
      <Section title="Erscheinungsbild" icon={Sun}>
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-semibold text-foreground">Farbschema</p>
            <p className="text-xs text-muted-foreground">Aktuell: {theme === "dark" ? "Dark Mode" : "Light Mode"}</p>
          </div>
          <button
            onClick={() => { Sounds.tap(); toggleTheme(); }}
            className={`w-14 h-7 rounded-full transition-colors relative ${theme === "dark" ? "bg-violet-600" : "bg-slate-300"}`}
          >
            <span className={`absolute top-0.5 w-6 h-6 rounded-full bg-white shadow transition-all ${theme === "dark" ? "left-7" : "left-0.5"}`} />
          </button>
        </div>
      </Section>

      {/* Challenge-Einstellungen */}
      <Section title="Challenge-Einstellungen" icon={Zap}>
        <div className="space-y-4">
          <div>
            <label className="text-xs font-semibold text-muted-foreground mb-2 block">Schwierigkeitsgrad</label>
            <div className="flex gap-2">
              {DIFFICULTY_OPTIONS.map(d => (
                <button
                  key={d}
                  onClick={() => { Sounds.tap(); setDifficulty(d); }}
                  className={`flex-1 py-2 rounded-xl text-xs font-bold capitalize transition-all ${
                    difficulty === d ? "bg-violet-600 text-white" : "bg-white/5 border border-white/10 text-muted-foreground"
                  }`}
                >
                  {d}
                </button>
              ))}
            </div>
          </div>
          <div>
            <label className="text-xs font-semibold text-muted-foreground mb-2 block">Tägliches Zeitbudget</label>
            <div className="flex flex-wrap gap-2">
              {MINUTES_OPTIONS.map(m => (
                <button
                  key={m}
                  onClick={() => { Sounds.tap(); setDailyMinutes(m); }}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                    dailyMinutes === m ? "bg-violet-600 text-white" : "bg-white/5 border border-white/10 text-muted-foreground"
                  }`}
                >
                  {m} Min
                </button>
              ))}
            </div>
          </div>
        </div>
      </Section>

      {/* Benachrichtigungen */}
      <Section title="Benachrichtigungen" icon={Bell}>
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-semibold text-foreground">Tägliche Erinnerung</p>
              <p className="text-xs text-muted-foreground">Push-Benachrichtigung für deine Quest</p>
            </div>
            <button
              onClick={() => { Sounds.tap(); setNotificationsEnabled(v => !v); }}
              className={`w-14 h-7 rounded-full transition-colors relative ${notificationsEnabled ? "bg-violet-600" : "bg-slate-600"}`}
            >
              <span className={`absolute top-0.5 w-6 h-6 rounded-full bg-white shadow transition-all ${notificationsEnabled ? "left-7" : "left-0.5"}`} />
            </button>
          </div>
          {notificationsEnabled && (
            <div>
              <label className="text-xs font-semibold text-muted-foreground mb-2 block">Erinnerungszeit</label>
              <div className="flex flex-wrap gap-2">
                {REMINDER_OPTIONS.map(t => (
                  <button
                    key={t}
                    onClick={() => { Sounds.tap(); setReminderTime(t); }}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                      reminderTime === t ? "bg-violet-600 text-white" : "bg-white/5 border border-white/10 text-muted-foreground"
                    }`}
                  >
                    {t}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </Section>

      {/* Speichern */}
      <button
        onClick={() => { Sounds.tap(); handleSave(); }}
        disabled={saving}
        className="w-full py-3.5 rounded-2xl bg-violet-600 text-white font-black text-sm disabled:opacity-50 flex items-center justify-center gap-2"
      >
        {saving ? "Speichern..." : <><Check className="w-4 h-4" /> Änderungen speichern</>}
      </button>

      {/* Rechtliches */}
      <Section title="Rechtliches & Datenschutz" icon={Shield}>
        <div className="space-y-1">
          <Link to="/Terms" className="flex items-center justify-between py-2.5 hover:text-foreground transition-colors">
            <span className="text-sm text-muted-foreground">AGB & Nutzungsbedingungen</span>
            <ChevronRight className="w-4 h-4 text-muted-foreground" />
          </Link>
          <div className="border-t border-white/5" />
          <button className="flex items-center justify-between w-full py-2.5 hover:text-foreground transition-colors">
            <span className="text-sm text-muted-foreground">Datenschutzerklärung</span>
            <ChevronRight className="w-4 h-4 text-muted-foreground" />
          </button>
          <div className="border-t border-white/5" />
          <button className="flex items-center justify-between w-full py-2.5 hover:text-foreground transition-colors">
            <span className="text-sm text-muted-foreground">Impressum</span>
            <ChevronRight className="w-4 h-4 text-muted-foreground" />
          </button>
        </div>
      </Section>

      {/* Konto-Aktionen */}
      <div className="space-y-2 pt-2">
        <button
          onClick={() => { Sounds.tap(); base44.auth.logout("/"); }}
          className="w-full py-3.5 rounded-2xl text-sm font-semibold text-red-400 hover:bg-red-950/30 border border-transparent hover:border-red-900/40 transition-all flex items-center justify-center gap-2"
        >
          <LogOut className="w-4 h-4" /> Abmelden
        </button>
        <p className="text-[10px] text-muted-foreground text-center">Melius v1.0 · Made with ❤️</p>
      </div>
    </div>
  );
}

function Section({ title, icon: Icon, children }) {
  return (
    <div className="bg-card border border-white/10 rounded-2xl p-4 space-y-3">
      <div className="flex items-center gap-2">
        <Icon className="w-4 h-4 text-violet-400" />
        <p className="text-xs font-bold text-muted-foreground uppercase tracking-widest">{title}</p>
      </div>
      {children}
    </div>
  );
}