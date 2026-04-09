# Melius – Migrationsarchitektur

> Stand: April 2026

Diese Datei dokumentiert den aktuellen Abstraktionsstand der App und erklärt,
welche Schritte für eine vollständige Migration von Base44 auf eigene Infrastruktur nötig sind.

---

## Architekturübersicht

```
Frontend (React + Vite)
    │
    ├── pages/           → UI-Schicht, KEINE direkte Backend-Logik
    ├── components/      → Wiederverwendbare UI-Komponenten
    ├── hooks/           → React-Hooks (nur UI-State)
    ├── lib/             → Business-Logik (questGenerator, rewardHandler, etc.)
    │
    └── services/        ← EINZIGE SCHICHT MIT EXTERNEN ABHÄNGIGKEITEN
            │
            ├── config.js        → Steuert alle Provider per Variable
            ├── db.js            → Datenbankzugriff (Repositories)
            ├── auth.js          → Authentifizierung
            ├── ai.js            → KI / LLM-Aufrufe
            ├── email.js         → E-Mail-Versand
            ├── storage.js       → Datei-Speicherung
            └── functions.js     → Backend-Funktionsaufrufe
```

---

## Status: Was ist bereits abstrahiert?

| Bereich              | Status       | Relevante Datei         | Migrationsaktion                              |
|----------------------|--------------|-------------------------|-----------------------------------------------|
| Datenbank / Entities | ✅ Abstrahiert | `services/db.js`        | `API_PROVIDER = "custom"` in `config.js`      |
| Authentifizierung    | ✅ Abstrahiert | `services/auth.js`      | `AUTH_PROVIDER = "supabase"` in `config.js`   |
| KI / LLM             | ✅ Abstrahiert | `services/ai.js`        | Nur `functions/aiInvoke.js` ändern            |
| E-Mail               | ✅ Abstrahiert | `services/email.js`     | `VITE_EMAIL_PROVIDER = "resend"`              |
| Dateispeicherung     | ✅ Abstrahiert | `services/storage.js`   | `VITE_STORAGE_PROVIDER = "s3"`                |
| Backend-Funktionen   | ✅ Abstrahiert | `services/functions.js` | `invoke()` gegen eigene REST-Endpunkte tauschen |
| Business-Logik       | ✅ Abstrahiert | `lib/` Ordner           | Keine Änderung nötig                          |
| UI-Komponenten       | ✅ Sauber      | `pages/`, `components/` | Nur Services nutzen, kein direktes SDK        |

---

## Was ist noch Base44-abhängig?

| Bereich                    | Datei                     | Beschreibung                                                          |
|----------------------------|---------------------------|-----------------------------------------------------------------------|
| SDK-Client                 | `api/base44Client.js`     | Base44 SDK-Initialisierung. Bei Migration durch eigenen Client ersetzen. |
| App-Parameter              | `lib/app-params.js`       | Liest Base44-spezifische App-ID. Durch Env-Vars ersetzen.            |
| Auth-Kontext               | `lib/AuthContext.jsx`     | Verwendet Base44 Auth intern — durch eigenen AuthContext ersetzen.    |
| Realtime-Subscriptions     | `services/db.js`          | `subscribe()` im Custom-Repo als Stub (WebSocket/SSE nötig).         |
| Backend-Funktionen Hosting | `functions/`              | Deno-Funktionen auf Base44. → AWS Lambda / GCF portieren.            |
| Automationen / Scheduling  | Base44 Dashboard          | Cron-Jobs auf Base44. → Externe Scheduler nötig (Vercel Cron, etc.). |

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
| active_booster        | string    | Aktiver Booster-Typ                       |
| booster_expires       | string    | Ablaufzeit des Boosters                   |
| streak_shield_available | boolean | Streak-Shield vorhanden                   |
| active_companion_id   | string    | ID des aktiven Begleiters (UserCharacter) |
| reminder_time         | string    | Erinnerungszeit (HH:MM)                   |
| onboarding_complete   | boolean   | Onboarding abgeschlossen                  |

**Beziehungen:** UserProfile.active_companion_id → UserCharacter.id

---

### Quest
Tägliche Quests des Nutzers (KI-generiert oder System).

| Feld             | Typ     | Beschreibung                              |
|------------------|---------|-------------------------------------------|
| user_email       | string  | Nutzer-Referenz                           |
| date             | string  | YYYY-MM-DD                                |
| category         | string  | z.B. fitness, lernen, achtsamkeit         |
| title            | string  | Quest-Titel                               |
| description      | string  | Beschreibung                              |
| difficulty       | string  | effortless / everyday / hard / unbreakable |
| duration_minutes | number  | Dauer in Minuten                          |
| coin_reward      | number  | Coin-Belohnung (300–1500)                 |
| xp_reward        | number  | XP-Belohnung                              |
| status           | string  | pending / in_progress / completed         |
| source           | string  | system / ai                               |
| is_adaptive      | boolean | KI-personalisierte Adaptiv-Quest          |
| completed_at     | string  | ISO-Timestamp bei Abschluss               |

**Beziehungen:** Quest.user_email → User.email

---

### DailyChallenge
Tägliche Challenges (Coach-generiert, Coach-Seite).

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
| note               | string | Nutzernotiz                            |
| proof_url          | string | Beweis-URL (Foto etc.)                 |

**Beziehungen:** DailyChallenge.template_id → ChallengeTemplate.id

---

### ChallengeTemplate
Template-Pool für Challenges (Admin-gepflegt).

| Feld             | Typ      | Beschreibung                            |
|------------------|----------|-----------------------------------------|
| title            | string   | Template-Titel                          |
| description      | string   | Beschreibung                            |
| category         | string   | Fitness / Lernen / etc.                 |
| estimated_minutes | number  | Standarddauer                           |
| difficulty       | string   | leicht / mittel / schwer                |
| base_coin_reward | number   | Basis-Coins                             |
| base_xp_reward   | number   | Basis-XP                                |
| tags             | string[] | Tags für Filterung                      |
| active           | boolean  | Aktiv/Inaktiv                           |

---

### CalendarGoal
Nutzer-Termine und Ziele im Kalender.

| Feld             | Typ     | Beschreibung                              |
|------------------|---------|-------------------------------------------|
| user_email       | string  | Nutzer-Referenz                           |
| title            | string  | Titel des Termins                         |
| description      | string  | Details                                   |
| date             | string  | YYYY-MM-DD                                |
| time             | string  | HH:MM (optional)                          |
| type             | string  | termin / ziel / pruefung / event / etc.   |
| priority         | string  | niedrig / mittel / hoch                   |
| prep_days        | number  | Vorbereitungstage                         |
| related_category | string  | Kategorie für Quest-Vorbereitung          |
| has_prep_plan    | boolean | Hat aktiven KI-Vorbereitungsplan          |
| prep_plan_id     | string  | Referenz auf EventPrepPlan                |

**Beziehungen:** CalendarGoal.prep_plan_id → EventPrepPlan.id

---

### EventPrepPlan
KI-generierter Vorbereitungsplan für ein Event.

| Feld                | Typ      | Beschreibung                        |
|---------------------|----------|-------------------------------------|
| user_email          | string   | Nutzer-Referenz                     |
| goal_id             | string   | Referenz auf CalendarGoal           |
| goal_title          | string   | Titel des Events                    |
| goal_date           | string   | Datum des Events (YYYY-MM-DD)       |
| goal_type           | string   | Typ des Events                      |
| prep_start_date     | string   | Beginn der Vorbereitung             |
| prep_end_date       | string   | Letzter Vorbereitungstag            |
| prep_duration_days  | number   | Anzahl Vorbereitungstage            |
| intensity           | string   | leicht / moderat / intensiv         |
| ai_analysis         | string   | KI-Analyse                          |
| suggested_categories | string[] | Vorgeschlagene Kategorien          |
| quest_plan          | object[] | Geplante Quests pro Tag             |
| completed_quest_count | number | Abgeschlossene Quests               |
| total_quest_count   | number   | Gesamte Quests im Plan              |
| status              | string   | active / completed / cancelled      |
| user_feedback       | string   | Nutzerfeedback zur Intensität       |

**Beziehungen:** EventPrepPlan.goal_id → CalendarGoal.id

---

### WeeklyGoal
Wochenziele für den Nutzer.

| Feld        | Typ    | Beschreibung                        |
|-------------|--------|-------------------------------------|
| user_email  | string | Nutzer-Referenz                     |
| week        | string | ISO-Woche (z.B. 2026-W15)           |
| title       | string | Ziel-Titel                          |
| description | string | Beschreibung                        |
| target      | number | Zielwert (z.B. 5 Quests)            |
| progress    | number | Aktueller Fortschritt               |
| category    | string | Kategorie (optional)                |
| type        | string | quests / streak / category / xp     |
| coin_reward | number | Bonus bei Abschluss                 |
| xp_reward   | number | XP-Bonus                            |
| status      | string | active / completed / failed         |

---

### Achievement
Freigeschaltete Achievements des Nutzers.

| Feld        | Typ    | Beschreibung              |
|-------------|--------|---------------------------|
| user_email  | string | Nutzer-Referenz           |
| key         | string | Eindeutiger Achievement-Key |
| title       | string | Titel                     |
| description | string | Beschreibung              |
| emoji       | string | Icon-Emoji                |
| rarity      | string | common / rare / epic / legendary |
| unlocked_at | string | Freischalt-Timestamp      |
| bonus_coins | number | Bonus-Coins               |
| bonus_xp    | number | Bonus-XP                  |

---

### Character
Globale Charakter-Definitionen (Admin-gepflegt).

| Feld        | Typ    | Beschreibung                    |
|-------------|--------|---------------------------------|
| name        | string | Charaktername                   |
| role        | string | Rolle (z.B. Krieger, Weiser)    |
| rarity      | string | common / rare / epic / legendary |
| description | string | Persönlichkeitsbeschreibung     |
| stage       | number | Evolutionsstufe (1–3)           |
| emoji       | string | Charakter-Emoji                 |
| category    | string | Zugehörige Kategorie            |
| unlock_level | number | Benötigtes Level               |
| personality | string | Persönlichkeitstyp              |
| strength    | string | Stärke                          |
| weakness    | string | Schwäche                        |

---

### UserCharacter
Charaktere im Besitz des Nutzers.

| Feld              | Typ    | Beschreibung                    |
|-------------------|--------|---------------------------------|
| user_email        | string | Nutzer-Referenz                 |
| character_id      | string | Referenz auf Character          |
| character_name    | string | Charaktername (denormalisiert)  |
| rarity            | string | Seltenheit                      |
| evolution_stage   | number | Aktuelle Evolutionsstufe        |
| obtained_via      | string | pull / level_reward / event     |
| bond_xp           | number | Verbindungs-XP                  |
| quests_together   | number | Gemeinsame Quests               |
| minutes_together  | number | Gemeinsame Minuten              |

**Beziehungen:** UserCharacter.character_id → Character.id, UserProfile.active_companion_id → UserCharacter.id

---

### SkillNode
Globale Skill-Baum-Knoten (Admin-gepflegt).

| Feld        | Typ    | Beschreibung              |
|-------------|--------|---------------------------|
| name        | string | Skill-Name                |
| description | string | Beschreibung              |
| category    | string | fitness / lernen / etc.   |
| icon        | string | Icon                      |
| order       | number | Reihenfolge               |
| max_level   | number | Max. Level                |
| xp_per_level | number | XP pro Level             |

---

### SkillProgress
Fortschritt des Nutzers in Skill-Nodes.

| Feld       | Typ    | Beschreibung            |
|------------|--------|-------------------------|
| user_email | string | Nutzer-Referenz         |
| node_id    | string | Referenz auf SkillNode  |
| category   | string | Kategorie               |
| xp         | number | Gesammelte XP           |
| level      | number | Aktuelles Level         |

---

### VirtualItem
Shop-Artikel (Coins-Shop).

| Feld          | Typ     | Beschreibung                        |
|---------------|---------|-------------------------------------|
| name          | string  | Artikelname                         |
| description   | string  | Beschreibung                        |
| type          | string  | booster / streak_schutz / skin / komfort |
| price_coins   | number  | Preis in Coins (200.000–300.000)    |
| price_eur     | number  | Preis in EUR (für Premium-Waren)    |
| effect        | object  | Effekt-JSON                         |
| icon          | string  | Icon-Emoji                          |
| is_cosmetic   | boolean | Rein kosmetisch                     |
| active        | boolean | Im Shop verfügbar                   |

---

### Inventory
Nutzer-Inventar (gekaufte Items).

| Feld       | Typ    | Beschreibung          |
|------------|--------|-----------------------|
| user_email | string | Nutzer-Referenz       |
| item_id    | string | Referenz auf VirtualItem |
| item_name  | string | Name (denormalisiert) |
| quantity   | number | Anzahl                |

---

### Transaction
Coin-Transaktionshistorie.

| Feld       | Typ    | Beschreibung                        |
|------------|--------|-------------------------------------|
| user_email | string | Nutzer-Referenz                     |
| type       | string | earn / spend / purchase / adjust    |
| amount     | number | Betrag                              |
| reason     | string | Grund                               |
| related_id | string | Referenz (Quest-ID, Item-ID, etc.)  |

---

### Product
Physische/externe Produkte (späterer Waren-Shop).

| Feld          | Typ     | Beschreibung              |
|---------------|---------|---------------------------|
| title         | string  | Produktname               |
| description   | string  | Beschreibung              |
| category      | string  | Kategorie                 |
| price_eur     | number  | Preis in EUR              |
| image_url     | string  | Produktbild-URL           |
| source        | string  | mock / external           |
| external_id   | string  | Externe Produkt-ID        |
| rating        | number  | Bewertung                 |
| delivery_days | number  | Lieferdauer               |
| active        | boolean | Verfügbar                 |

---

### Order
Bestellungen (physische Waren).

| Feld             | Typ     | Beschreibung                    |
|------------------|---------|-------------------------------------|
| user_email       | string  | Nutzer-Referenz                 |
| status           | string  | pending / paid / shipped / delivered / cancelled |
| items            | object[]| Bestellpositionen               |
| total_amount     | number  | Gesamtbetrag                    |
| currency         | string  | EUR                             |
| shipping_address | object  | Lieferadresse                   |

---

### Message
Direkte Nachrichten zwischen Nutzern.

| Feld            | Typ     | Beschreibung          |
|-----------------|---------|-----------------------|
| sender_email    | string  | Sender-Referenz       |
| sender_name     | string  | Sendername            |
| recipient_email | string  | Empfänger-Referenz    |
| content         | string  | Nachrichteninhalt     |
| read            | boolean | Gelesen               |

---

### Friendship
Freundschafts-Verbindungen zwischen Nutzern.

| Feld             | Typ    | Beschreibung              |
|------------------|--------|---------------------------|
| requester_email  | string | Anfragender Nutzer        |
| recipient_email  | string | Empfangender Nutzer       |
| status           | string | pending / accepted        |

---

### Coupon / UserCoupon
Rabattcoupons und Nutzer-Coupons.

| Feld              | Typ     | Beschreibung                |
|-------------------|---------|-----------------------------|
| code              | string  | Coupon-Code                 |
| title             | string  | Titel                       |
| discount_percent  | number  | Rabatt in Prozent           |
| expires_at        | string  | Ablaufdatum                 |
| streak_requirement | number | Benötigte Streak-Tage      |
| active            | boolean | Aktiv                       |

---

### PlannedChallenge
Vom Nutzer im Kalender geplante Challenges.

| Feld             | Typ    | Beschreibung          |
|------------------|--------|-----------------------|
| user_email       | string | Nutzer-Referenz       |
| template_id      | string | Template-Referenz     |
| title            | string | Titel                 |
| planned_date     | string | YYYY-MM-DD            |
| estimated_minutes | number | Dauer                |
| status           | string | planned / done / skipped |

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
Product ───────────→ Order.items (1:n)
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
4. `lib/AuthContext.jsx` durch eigenen AuthContext ersetzen
5. Login-Flow in Landing-Page anpassen

### Schritt 3 – AI migrieren
1. Eigenen AI-Proxy-Endpunkt aufsetzen (schützt API-Keys)
2. `functions/aiInvoke.js` → Port nach Node.js Lambda / eigenes Backend
3. `services/ai.js` bleibt unverändert – nur Endpunkt-URL ändern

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

## Relevanzte Dateien für die Migration

```
services/
├── config.js       ← EINZIGER Hauptänderungspunkt bei Migration
├── db.js           ← Repo-Factory (base44 ↔ custom REST)
├── auth.js         ← Auth-Adapter (base44 ↔ supabase ↔ firebase ↔ custom)
├── ai.js           ← LLM-Adapter (nur Endpoint-URL wechseln)
├── email.js        ← E-Mail-Adapter (base44 ↔ resend ↔ custom)
├── storage.js      ← Storage-Adapter (base44 ↔ s3 ↔ supabase)
└── functions.js    ← Backend-Funktions-Adapter

api/
└── base44Client.js ← Bei Migration: durch eigenen API-Client ersetzen

lib/
├── rewardHandler.js       ← Reine Business-Logik ✅ migrationsfrei
├── questGenerator.js      ← Reine Business-Logik ✅ migrationsfrei
├── questTemplates.js      ← Statische Daten ✅ migrationsfrei
├── achievements.js        ← Reine Business-Logik ✅ migrationsfrei
├── weeklyGoals.js         ← Reine Business-Logik ✅ migrationsfrei
├── characters.js          ← Statische Daten ✅ migrationsfrei
└── sounds.js              ← Browser Web Audio API ✅ migrationsfrei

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
| AuthContext ersetzen             | 0.5 Tage  |
| Realtime-Subscriptions           | 1 Tag     |
| Scheduling / Automationen        | 1 Tag     |
| **Gesamt (Schätzung)**           | **5–7 Tage** |

> Die App ist so strukturiert, dass UI, Business-Logik und Daten vollständig getrennt sind.
> Der einzige kritische Einstiegspunkt ist `services/config.js` für alle Provider-Wechsel.