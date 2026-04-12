# Melius – Vollständige Migrationsdokumentation

> Stand: April 2026 — vollständig überarbeitet

Diese Datei dokumentiert den vollständigen Migrationsstatus, alle verbleibenden Base44-Abhängigkeiten,
deren Risiko, Isolation und den konkreten Pfad zur Eigeninfrastruktur.

---

## Architekturübersicht

```
Frontend (React + Vite)
    │
    ├── pages/           → UI-Schicht — KEIN direktes SDK
    ├── components/      → UI-Komponenten — KEIN direktes SDK
    │
    ├── lib/             → Business-Logik (reine Funktionen, migrationsfrei)
    │        └── AuthContext.jsx  → Auth-Zustand (nur services/auth.js)
    │
    ├── services/        ← EINZIGE SCHICHT MIT EXTERNEN ABHÄNGIGKEITEN
    │        ├── config.js        → EINZIGER Konfigurationspunkt für alle Provider
    │        ├── db.js            → Datenbankzugriff (Repository-Pattern)
    │        ├── auth.js          → Auth-Adapter (base44/supabase/firebase/custom)
    │        ├── ai.js            → KI/LLM-Aufrufe (nur über functions.js)
    │        ├── functions.js     → Backend-Funktionen (invoke-Adapter)
    │        ├── email.js         → E-Mail-Versand
    │        ├── storage.js       → Datei-Speicherung
    │        └── mocks/mockDb.js  → In-Memory Mock für Tests ohne Backend
    │
    ├── api/
    │        ├── base44Client.js  → Base44 SDK — LETZTER ISOLATION-PUNKT
    │        └── apiClient.js     → Facade — verhindert direkte base44Client-Imports
    │
    └── functions/       ← Backend-Funktionen (Deno/Base44, portierbar)
             └── aiInvoke.js     → Business-Logik + dünne Hosting-Schicht (klar getrennt)
```

---

## Migrationsstatus — Übersicht

| Bereich                    | Status             | Datei                       | Aufwand für Migration   |
|----------------------------|--------------------|------------------------------|--------------------------|
| UI-Komponenten             | ✅ Migrationsfrei  | `pages/`, `components/`     | 0 — keine Änderung nötig |
| Business-Logik             | ✅ Migrationsfrei  | `lib/` (außer AuthContext)  | 0 — reine Funktionen     |
| Auth-Kontext               | ✅ Migrationsfrei  | `lib/AuthContext.jsx`       | 0 — nur services/auth.js |
| KI / LLM                  | ✅ Abstrahiert     | `services/ai.js`            | Nur Endpunkt-URL ändern  |
| E-Mail                     | ✅ Abstrahiert     | `services/email.js`         | Env-Variable wechseln    |
| Dateispeicherung           | ✅ Abstrahiert     | `services/storage.js`       | Env-Variable wechseln    |
| Backend-Funktionen (Client)| ✅ Abstrahiert     | `services/functions.js`     | `FUNCTIONS_PROVIDER = "custom"` |
| HTTP-Client (zentral)      | ✅ Fertig          | `api/httpClient.js`         | 0 — getToken() anpassen  |
| Supabase-Client-Template   | ✅ Fertig          | `api/supabaseClient.js`     | npm install + Env-Vars   |
| Datenbank / Entities       | ✅ Bereit          | `services/db.js`            | `API_PROVIDER = "custom"` + URL |
| Auth-Provider              | ✅ Bereit          | `services/auth.js`          | `AUTH_PROVIDER = "supabase"` |
| Realtime-Subscriptions     | ⚠️ Polling-Fallback | `services/db.js`           | WebSocket/SSE einbauen   |
| SDK-Client                 | 🔴 Base44-spezifisch | `api/base44Client.js`     | Durch httpClient ersetzen |
| App-Parameter              | 🔴 Base44-spezifisch | `lib/app-params.js`       | Durch Env-Vars ersetzen  |
| Functions-Hosting          | 🔴 Deno/Base44     | `functions/`               | Node.js/Lambda portieren |
| Automationen / Scheduling  | 🔴 Base44 Dashboard | (kein Code)               | Externe Cron-Jobs nötig  |

---

## Rest-Abhängigkeiten — Detail

---

### 🔴 1. SDK-Client (`api/base44Client.js`)

**Was es ist:**
Base44 SDK wird hier initialisiert. Alle Services, die Datenbankzugriff, Auth oder
Backend-Funktionen nutzen, gehen letztendlich durch diesen Client.

**Wo im Code:**
```
api/base44Client.js  ← Initialisierung
api/apiClient.js     ← Facade / Re-Export (verhindert Wildcard-Imports)
services/db.js       ← nutzt base44.entities.*
services/auth.js     ← nutzt base44.auth.*
services/functions.js ← nutzt base44.functions.invoke()
```

**Warum noch vorhanden:**
Aktuell aktiver Provider. Alle anderen Services sind bereits abstrahiert,
aber der Base44-Adapter in auth.js/db.js/functions.js zeigt noch auf diesen Client.

**Kritikalität:** 🔴 Hoch — Kerninfrastruktur

**Migration:**
1. Eigenen HTTP-Client erstellen (z.B. `api/httpClient.js` mit axios/fetch)
2. In `services/db.js`: `API_PROVIDER = "custom"` → nutzt REST-Adapter
3. In `services/auth.js`: `AUTH_PROVIDER = "supabase"` o.ä.
4. In `services/functions.js`: `FUNCTIONS_PROVIDER = "custom"`
5. `api/base44Client.js` kann dann entfernt werden

**Test:** App startet, Login funktioniert, Daten werden geladen — ohne Base44 SDK.

---

### 🔴 2. App-Parameter (`lib/app-params.js`)

**Was es ist:**
Liest Base44-spezifische Parameter (App-ID, Token, Functions-Version) aus URL-Params
und localStorage. Diese werden für die SDK-Initialisierung gebraucht.

**Wo im Code:**
```
lib/app-params.js     ← Base44 Parameter-Logik
api/base44Client.js   ← konsumiert appParams
```

**Warum noch vorhanden:**
Base44 injiziert diese Werte beim Login automatisch per URL-Parameter.
Ohne Base44 ist dieses Modul nicht mehr nötig.

**Kritikalität:** 🔴 Hoch — aber nur bei vollständiger SDK-Ablösung relevant

**Migration:**
- Bei Migration zu eigenem Backend: `lib/app-params.js` komplett entfernen
- Alle Werte (App-ID, Token) durch Standard-Env-Variablen ersetzen:
  ```
  VITE_APP_ID=melius-prod
  VITE_API_BASE_URL=https://api.melius-app.de/v1
  ```
- Kein localStorage-Handling für Tokens mehr nötig (JWT aus Auth-Store)

**Test:** App startet ohne `base44_*`-Keys in localStorage.

---

### ⚠️ 3. Auth-Provider (`services/auth.js`)

**Was es ist:**
Vollständig abstrahierter Auth-Adapter. Aktuell ist `base44Auth` der aktive Provider.
Supabase, Firebase und Custom JWT sind bereits als Stubs vorbereitet.

**Wo im Code:**
```
services/auth.js          ← Adapter (aktiver Provider: base44)
services/config.js        ← AUTH_PROVIDER = "base44" (hier wechseln)
lib/AuthContext.jsx       ← Kein Base44-Import ✅
```

**Warum noch vorhanden:**
`AUTH_PROVIDER = "base44"` in config.js. Kein weiterer Code-Änderung nötig.

**Kritikalität:** ⚠️ Mittel — 1-Zeilen-Wechsel in config.js

**Migration:**
1. Auth-Provider wählen und dessen Stub in `services/auth.js` vervollständigen
2. `AUTH_PROVIDER = "supabase"` in `services/config.js` setzen
3. Fertig — `lib/AuthContext.jsx` bleibt unverändert

**Test:** Login, Logout, `auth.me()` funktionieren mit neuem Provider.

---

### ⚠️ 4. Datenbank-Provider (`services/db.js`)

**Was es ist:**
Repository-Pattern über alle Entities. Aktuell `API_PROVIDER = "base44"`.
Custom REST-Adapter ist vollständig implementiert.

**Wo im Code:**
```
services/db.js       ← Factory (base44Repo / customRepo / mockRepo)
services/config.js   ← API_PROVIDER = "base44" (hier wechseln)
```

**Kritikalität:** ⚠️ Mittel — Adapter vorhanden, Backend muss REST-Endpunkte bereitstellen

**Endpunkt-Konvention (für eigenes Backend):**
```
GET    /userprofile              → list()
GET    /userprofile?created_by=x → filter()
GET    /userprofile/:id          → get()
POST   /userprofile              → create()
POST   /userprofile/bulk         → bulkCreate()
PATCH  /userprofile/:id          → update()
DELETE /userprofile/:id          → delete()
```

**Mock-Modus verfügbar:**
```js
// services/config.js
export const API_PROVIDER = "mock";
// → nutzt services/mocks/mockDb.js (In-Memory, keine Netzwerkanfragen)
```

**Migration:**
1. REST-Backend aufsetzen (Supabase PostgREST, eigenes Node.js, FastAPI, etc.)
2. `API_PROVIDER = "custom"` + `VITE_API_BASE_URL = "https://..."` setzen
3. Fertig — alle Repository-Aufrufe funktionieren unverändert

**Test:** `UserProfileRepo.filter(...)` gibt Daten zurück ohne Base44.

---

### ⚠️ 5. Realtime-Subscriptions (`services/db.js → subscribe()`)

**Was es ist:**
`subscribe()` ermöglicht Live-Updates in der Community/Messaging-Seite.
Im Base44-Modus: vollständige Realtime-Unterstützung via Base44 SDK.
Im Custom-Modus: **Polling-Fallback** (alle 5 Sekunden, erkennt Datenänderungen).

**Wo im Code:**
```
services/db.js         → base44Repo.subscribe() / customRepo.subscribe()
pages/Community.jsx    → MessageRepo.subscribe(cb)
```

**Polling-Fallback (aktuell für custom provider):**
Pollt alle 5 Sekunden, vergleicht JSON-Hash — triggert Callback nur bei echten Änderungen.
Kein WebSocket, keine SSE. Ausreichend für MVP, nicht für Production-Scale.

**Migration → Echte Realtime-Lösung:**

```js
// Option A – Supabase Realtime
const channel = supabase.channel('messages')
  .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'Message' }, cb)
  .subscribe();
return () => supabase.removeChannel(channel);

// Option B – WebSocket (eigener Server)
const ws = new WebSocket(`${WS_BASE_URL}/subscribe/Message`);
ws.onmessage = (e) => cb(JSON.parse(e.data));
return () => ws.close();

// Option C – Server-Sent Events
const es = new EventSource(`${API_BASE_URL}/message/stream`);
es.onmessage = (e) => cb(JSON.parse(e.data));
return () => es.close();
```

**Test:** Nachricht senden → andere Seite empfängt ohne manuelle Aktualisierung.

---

### 🔴 6. Backend-Funktionen Hosting (`functions/`)

**Was es ist:**
Deno-Funktionen, gehostet auf Base44. Aktuell nur `functions/aiInvoke.js`.

**Architektur (bereits refaktoriert):**
```
functions/aiInvoke.js
  ├── BUSINESS-LOGIK (portierbar)
  │     buildRequestBody()  — framework-unabhängig
  │     callOpenAI()        — reiner fetch()-Call
  │     parseResponse()     — reine Datenverarbeitung
  │
  └── HOSTING-SCHICHT (Base44/Deno-spezifisch)
        Deno.serve()                — ersetzen durch Express/Lambda/etc.
        createClientFromRequest()   — ersetzen durch JWT-Middleware
        Deno.env.get()              — ersetzen durch process.env
```

**Migration → Node.js/Express:**
```js
// Express
app.post('/aiInvoke', authMiddleware, async (req, res) => {
  const { prompt, response_json_schema } = req.body;
  const body    = buildRequestBody(prompt, response_json_schema);
  const content = await callOpenAI(body, process.env.OPENAI_API_KEY);
  const result  = parseResponse(content, response_json_schema);
  res.json({ result });
});
```

**Migration → AWS Lambda:**
```js
export const handler = async (event) => {
  const { prompt, response_json_schema } = JSON.parse(event.body);
  const body    = buildRequestBody(prompt, response_json_schema);
  const content = await callOpenAI(body, process.env.OPENAI_API_KEY);
  const result  = parseResponse(content, response_json_schema);
  return { statusCode: 200, body: JSON.stringify({ result }) };
};
```

**Dann in `services/functions.js`:**
```
VITE_FUNCTIONS_PROVIDER=custom
VITE_FUNCTIONS_BASE_URL=https://api.melius-app.de/v1
```

**Test:** KI-Quest-Generierung funktioniert mit eigenem Server.

---

### 🔴 7. Automationen / Scheduling (Base44 Dashboard)

**Was es ist:**
Zeitgesteuerte und event-getriggerte Hintergrundprozesse, die aktuell über das
Base44 Dashboard konfiguriert sind. **Kein Code in diesem Repo** — reine Dashboard-Konfiguration.

**⚠️ Risiko:** Unsichtbare Abhängigkeit — diese Automationen laufen ohne Code-Spur.

**Katalog aller aktiven Automationen:**

| # | Name                         | Trigger                   | Funktion                                         | Daten benötigt                         |
|---|------------------------------|---------------------------|--------------------------------------------------|----------------------------------------|
| 1 | Tägliche Quest-Generierung   | Cron: täglich 00:00 UTC   | Quests für jeden Nutzer für den Tag anlegen      | UserProfile (goals, difficulty)        |
| 2 | Streak-Prüfung               | Cron: täglich 02:00 UTC   | Streak = 0 wenn kein Abschluss gestern           | UserProfile (last_completed_date)      |
| 3 | Wochenziel-Reset             | Cron: Montag 00:00 UTC    | Alte Wochenziele failed, neue anlegen            | WeeklyGoal (week, status, progress)    |
| 4 | Event-Vorbereitungsplan      | Entity-Trigger: CalendarGoal.create | EventPrepPlan + Quest-Plan erstellen   | CalendarGoal, UserProfile              |
| 5 | Tägliche DailyChallenge      | Cron: täglich 01:00 UTC   | ChallengeTemplate wählen + Coach-Note via KI    | UserProfile, ChallengeTemplate         |
| 6 | Seltene Bonus-Events         | Zufällig ~1×/Woche/Nutzer | Rare Achievement oder Coin-Bonus vergeben        | UserProfile, Achievement, Transaction  |

**Migration → Externe Scheduler:**
```
Vercel Cron Jobs:         vercel.json → "crons": [{"path":"/api/daily-quests","schedule":"0 0 * * *"}]
AWS EventBridge:          Rule → Target: Lambda
Supabase Scheduled Jobs:  pg_cron Extension
BullMQ + Redis:           Queue mit Cron-Pattern
GitHub Actions:           Scheduled workflow (für einfache Fälle)
```

**Empfehlung:** Alle Automationen als HTTP POST-Endpunkte implementieren.
Dann kann jeder Scheduler (Cron, Queue, EventBridge) diese Endpunkte aufrufen.

**Test nach Migration:** Jede Automation manuell auslösen → erwartetes Ergebnis prüfen.

---

## Mock / Test-Modus

Die App ist ohne Base44 testbar. Aktivieren mit:

```js
// services/config.js
export const API_PROVIDER  = "mock";
export const AUTH_PROVIDER = "mock"; // nach Hinzufügen in services/auth.js
```

Mock-Implementierung: `services/mocks/mockDb.js`
- In-Memory Store
- Vollständiges CRUD
- `seedMockData()` für Testdaten
- `mockAuth` für Auth-Tests

**Was damit testbar ist:**
- UI-Rendering mit Testdaten
- Business-Logik in `lib/`
- Quest-Generierung
- Reward-Handling
- Navigation / Routing

**Was NICHT mock-testbar ist:**
- KI (echte OpenAI-Calls) → `invokeLLM()` gibt `null` zurück → Fallback-Logik läuft
- E-Mail-Versand
- Echtzeit-Subscriptions

---

## Migrationspfad — Schritt für Schritt

### Priorität und Reihenfolge

```
Schritt 1 — Eigenes Backend (2–3 Tage)         [HÖCHSTE PRIORITÄT]
Schritt 2 — Auth migrieren (0.5 Tage)          [HOCH]
Schritt 3 — AI-Funktion portieren (0.5 Tage)   [MITTEL]
Schritt 4 — Automationen ersetzen (1 Tag)       [MITTEL]
Schritt 5 — Realtime einbauen (1 Tag)           [NIEDRIG — zuletzt]
Schritt 6 — Hosting / Deploy (0.5 Tage)        [ABSCHLUSS]
```

---

### Schritt 1 — Eigenes Backend aufsetzen

1. REST-API bereitstellen (Supabase PostgREST, Node.js/Express, FastAPI, etc.)
2. DB-Schema aus `entities/*.json` übernehmen
3. Endpunkte gemäß Konvention in `services/db.js` Header implementieren
4. In `services/config.js` setzen:
   ```
   API_PROVIDER = "custom"
   VITE_API_BASE_URL = "https://api.melius-app.de/v1"
   ```
5. Test: `UserProfileRepo.list()` gibt echte Daten zurück

**Risiken:**
- Paginierung (Base44 nutzt limit/offset — sicherstellen dass Backend das gleiche tut)
- Datumsformate konsistent halten (ISO-8601)
- `created_by` Feld aus JWT extrahieren (Base44 macht das automatisch)

---

### Schritt 2 — Auth migrieren

**Empfehlung: Supabase Auth** (einfachste Migration, direkte DB-Integration)

1. Supabase-Projekt anlegen
2. In `services/auth.js` den `supabaseAuth`-Block vervollständigen:
   ```js
   import { createClient } from '@supabase/supabase-js';
   const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
   ```
3. In `services/config.js`: `AUTH_PROVIDER = "supabase"`
4. `lib/AuthContext.jsx` bleibt **unverändert** ✅

**Was zu ersetzen ist:**
- `base44.auth.redirectToLogin()` → Supabase OAuth oder eigene Login-Seite
- Token-Speicherung → Supabase kümmert sich automatisch darum

**Test:** Login, Logout, `auth.me()` → User-Objekt mit `{id, email, full_name, role}`

---

### Schritt 3 — AI-Funktion portieren

1. `functions/aiInvoke.js` → Business-Logik-Funktionen kopieren (portierbar)
2. Hosting-Schicht durch Express/Lambda ersetzen (Beispiele in Abschnitt 6 oben)
3. In `services/functions.js` setzen:
   ```
   VITE_FUNCTIONS_PROVIDER=custom
   VITE_FUNCTIONS_BASE_URL=https://api.melius-app.de
   ```
4. OPENAI_API_KEY als Server-Env-Variable setzen

**Test:** Quest-Generierung mit KI funktioniert → `invokeLLM()` gibt Daten zurück

---

### Schritt 4 — Automationen ersetzen

Für jede Automation aus dem Katalog (Abschnitt 7):

1. Endpunkt im Backend implementieren (z.B. `POST /internal/daily-quests`)
2. Authentifizierung: Shared Secret oder API-Key im Header (`X-Cron-Secret`)
3. Cron-Job einrichten (z.B. Vercel Cron, AWS EventBridge)
4. Dashboard-Automation in Base44 deaktivieren

**Empfohlene Reihenfolge:**
1. Streak-Prüfung (einfachste Logik)
2. Tägliche Quest-Generierung (wichtigste)
3. Wochenziel-Reset
4. Event-Vorbereitungsplan (entity-trigger → webhook)
5. DailyChallenge-Generierung
6. Seltene Bonus-Events (kann auch clientseitig berechnet werden)

**Test:** Automation manuell aufrufen → Datenbankzustand entsprechend geändert

---

### Schritt 5 — Realtime einbauen

Nur nötig wenn Echtzeit-Messaging / Live-Updates relevant sind.
Polling-Fallback ist bereits aktiv — funktioniert für MVP.

**Empfehlung: Supabase Realtime** (wenn Supabase als DB)
In `services/db.js → customRepo.subscribe()` den Supabase-Block aktivieren (kommentiert vorhanden).

**Test:** Nachricht senden → Gegenseite empfängt ohne Reload.

---

### Schritt 6 — Hosting / Frontend-Deploy

1. `npm run build` → `dist/` Ordner
2. Auf **Vercel, Netlify, oder eigenem Server** deployen
3. Env-Variablen setzen:
   ```
   VITE_API_BASE_URL=https://api.melius-app.de/v1
   VITE_FUNCTIONS_BASE_URL=https://api.melius-app.de
   VITE_FUNCTIONS_PROVIDER=custom
   ```
4. Base44-Hosting abschalten

**Keine Base44-spezifischen Build-Schritte nötig.**

---

## Testing-Checkliste nach jeder Migrations-Stufe

### Nach Schritt 1 (Backend):
- [ ] Login funktioniert
- [ ] Quests werden geladen
- [ ] Neue Quest wird erstellt (create)
- [ ] Quest-Abschluss wird gespeichert (update)
- [ ] UserProfile wird korrekt geladen und gespeichert
- [ ] Coins / XP werden korrekt aktualisiert

### Nach Schritt 2 (Auth):
- [ ] Login-Flow funktioniert (Redirect → Callback → App)
- [ ] `auth.me()` gibt vollständiges User-Objekt zurück
- [ ] Logout löscht Session
- [ ] App startet nach Browser-Reload ohne Neu-Login

### Nach Schritt 3 (AI):
- [ ] Quest-Generierung mit KI liefert personalisierte Quests
- [ ] Fallback-Quests erscheinen wenn KI nicht erreichbar
- [ ] Onboarding-Analyse funktioniert

### Nach Schritt 4 (Automationen):
- [ ] Tägliche Quests werden um Mitternacht generiert
- [ ] Streak wird korrekt zurückgesetzt
- [ ] Wochenziele werden montags erneuert

### Nach Schritt 5 (Realtime):
- [ ] Nachrichten erscheinen ohne Reload
- [ ] Freundschafts-Updates sichtbar

### Abschluss:
- [ ] Kein `base44` Import mehr in pages/ oder components/
- [ ] Kein `base44` Import mehr in lib/ (außer über services/)
- [ ] App funktioniert vollständig ohne Base44-Session

---

## Geschätzter Migrationsaufwand

| Aufgabe                           | Aufwand      | Risiko   |
|-----------------------------------|--------------|----------|
| Eigenes Backend + DB-Schema       | 2–3 Tage     | Mittel   |
| Auth-Migration (Supabase)         | 0.5 Tage     | Niedrig  |
| AI-Funktion nach Node.js          | 0.5 Tage     | Niedrig  |
| Automationen ersetzen             | 1 Tag        | Niedrig  |
| Realtime-Subscriptions            | 1 Tag        | Niedrig  |
| Frontend-Hosting                  | 0.5 Tage     | Niedrig  |
| **Gesamt (Schätzung)**            | **5–6 Tage** | **Mittel** |

---

## Relevante Dateien — Quick Reference

```
services/config.js        ← EINZIGER Hauptänderungspunkt bei Migration
services/db.js            ← Repo-Factory (base44 ↔ custom ↔ mock)
services/auth.js          ← Auth-Adapter (base44 ↔ supabase ↔ firebase ↔ custom)
services/functions.js     ← Backend-Funktionen + Automations-Katalog
services/ai.js            ← LLM-Adapter (nur Endpunkt-URL wechseln)
services/mocks/mockDb.js  ← In-Memory Mock für Tests

api/base44Client.js       ← Letzter Base44-Einstiegspunkt (bei Migration ersetzen)
api/apiClient.js          ← Facade — nur services/ darf base44Client.js importieren

lib/AuthContext.jsx       ← Kein Base44-Import ✅
lib/rewardHandler.js      ← Reine Business-Logik ✅
lib/questGenerator.js     ← Reine Business-Logik ✅
lib/app-params.js         ← Base44-spezifisch 🔴 → bei Migration entfernen

functions/aiInvoke.js     ← Deno → Business-Logik klar getrennt, portierbar
```

---

> **Fazit:** Die App ist technisch zur Migration bereit.
> Base44 ist weitgehend nur noch Infrastruktur — Hosting, Auth und DB.
> Die gesamte Kernlogik gehört bereits euch.
> Eine Migration ist in 5–6 Tagen realistisch und sicher durchführbar.