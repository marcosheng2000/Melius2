# Migration Guide – Base44 → Eigener Stack

## Überblick

Der Code ist in eine **Service-Schicht** aufgeteilt. Beim Migrieren musst du
**nur die 4 Dateien in `services/`** austauschen — der Rest des Codes bleibt unverändert.

```
services/
  db.js        ← Datenbank-Zugriff (Entities / CRUD)
  auth.js      ← Authentifizierung
  ai.js        ← KI / LLM-Calls
  functions.js ← Backend-Funktionen
```

---

## Schritt 1 – Datenbank migrieren (`services/db.js`)

**Ziel-Stack: Supabase**

```js
// services/db.js – Supabase-Version
import { createClient } from "@supabase/supabase-js";
const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

function makeRepo(tableName) {
  return {
    list:       (sort, limit) => supabase.from(tableName).select("*").order(sort).limit(limit).then(r => r.data),
    filter:     (query) => { let q = supabase.from(tableName).select("*"); Object.entries(query).forEach(([k,v]) => q = q.eq(k, v)); return q.then(r => r.data); },
    get:        (id) => supabase.from(tableName).select("*").eq("id", id).single().then(r => r.data),
    create:     (data) => supabase.from(tableName).insert(data).select().single().then(r => r.data),
    bulkCreate: (items) => supabase.from(tableName).insert(items).select().then(r => r.data),
    update:     (id, data) => supabase.from(tableName).update(data).eq("id", id).then(r => r.data),
    delete:     (id) => supabase.from(tableName).delete().eq("id", id),
    subscribe:  (cb) => { /* Supabase Realtime */ },
  };
}

export const UserProfileRepo    = makeRepo("user_profiles");
export const DailyChallengeRepo = makeRepo("daily_challenges");
// ... etc.
```

---

## Schritt 2 – Auth migrieren (`services/auth.js`)

**Ziel-Stack: Supabase Auth**

```js
// services/auth.js – Supabase Auth Version
import { supabase } from "./supabaseClient";

const auth = {
  me: async () => {
    const { data: { user } } = await supabase.auth.getUser();
    return user;
  },
  isAuthenticated: async () => {
    const { data: { session } } = await supabase.auth.getSession();
    return !!session;
  },
  updateMe: (data) => supabase.auth.updateUser({ data }),
  logout: (redirectUrl) => supabase.auth.signOut().then(() => { if (redirectUrl) window.location.href = redirectUrl; }),
  redirectToLogin: (nextUrl) => { window.location.href = `/login?next=${encodeURIComponent(nextUrl)}`; },
};

export default auth;
```

---

## Schritt 3 – KI migrieren (`services/ai.js`)

**Ziel-Stack: OpenAI direkt**

```js
// services/ai.js – OpenAI Version
export async function invokeLLM({ prompt, responseJsonSchema, webSearch }) {
  const res = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${OPENAI_KEY}` },
    body: JSON.stringify({
      model: "gpt-4o-mini",
      messages: [{ role: "user", content: prompt }],
      response_format: responseJsonSchema ? { type: "json_object" } : undefined,
    }),
  });
  const json = await res.json();
  const content = json.choices[0].message.content;
  return responseJsonSchema ? JSON.parse(content) : content;
}
```

---

## Schritt 4 – Backend Functions (`services/functions.js`)

Ersetze `base44.functions.invoke` mit `fetch()` zu deiner eigenen API:

```js
export async function invoke(name, payload = {}) {
  const res = await fetch(`/api/${name}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  return res.json();
}
```

---

## Was NICHT geändert werden muss

- Alle Pages (`pages/`)
- Alle Components (`components/`)
- Layout
- Business-Logik in `lib/`

## Empfohlener Migrations-Stack

| Bereich     | Empfehlung         |
|-------------|--------------------|
| Datenbank   | Supabase           |
| Auth        | Supabase Auth      |
| KI          | OpenAI API         |
| Backend     | Supabase Edge Functions / Vercel Functions |
| Hosting     | Vercel / Netlify   |