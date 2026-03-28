# Melius – Migrationsarchitektur

> Stand: März 2026

Diese Datei dokumentiert den aktuellen Abstraktionsstand der App und erklärt,
welche Schritte für eine vollständige Migration von Base44 auf eigene Infrastruktur nötig sind.

---

## Architekturübersicht

```
Frontend (React)
    │
    ├── pages/           → UI-Schicht, keine direkte Backend-Logik
    ├── components/      → Wiederverwendbare UI-Komponenten
    ├── hooks/           → React-Hooks (Datenabruf, UI-State)
    │
    └── services/        ← EINZIGE SCHICHT MIT EXTERNEN ABHÄNGIGKEITEN
            │
            ├── config.js        → Steuert alle Provider per Variable
            ├── db.js            → Datenbankzugriff (Repos)
            ├── auth.js          → Authentifizierung
            ├── ai.js            → KI / LLM-Aufrufe
            ├── email.js         → E-Mail-Versand
            ├── storage.js       → Datei-Speicherung
            └── functions.js     → Backend-Funktionsaufrufe
```

---

## Status: Was ist bereits abstrahiert?

| Bereich              | Status | Relevante Datei         | Migrationsaktion                              |
|----------------------|--------|-------------------------|-----------------------------------------------|
| Datenbank / Entities | ✅ Done | `services/db.js`        | `API_PROVIDER = "custom"` in `config.js`      |
| Authentifizierung    | ✅ Done | `services/auth.js`      | `AUTH_PROVIDER = "supabase"` in `config.js`   |
| KI / LLM             | ✅ Done | `services/ai.js`        | `AI_PROVIDER = "gemini"` in `config.js`       |
| E-Mail               | ✅ Done | `services/email.js`     | `VITE_EMAIL_PROVIDER = "resend"`              |
| Dateispeicherung     | ✅ Done | `services/storage.js`   | `VITE_STORAGE_PROVIDER = "s3"`               |
| Backend-Funktionen   | ✅ Done | `services/functions.js` | `invoke()` gegen eigene REST-Endpunkte tauschen |
| Business-Logik       | ✅ Done | `lib/rewardHandler.js`, `lib/coachQuestGenerator.js` | Keine Änderung nötig |

---

## Was ist noch Base44-abhängig?

| Bereich                    | Datei                     | Beschreibung                                                          |
|----------------------------|---------------------------|-----------------------------------------------------------------------|
| SDK-Client                 | `api/base44Client.js`     | Base44 SDK-Initialisierung. Bei Migration durch eigenen Client ersetzen. |
| App-Parameter              | `lib/app-params.js`       | Liest Base44-spezifische App-ID und Token. Durch Env-Vars ersetzen.  |
| Auth-Kontext               | `lib/AuthContext.jsx`     | Verwendet `base44.auth.*` – aber nur indirekt via `services/auth.js`. Kein direkter Eingriff nötig, da auth.js als Adapter dient. |
| Realtime-Subscriptions     | `services/db.js`          | `subscribe()` ist im Custom-Repo als Stub vorbereitet (WebSocket/SSE). |
| Backend-Funktionen Hosting | `functions/`              | Deno-Funktionen laufen auf Base44. → Auf AWS Lambda / GCF portieren.  |
| Automationen / Scheduling  | Base44 Dashboard          | Cron-Jobs und Entity-Trigger laufen auf Base44. → Externe Scheduler nötig. |

---

## Migrationspfad (Schritt für Schritt)

### Schritt 1 – Eigenes Backend aufsetzen
1. REST-API bereitstellen (Node.js / FastAPI / etc.)
2. Endpunkte implementieren (Konvention: `services/db.js` Header)
3. In `services/config.js`: `API_PROVIDER = "custom"`
4. `VITE_API_BASE_URL` auf deine Backend-URL setzen

### Schritt 2 – Auth migrieren
1. Auth-Provider wählen (Supabase, Firebase, eigenes JWT)
2. In `services/auth.js` den jeweiligen Provider-Block aktivieren
3. In `services/config.js`: `AUTH_PROVIDER = "supabase"` (o.ä.)
4. Login-Flow im Frontend anpassen (Landing-Page)

### Schritt 3 – AI migrieren
1. Eigenen AI-Proxy-Endpunkt aufsetzen (schützt API-Keys)
2. In `services/config.js`: `AI_PROVIDER = "gemini"` + `VITE_AI_ENDPOINT` setzen
3. Kein weiterer App-Code nötig

### Schritt 4 – E-Mail und Storage
1. E-Mail: `VITE_EMAIL_PROVIDER = "resend"` + `VITE_EMAIL_ENDPOINT` setzen
2. Storage: `VITE_STORAGE_PROVIDER = "s3"` + `VITE_STORAGE_ENDPOINT` setzen

### Schritt 5 – Backend-Funktionen portieren
- `functions/` Deno-Code ist framework-unabhängig
- Kann 1:1 in Node.js / AWS Lambda / Google Cloud Functions übertragen werden
- Einzig `createClientFromRequest(req)` muss durch eigene Auth-Middleware ersetzt werden

### Schritt 6 – Scheduling / Automationen
- Tägliche Quest-Generierung: Cron-Job täglich um 00:00
- Streak-Reset: Täglicher Cron, prüft `last_completed_date`
- Entity-Trigger: Durch Webhooks oder Event-Queue ersetzen (z.B. BullMQ, AWS SQS)

### Schritt 7 – Hosting
- Das React-Frontend kann direkt auf **Vercel, Netlify, oder eigenem Server** deployed werden
- Keine Base44-spezifischen Build-Schritte nötig (Standard Vite-Build)

---

## Relevante Dateien für die Migration

```
services/
├── config.js       ← EINZIGER Ort, der bei Migration angepasst wird
├── db.js           ← Repo-Factory (base44 ↔ custom)
├── auth.js         ← Auth-Adapter (base44 ↔ supabase ↔ firebase ↔ custom)
├── ai.js           ← LLM-Adapter (base44 ↔ gemini ↔ openai ↔ custom)
├── email.js        ← E-Mail-Adapter (base44 ↔ resend ↔ custom)
├── storage.js      ← Storage-Adapter (base44 ↔ s3 ↔ supabase)
└── functions.js    ← Backend-Funktions-Adapter

api/
└── base44Client.js ← Bei Migration: durch eigenen API-Client ersetzen

lib/
├── rewardHandler.js       ← Reine Business-Logik, keine Base44-Abhängigkeit ✅
├── coachQuestGenerator.js ← Reine Business-Logik, keine Base44-Abhängigkeit ✅
└── characters.js          ← Statische Daten, keine Base44-Abhängigkeit ✅
```

---

## Fazit

Die App ist bereits so strukturiert, dass **nur `services/config.js` geändert werden muss**,
um den Datenbankprovider, Auth-Provider oder AI-Provider zu wechseln.

Die einzige tiefere Migration betrifft:
- `api/base44Client.js` → durch eigenen Client ersetzen
- Backend-Funktionen in `functions/` → auf eigene Serverumgebung portieren
- Automationen/Scheduling → durch externe Cron-Jobs ersetzen