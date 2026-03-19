# Melius – Migration Guide

Dieses Dokument beschreibt, wie die App von Base44 auf eine eigene Infrastruktur migriert werden kann.
**Alle Abstraktionsschichten sind bereits implementiert** – es müssen nur die Provider-Variablen in `services/config.js` geändert werden.

---

## Übersicht der Abstraktionsschichten

| Datei               | Zuständigkeit         | Aktueller Provider | Migrations-Provider          |
|---------------------|-----------------------|--------------------|------------------------------|
| `services/config.js`| Zentrale Konfiguration| –                  | –                            |
| `services/db.js`    | Datenbankzugriffe     | Base44 Entities    | Custom REST / Supabase        |
| `services/ai.js`    | KI / LLM-Aufrufe      | Base44 InvokeLLM   | **Gemini AI** / OpenAI        |
| `services/auth.js`  | Authentifizierung     | Base44 Auth        | Supabase / Firebase / Custom  |

---

## Schritt 1 – Eigenes Backend

### 1a. Konfiguration

```js
// services/config.js
export const API_PROVIDER = "custom";
export const API_BASE_URL = "https://api.melius-app.de/v1";
```

### 1b. REST-Endpunkte (dein Backend muss diese bereitstellen)

```
GET    /{entity}           → Liste aller Records (Query: sort, limit, ...filter)
GET    /{entity}/:id       → Einzelner Record
POST   /{entity}           → Erstellen
POST   /{entity}/bulk      → Bulk-Erstellen
PATCH  /{entity}/:id       → Update
DELETE /{entity}/:id       → Löschen
```

**Entities:**
- userprofile, dailychallenge, challengetemplate, transaction
- inventory, product, order, coupon, usercoupon
- virtualitem, skillnode, skillprogress, plannedchallenge
- message, friendship

**Automatische Felder (jede Entity):**
- `id` (UUID), `created_date`, `updated_date`, `created_by` (email)

---

## Schritt 2 – Gemini AI aktivieren

### 2a. Konfiguration

```js
// services/config.js
export const AI_PROVIDER   = "gemini";
export const GEMINI_MODEL  = "gemini-2.0-flash";
export const AI_ENDPOINT   = "https://api.melius-app.de/v1/ai/invoke";
```

### 2b. Backend-Endpunkt `/ai/invoke`

Dein Server ruft Gemini auf und proxied den Request:

```js
// Beispiel (Node.js / Deno)
POST /ai/invoke
Body: {
  prompt: string,
  response_json_schema?: object,   // optional, für JSON-Output
  web_search?: boolean,
  model?: string                   // z.B. "gemini-2.0-flash"
}
Response: { result: string | object }
```

**Gemini API Call (Server-seitig):**
```js
const { GoogleGenerativeAI } = require("@google/generative-ai");
const genai = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
const model = genai.getGenerativeModel({ model: body.model || "gemini-2.0-flash" });

// Mit JSON-Output:
const result = await model.generateContent({
  contents: [{ role: "user", parts: [{ text: body.prompt }] }],
  generationConfig: body.response_json_schema
    ? { responseMimeType: "application/json", responseSchema: body.response_json_schema }
    : {},
});
return { result: body.response_json_schema ? JSON.parse(result.response.text()) : result.response.text() };
```

---

## Schritt 3 – Auth migrieren

### Option A: Supabase

```js
// services/config.js
export const AUTH_PROVIDER = "supabase";
```

Dann `api/supabaseClient.js` anlegen:
```js
import { createClient } from "@supabase/supabase-js";
export const supabase = createClient(
  import.meta.env.VITE_SUPABASE_URL,
  import.meta.env.VITE_SUPABASE_ANON_KEY
);
```

### Option B: Eigenes JWT

```js
export const AUTH_PROVIDER = "custom";
export const API_BASE_URL  = "https://api.melius-app.de/v1";
```

Dein Backend braucht:
```
POST   /auth/login       → { token: string, user: object }
GET    /auth/me          → { id, email, full_name, role }
PATCH  /auth/me          → Update user
POST   /auth/logout      → Session invalidieren
```

---

## Umgebungsvariablen (.env)

```env
VITE_API_BASE_URL=https://api.melius-app.de/v1
VITE_AI_ENDPOINT=https://api.melius-app.de/v1/ai/invoke
VITE_SUPABASE_URL=https://xyz.supabase.co
VITE_SUPABASE_ANON_KEY=...
```

---

## Was sich NICHT ändert

- Alle Pages, Components, und Business-Logik bleiben identisch
- `services/db.js`, `services/ai.js`, `services/auth.js` – nur die Provider-Implementierung tauscht aus
- Das Challenge-Generierungs-System (`lib/challengeGenerator.js`) läuft unverändert mit Gemini
- Gamification-Logik (`lib/rewardHandler.js`) bleibt unverändert