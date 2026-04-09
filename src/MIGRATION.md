# Melius – Migrationsarchitektur

> Stand: April 2026 — vollständig aktualisiert

Diese Datei dokumentiert den Abstraktionsstand und die Schritte für eine vollständige Migration von Base44 auf eigene Infrastruktur.

---

## Architekturübersicht

```
Frontend (React + Vite)
    │
    ├── pages/           → UI-Schicht, KEINE direkte Backend-Logik
    ├── components/      → Wiederverwendbare UI-Komponenten
    │
    ├── lib/             → Business-Logik (questGenerator, rewardHandler…)
    │        └── AuthContext.jsx  → Auth-Zustand (nutzt nur services/auth.js)
    │
    └── services/        ← EINZIGE SCHICHT MIT EXTERNEN ABHÄNGIGKEITEN
            │
            ├── config.js        → Steuert alle Provider per Variable
            ├── db.js            → Datenbankzugriff (Repositories)
            ├── auth.js          → Auth-Adapter (base44 / supabase / firebase / custom)
            ├── ai.js            → KI / LLM-Aufrufe (nur externe OpenAI-API)
            ├── email.js         → E-Mail-Versand
            ├── storage.js       → Datei-Speicherung
            └── functions.js     → Backend-Funktionsaufrufe
```

---

## Status: Was ist bereits abstrahiert?

| Bereich              | Status          | Relevante Datei          | Migrationsaktion                              |
|----------------------|-----------------|--------------------------|-----------------------------------------------|
| Datenbank / Entities | ✅ Abstrahiert  | `services/db.js`         | `API_PROVIDER = "custom"` in `config.js`      |
| Authentifizierung    | ✅ Abstrahiert  | `services/auth.js`       | `AUTH_PROVIDER = "supabase"` in `config.js`   |
| Auth-Kontext         | ✅ Abstrahiert  | `lib/AuthContext.jsx`    | Kein Base44-Import mehr — läuft über `services/auth.js` |
| KI / LLM             | ✅ Abstrahiert  | `services/ai.js`         | Nur `functions/aiInvoke.js` ändern            |
| E-Mail               | ✅ Abstrahiert  | `services/email.js`      | `VITE_EMAIL_PROVIDER = "resend"`              |
| Dateispeicherung     | ✅ Abstrahiert  | `services/storage.js`    | `VITE_STORAGE_PROVIDER = "s3"`                |
| Backend-Funktionen   | ✅ Abstrahiert  | `services/functions.js`  | `invoke()` gegen eigene REST-Endpunkte tauschen |
| Business-Logik       | ✅ Migrationsfrei | `lib/` Ordner           | Keine Änderung nötig                          |
| UI-Komponenten       | ✅ Sauber       | `pages/`, `components/`  | Nutzen nur Services – kein direktes SDK       |

---

## Was ist noch Base44-abhängig?

| Bereich                    | Datei                     | Beschreibung                                                          |
|----------------------------|---------------------------|-----------------------------------------------------------------------|
| SDK-Client                 | `api/base44Client.js`     | Base44 SDK-Initialisierung. Bei Migration durch eigenen Client ersetzen. |
| App-Parameter              | `lib/app-params.js`       | Liest Base44-spezifische App-ID. Durch Env-Vars ersetzen.            |
| DB-Provider (aktiv)        | `services/db.js`          | `API_PROVIDER = "base44"` aktiv — ein Variablen-Wechsel genügt.     |
| Auth-Provider (aktiv)      | `services/auth.js`        | `AUTH_PROVIDER = "base44"` aktiv — ein Variablen-Wechsel genügt.    |
| Realtime-Subscriptions     | `services/db.js`          | `subscribe()` im Custom-Repo als Stub (WebSocket/SSE nötig).         |
| Backend-Funktionen Hosting | `functions/`              | Deno-Funktionen auf Base44. → AWS Lambda / GCF portieren.            |
| Automationen / Scheduling  | Base44 Dashboard          | Cron-Jobs auf Base44. → Externe Scheduler nötig (Vercel Cron, etc.). |

---

## Was wurde refaktoriert (April 2026)

### lib/AuthContext.jsx — komplett entkoppelt
**Vorher:** Direkte Imports von `@base44/sdk` und direkte Aufrufe von `base44.auth.*`
**Nachher:** Nur noch `import auth from '@/services/auth'` — vollständig abstrahiert

Entfernte direkte Abhängigkeiten:
- `import { base44 } from '@/api/base44Client'` → weg
- `import { createAxiosClient } from '@base44/sdk/dist/utils/axios-client'` → weg
- Direkte `base44.auth.me()` Aufrufe → `auth.me()` via service
- Direkte `base44.auth.logout()` → `auth.logout()` via service
- Base44-spezifischer App-Settings-Check (`/api/apps/public/...`) → vereinfacht

---

## Datenmodell (alle Entities)

### UserProfile
Speichert das Nutzerprofil mit Gamification-Daten.

| Feld                  | Typ       | Beschreibung                              |
|-----------------------|-----------|-------------------------------------------|
| display_name          | string    | Anzeigename                               |
| user_id               | string    | Öffentliche ID (z.B. #hero1234)           |
| goals                 | string[]  | Gewählte Kategorien                       |
| personal_goals_text   | string    | Freitext: Persönliche Ziele               |
| daily_minutes         | number    | Zeitbudget pro Tag in Minuten             |
| difficulty            | string    | leicht / mittel / schwer                  |
| personal_text         | string    | Freitext zu Problemen / Wünschen          |
| ai_analysis           | object    | KI-Analyse beim Onboarding                |
| coin_balance          | number    | Aktuelles Coin-Guthaben                   |
| current_streak        | number    | Aktuelle Streak-Tage                      |
| best_streak           | number    | Beste Streak                              |
| last_completed_date   | string    | YYYY-MM-DD des letzten Abschlusses        |
| total_xp              | number    | Gesamte XP                                |
| level                 | number    | Aktuelles Level                           |
| is_premium            | boolean   | Premium-Status                            |
| rerolls_today         | number    | Rerolls heute (max 3)                     |
| reroll_date           | string    | Datum des letzten Reroll-Resets           |
| active_companion_id   | string    | ID des aktiven Begleiters (UserCharacter) |
| reminder_time         | string    | Erinnerungszeit (HH:MM)                   |
| onboarding_complete   | boolean   | Onboarding abgeschlossen                  |

---

### Quest
Tägliche Quests des Nutzers (KI-generiert oder System).

| Feld             | Typ     | Beschreibung                                    |
|------------------|---------|-------------------------------------------------|
| user_email       | string  | Nutzer-Referenz                                 |
| date             | string  | YYYY-MM-DD                                      |
| category         | string  | z.B. fitness, lernen, achtsamkeit               |
| title            | string  | Quest-Titel                                     |
| description      | string  | Beschreibung                                    |
| difficulty       | string  | effortless / everyday / hard / unbreakable      |
| duration_minutes | number  | Dauer in Minuten                                |
| coin_reward      | number  | Coin-Belohnung (300–1500)                       |
| xp_reward        | number  | XP-Belohnung                                    |
| has_timer        | boolean | true = fokussierte Session, false = Gelegenheit |
| quest_type       | string  | timer / opportunity / daily                     |
| status           | string  | pending / in_progress / completed               |
| source           | string  | system / ai                                     |
| is_adaptive      | boolean | KI-personalisierte Adaptiv-Quest                |
| completed_at     | string  | ISO-Timestamp bei Abschluss                     |
| started_at       | string  | ISO-Timestamp bei Start (Timer-Quests)          |

---

### DailyChallenge
Tägliche Challenges (Coach-Seite).

| Feld               | Typ    | Beschreibung                           |
|--------------------|--------|----------------------------------------|
| user_email         | string | Nutzer-Referenz                        |
| date               | string | YYYY-MM-DD                             |
| template_id        | string | Referenz auf ChallengeTemplate         |
| title              | string | Challenge-Titel                        |
| description        | string | Beschreibung                           |
| category           | string | Kategorie                              |
| estimated_minutes  | number | Geschätzte Dauer                       |
| difficulty         | string | leicht / mittel / schwer               |
| coin_reward        | number | Coin-Belohnung                         |
| xp_reward          | number | XP-Belohnung                           |
| coach_note         | string | Persönliche Coach-Nachricht            |
| status             | string | pending / in_progress / completed / skipped |
| completed_at       | string | ISO-Timestamp                          |

---

### CalendarGoal / EventPrepPlan / WeeklyGoal / Achievement
→ Schemas in `entities/*.json` dokumentiert.

---

## Entity-Beziehungsdiagramm

```
User ──────────── UserProfile (1:1)
                       │
                       ├── active_companion_id ──→ UserCharacter
                       │
UserProfile ──────── Quest (1:n, per date+category)
UserProfile ──────── DailyChallenge (1:n, per date)
UserProfile ──────── WeeklyGoal (1:n, per week)
UserProfile ──────── Achievement (1:n)
UserProfile ──────── SkillProgress (1:n, per category)
UserProfile ──────── Transaction (1:n)
UserProfile ──────── Inventory (1:n)
UserProfile ──────── CalendarGoal (1:n)
UserProfile ──────── UserCharacter (1:n)
UserProfile ──────── Message (1:n, als sender/recipient)
UserProfile ──────── Friendship (1:n)

CalendarGoal ──────→ EventPrepPlan (1:1)
Character ─────────→ UserCharacter (1:n)
SkillNode ─────────→ SkillProgress (1:n)
ChallengeTemplate ─→ DailyChallenge (1:n)
VirtualItem ───────→ Inventory (1:n)
```

---

## Migrationspfad (Schritt für Schritt)

### Schritt 1 – Eigenes Backend aufsetzen
1. REST-API bereitstellen (Node.js / FastAPI / Supabase / etc.)
2. Endpunkte implementieren (Konvention: `services/db.js` Header-Kommentare)
3. In `services/config.js`: `API_PROVIDER = "custom"`
4. `VITE_API_BASE_URL` auf deine Backend-URL setzen

### Schritt 2 – Auth migrieren
1. Auth-Provider wählen (Supabase, Firebase, eigenes JWT)
2. In `services/auth.js` den jeweiligen Provider-Block aktivieren
3. In `services/config.js`: `AUTH_PROVIDER = "supabase"` o.ä.
4. `lib/AuthContext.jsx` bleibt unverändert ✅

### Schritt 3 – AI migrieren
1. Eigenen AI-Proxy-Endpunkt aufsetzen (schützt API-Keys)
2. `functions/aiInvoke.js` → Port nach Node.js Lambda / eigenes Backend
3. `services/ai.js` bleibt unverändert – nur Endpunkt-URL in `functions.js` ändern

### Schritt 4 – E-Mail und Storage
1. E-Mail: `VITE_EMAIL_PROVIDER = "resend"` + `VITE_EMAIL_ENDPOINT` setzen
2. Storage: `VITE_STORAGE_PROVIDER = "s3"` + `VITE_STORAGE_ENDPOINT` setzen

### Schritt 5 – Backend-Funktionen portieren
- `functions/` Deno-Code ist framework-unabhängig
- 1:1 in Node.js / AWS Lambda / Google Cloud Functions übertragbar
- `createClientFromRequest(req)` → durch eigene Auth-Middleware ersetzen

### Schritt 6 – Scheduling / Automationen
- Tägliche Quest-Generierung: Cron-Job täglich 00:00
- Streak-Reset: Täglicher Cron prüft `last_completed_date`
- Entity-Trigger: Webhooks oder Event-Queue (BullMQ, AWS SQS, etc.)

### Schritt 7 – Hosting
- React-Frontend direkt auf **Vercel, Netlify, oder eigenem Server** deploybar
- Standard Vite-Build: `npm run build` → `dist/` Ordner
- Keine Base44-spezifischen Build-Schritte nötig

---

## Relevante Dateien für die Migration

```
services/
├── config.js       ← EINZIGER Hauptänderungspunkt bei Migration
├── db.js           ← Repo-Factory (base44 ↔ custom REST)
├── auth.js         ← Auth-Adapter (base44 ↔ supabase ↔ firebase ↔ custom)
├── ai.js           ← LLM-Adapter (nur Endpoint-URL wechseln)
├── email.js        ← E-Mail-Adapter (base44 ↔ resend ↔ custom)
├── storage.js      ← Storage-Adapter (base44 ↔ s3 ↔ supabase)
└── functions.js    ← Backend-Funktions-Adapter

lib/
├── AuthContext.jsx        ← Kein Base44-Import ✅ migrationsfrei
├── rewardHandler.js       ← Reine Business-Logik ✅ migrationsfrei
├── questGenerator.js      ← Reine Business-Logik ✅ migrationsfrei
├── questTemplates.js      ← Statische Daten ✅ migrationsfrei
├── achievements.js        ← Reine Business-Logik ✅ migrationsfrei
├── weeklyGoals.js         ← Reine Business-Logik ✅ migrationsfrei
├── characters.js          ← Statische Daten ✅ migrationsfrei
└── sounds.js              ← Browser Web Audio API ✅ migrationsfrei

api/
└── base44Client.js ← Letzter verbleibender Base44-Einstiegspunkt
                      → Bei Migration: durch eigenen API-Client ersetzen
                      → Nur noch über services/ angesprochen

functions/
└── aiInvoke.js     ← Deno → Node.js portierbar (< 50 Zeilen)
```

---

## Geschätzter Migrationsaufwand

| Aufgabe                          | Aufwand   |
|----------------------------------|-----------|
| Eigenes Backend + DB-Schema      | 2–3 Tage  |
| Auth-Migration (z.B. Supabase)   | 0.5 Tage  |
| functions/ nach Node.js          | 0.5 Tage  |
| AuthContext — bereits abstrahiert | 0 Tage ✅ |
| Realtime-Subscriptions           | 1 Tag     |
| Scheduling / Automationen        | 1 Tag     |
| **Gesamt (Schätzung)**           | **5–6 Tage** |

> Die App ist so strukturiert, dass UI, Business-Logik und Daten vollständig getrennt sind.
> Der einzige kritische Einstiegspunkt ist `services/config.js` für alle Provider-Wechsel.
> `lib/AuthContext.jsx` ist seit April 2026 vollständig Base44-frei.