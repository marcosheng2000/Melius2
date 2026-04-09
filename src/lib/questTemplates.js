/**
 * MELIUS – STRUKTURIERTER QUEST-TEMPLATE-POOL
 * ═══════════════════════════════════════════════════════════════════════
 *
 * Jedes Template hat:
 *   id                – eindeutiger Schlüssel
 *   category          – Kategorie
 *   title_template    – Titel mit {count} oder {minutes} Platzhalter
 *   description_template – Beschreibung mit Platzhalter
 *   tags              – für spätere Filterung / Personalisierung
 *   difficulty_min    – minimale interne Schwierigkeit (1–10)
 *   difficulty_max    – maximale interne Schwierigkeit (1–10)
 *   variable_type     – "count" | "minutes" | "pages" | "glasses" | "tasks" | "none"
 *   variable_ranges   – { internalDiff: [min, max] } für Variablenwerte
 *   reward_base_min   – minimale Coin-Belohnung
 *   reward_base_max   – maximale Coin-Belohnung
 *   suggested_tools   – optionale Hilfsmittel
 *   contraindications – schließt Template aus wenn Nutzer-Tag matcht
 *
 * MIGRATION: Dieser Pool kann in eine Datenbank ausgelagert werden.
 * ═══════════════════════════════════════════════════════════════════════
 */

export const QUEST_TEMPLATES = [

  // ── FITNESS ────────────────────────────────────────────────────────────
  {
    id: "fitness_pushups",
    category: "fitness",
    title_template: "Mache {count} Liegestütze",
    description_template: "Steh auf, mach {count} saubere Liegestütze jetzt – Rücken gerade, volle Bewegung.",
    tags: ["kraft", "koerpergewicht", "schnell"],
    difficulty_min: 1, difficulty_max: 7,
    variable_type: "count",
    variable_ranges: { 1:[5,8], 2:[8,12], 3:[12,15], 4:[15,20], 5:[20,25], 6:[25,35], 7:[35,50] },
    reward_base_min: 250, reward_base_max: 700,
    suggested_tools: [],
    contraindications: ["verletzung_schulter", "verletzung_handgelenk"],
  },
  {
    id: "fitness_squats",
    category: "fitness",
    title_template: "Mache {count} Kniebeugen",
    description_template: "{count} Kniebeugen, Rücken gerade, Knie hinter den Zehen – zügig und sauber.",
    tags: ["kraft", "koerpergewicht", "beine"],
    difficulty_min: 1, difficulty_max: 7,
    variable_type: "count",
    variable_ranges: { 1:[10,15], 2:[15,20], 3:[20,30], 4:[30,40], 5:[40,50], 6:[50,70], 7:[70,100] },
    reward_base_min: 200, reward_base_max: 650,
    suggested_tools: [],
    contraindications: ["verletzung_knie"],
  },
  {
    id: "fitness_walk_nophone",
    category: "fitness",
    title_template: "Gehe {minutes} Minuten ohne Handy spazieren",
    description_template: "Raus an die frische Luft – {minutes} Minuten, Handy bleibt in der Tasche. Augen auf.",
    tags: ["ausdauer", "mental", "entspannung"],
    difficulty_min: 1, difficulty_max: 5,
    variable_type: "minutes",
    variable_ranges: { 1:[5,8], 2:[8,12], 3:[12,20], 4:[20,30], 5:[30,45] },
    reward_base_min: 200, reward_base_max: 600,
    suggested_tools: [],
    contraindications: [],
  },
  {
    id: "fitness_hiit",
    category: "fitness",
    title_template: "{minutes} Min HIIT zu Hause",
    description_template: "{minutes} Min Hochintensitäts-Training: 30s Burpees, 30s Pause, 30s Mountain Climbers. Keine Geräte nötig.",
    tags: ["ausdauer", "kraft", "intensiv"],
    difficulty_min: 4, difficulty_max: 9,
    variable_type: "minutes",
    variable_ranges: { 4:[10,12], 5:[12,15], 6:[15,20], 7:[20,25], 8:[25,35], 9:[35,45] },
    reward_base_min: 600, reward_base_max: 1200,
    suggested_tools: [],
    contraindications: ["herz_probleme"],
  },
  {
    id: "fitness_run",
    category: "fitness",
    title_template: "Laufe {minutes} Minuten draußen",
    description_template: "Lauf {minutes} Minuten in konstantem Tempo. Kein Handy, nur Bewegung und frische Luft.",
    tags: ["ausdauer", "outdoor"],
    difficulty_min: 3, difficulty_max: 10,
    variable_type: "minutes",
    variable_ranges: { 3:[10,15], 4:[15,20], 5:[20,25], 6:[25,30], 7:[30,40], 8:[40,50], 9:[50,60], 10:[60,75] },
    reward_base_min: 500, reward_base_max: 1500,
    suggested_tools: ["Nike Run", "Strava"],
    contraindications: ["verletzung_knie", "verletzung_fuss"],
  },
  {
    id: "fitness_plank",
    category: "fitness",
    title_template: "Halte eine Plank für {count} Sekunden",
    description_template: "Gehe in die Plank-Position, Körper gerade wie ein Brett – halte genau {count} Sekunden.",
    tags: ["core", "koerpergewicht", "kurz"],
    difficulty_min: 1, difficulty_max: 6,
    variable_type: "count",
    variable_ranges: { 1:[20,30], 2:[30,45], 3:[45,60], 4:[60,90], 5:[90,120], 6:[120,180] },
    reward_base_min: 200, reward_base_max: 700,
    suggested_tools: [],
    contraindications: ["verletzung_ruecken"],
  },
  {
    id: "fitness_yoga",
    category: "fitness",
    title_template: "{minutes} Minuten Yoga oder Stretching",
    description_template: "Starte ein geführtes Video (z. B. Yoga with Adriene) oder dehne dich {minutes} Minuten lang systematisch.",
    tags: ["flexibilitaet", "entspannung", "erholung"],
    difficulty_min: 1, difficulty_max: 5,
    variable_type: "minutes",
    variable_ranges: { 1:[5,8], 2:[8,12], 3:[12,15], 4:[15,20], 5:[20,30] },
    reward_base_min: 250, reward_base_max: 600,
    suggested_tools: ["YouTube", "Headspace"],
    contraindications: [],
  },

  // ── LERNEN ─────────────────────────────────────────────────────────────
  {
    id: "lernen_lesen_fokussiert",
    category: "lernen",
    title_template: "Lese {minutes} Minuten fokussiert",
    description_template: "Buch oder Sachtext – {minutes} Minuten ohne Unterbrechung. Handy in anderen Raum. Timer läuft.",
    tags: ["lesen", "konzentration", "wissen"],
    difficulty_min: 1, difficulty_max: 8,
    variable_type: "minutes",
    variable_ranges: { 1:[5,8], 2:[8,12], 3:[12,15], 4:[15,20], 5:[20,25], 6:[25,30], 7:[30,40], 8:[40,60] },
    reward_base_min: 250, reward_base_max: 900,
    suggested_tools: ["Kindle", "Libby"],
    contraindications: [],
  },
  {
    id: "lernen_vokabeln",
    category: "lernen",
    title_template: "Lerne {count} neue Vokabeln",
    description_template: "Öffne Duolingo oder Anki. Lerne exakt {count} neue Vokabeln und wiederhole jede 3× laut.",
    tags: ["sprache", "gedaechtnis", "kurz"],
    difficulty_min: 1, difficulty_max: 5,
    variable_type: "count",
    variable_ranges: { 1:[3,5], 2:[5,8], 3:[8,12], 4:[12,18], 5:[18,25] },
    reward_base_min: 200, reward_base_max: 550,
    suggested_tools: ["Duolingo", "Anki"],
    contraindications: [],
  },
  {
    id: "lernen_kurs_lektion",
    category: "lernen",
    title_template: "Schließe {count} Kurs-Lektionen ab",
    description_template: "Öffne Coursera, Udemy oder Khan Academy. Schließe {count} komplette Lektionen heute ab.",
    tags: ["online_kurs", "selbststudium"],
    difficulty_min: 2, difficulty_max: 7,
    variable_type: "count",
    variable_ranges: { 2:[1,1], 3:[1,2], 4:[2,2], 5:[2,3], 6:[3,4], 7:[4,5] },
    reward_base_min: 350, reward_base_max: 900,
    suggested_tools: ["Coursera", "Udemy", "Khan Academy"],
    contraindications: [],
  },
  {
    id: "lernen_flashcards",
    category: "lernen",
    title_template: "Lerne {count} Karteikarten",
    description_template: "Erstelle {count} Karteikarten zu einem Lernthema oder lerne bestehende durch – aktives Erinnern.",
    tags: ["gedaechtnis", "wiederholung"],
    difficulty_min: 1, difficulty_max: 6,
    variable_type: "count",
    variable_ranges: { 1:[5,8], 2:[8,12], 3:[12,15], 4:[15,20], 5:[20,30], 6:[30,50] },
    reward_base_min: 200, reward_base_max: 700,
    suggested_tools: ["Anki", "Quizlet"],
    contraindications: [],
  },
  {
    id: "lernen_deep_session",
    category: "lernen",
    title_template: "Deep-Learning-Session: {minutes} Minuten",
    description_template: "{minutes} Minuten konzentriertes Lernen. Nur 1 Thema, Timer läuft, keine Ablenkung.",
    tags: ["konzentration", "tiefarbeit"],
    difficulty_min: 5, difficulty_max: 10,
    variable_type: "minutes",
    variable_ranges: { 5:[25,30], 6:[30,40], 7:[40,50], 8:[50,60], 9:[60,75], 10:[75,90] },
    reward_base_min: 700, reward_base_max: 1500,
    suggested_tools: [],
    contraindications: [],
  },

  // ── ACHTSAMKEIT ────────────────────────────────────────────────────────
  {
    id: "achtsamkeit_atmung_box",
    category: "achtsamkeit",
    title_template: "Box Breathing – {count} Zyklen",
    description_template: "Atme 4 Sek ein, 4 halten, 4 aus, 4 halten. {count} Zyklen, Augen geschlossen.",
    tags: ["atemübung", "stress", "kurz"],
    difficulty_min: 1, difficulty_max: 4,
    variable_type: "count",
    variable_ranges: { 1:[3,5], 2:[5,7], 3:[7,10], 4:[10,15] },
    reward_base_min: 200, reward_base_max: 450,
    suggested_tools: [],
    contraindications: [],
  },
  {
    id: "achtsamkeit_meditation_guided",
    category: "achtsamkeit",
    title_template: "Geführte Meditation – {minutes} Minuten",
    description_template: "Öffne Headspace oder YouTube 'guided meditation {minutes} minutes'. Kopfhörer an, Augen zu.",
    tags: ["meditation", "entspannung"],
    difficulty_min: 2, difficulty_max: 7,
    variable_type: "minutes",
    variable_ranges: { 2:[5,7], 3:[7,10], 4:[10,12], 5:[12,15], 6:[15,20], 7:[20,25] },
    reward_base_min: 300, reward_base_max: 800,
    suggested_tools: ["Headspace", "Calm", "YouTube"],
    contraindications: [],
  },
  {
    id: "achtsamkeit_journaling",
    category: "achtsamkeit",
    title_template: "Journaling – {minutes} Minuten schreiben",
    description_template: "Schreibe {minutes} Minuten ohne Pause: Gedanken, Gefühle, Ziele. Kein Filtern, einfach schreiben.",
    tags: ["journaling", "selbstreflexion"],
    difficulty_min: 2, difficulty_max: 7,
    variable_type: "minutes",
    variable_ranges: { 2:[5,7], 3:[7,10], 4:[10,12], 5:[12,15], 6:[15,20], 7:[20,30] },
    reward_base_min: 300, reward_base_max: 800,
    suggested_tools: [],
    contraindications: [],
  },
  {
    id: "achtsamkeit_dankbarkeit",
    category: "achtsamkeit",
    title_template: "{count} Dinge aufschreiben, für die du dankbar bist",
    description_template: "Nimm Stift und Papier, schreibe {count} konkrete Dinge für die du heute dankbar bist.",
    tags: ["dankbarkeit", "positiv", "kurz"],
    difficulty_min: 1, difficulty_max: 3,
    variable_type: "count",
    variable_ranges: { 1:[3,3], 2:[3,5], 3:[5,10] },
    reward_base_min: 150, reward_base_max: 400,
    suggested_tools: [],
    contraindications: [],
  },
  {
    id: "achtsamkeit_digital_detox",
    category: "achtsamkeit",
    title_template: "Digital-Detox Pause – {minutes} Minuten offline",
    description_template: "Lege alle Bildschirme {minutes} Minuten weg. Schau aus dem Fenster, gehe raus, oder sitze still.",
    tags: ["digital_detox", "entspannung"],
    difficulty_min: 1, difficulty_max: 5,
    variable_type: "minutes",
    variable_ranges: { 1:[5,10], 2:[10,15], 3:[15,20], 4:[20,30], 5:[30,60] },
    reward_base_min: 200, reward_base_max: 600,
    suggested_tools: [],
    contraindications: [],
  },

  // ── PRODUKTIVITÄT ──────────────────────────────────────────────────────
  {
    id: "produktivitaet_deep_work",
    category: "produktivitaet",
    title_template: "{minutes} Minuten Deep Work",
    description_template: "Timer auf {minutes} Minuten, alle Tabs bis auf eine Aufgabe schließen. Volle Konzentration.",
    tags: ["tiefarbeit", "fokus"],
    difficulty_min: 3, difficulty_max: 9,
    variable_type: "minutes",
    variable_ranges: { 3:[15,20], 4:[20,25], 5:[25,30], 6:[30,40], 7:[40,50], 8:[50,60], 9:[60,90] },
    reward_base_min: 400, reward_base_max: 1200,
    suggested_tools: [],
    contraindications: [],
  },
  {
    id: "produktivitaet_tasks",
    category: "produktivitaet",
    title_template: "Erledige {count} Aufgaben von deiner To-Do-Liste",
    description_template: "Öffne deine To-Do-Liste, wähle {count} konkrete Aufgaben aus und erledige sie vollständig.",
    tags: ["aufgaben", "organisation"],
    difficulty_min: 1, difficulty_max: 6,
    variable_type: "tasks",
    variable_ranges: { 1:[1,2], 2:[2,3], 3:[3,4], 4:[4,5], 5:[5,7], 6:[7,10] },
    reward_base_min: 300, reward_base_max: 800,
    suggested_tools: ["Notion", "Todoist", "Papier"],
    contraindications: [],
  },
  {
    id: "produktivitaet_pomodoro",
    category: "produktivitaet",
    title_template: "{count} Pomodoros abschließen",
    description_template: "{count}× 25 Minuten fokussierte Arbeit mit je 5 Minuten Pause. Nur eine Aufgabe pro Block.",
    tags: ["pomodoro", "fokus", "tiefarbeit"],
    difficulty_min: 4, difficulty_max: 9,
    variable_type: "count",
    variable_ranges: { 4:[2,2], 5:[2,3], 6:[3,3], 7:[3,4], 8:[4,4], 9:[4,6] },
    reward_base_min: 500, reward_base_max: 1300,
    suggested_tools: ["Pomofocus", "Forest App"],
    contraindications: [],
  },
  {
    id: "produktivitaet_prokrastination",
    category: "produktivitaet",
    title_template: "Die aufgeschobene Aufgabe {minutes} Minuten angehen",
    description_template: "Wähle die Aufgabe die du am meisten vermeidest. Starte sie – nur {minutes} Minuten. Kein Aufhören vorher.",
    tags: ["prokrastination", "start"],
    difficulty_min: 2, difficulty_max: 6,
    variable_type: "minutes",
    variable_ranges: { 2:[10,12], 3:[12,15], 4:[15,20], 5:[20,25], 6:[25,30] },
    reward_base_min: 350, reward_base_max: 750,
    suggested_tools: [],
    contraindications: [],
  },

  // ── SOZIALES ───────────────────────────────────────────────────────────
  {
    id: "soziales_freund_kontaktieren",
    category: "soziales",
    title_template: "Schreibe {count} Personen eine echte Nachricht",
    description_template: "Schreib {count} Menschen denen du wichtig bist eine ehrliche, persönliche Nachricht – kein Copy-Paste.",
    tags: ["verbindung", "freundschaft"],
    difficulty_min: 1, difficulty_max: 4,
    variable_type: "count",
    variable_ranges: { 1:[1,1], 2:[1,2], 3:[2,3], 4:[3,5] },
    reward_base_min: 200, reward_base_max: 550,
    suggested_tools: [],
    contraindications: [],
  },
  {
    id: "soziales_telefonat",
    category: "soziales",
    title_template: "Ruf {count} Person(en) an – kein Chat",
    description_template: "Richtiges Gespräch, kein Text. Ruf {count} Person(en) an die du schätzt. Mindestens 10 Minuten.",
    tags: ["kommunikation", "verbindung"],
    difficulty_min: 2, difficulty_max: 5,
    variable_type: "count",
    variable_ranges: { 2:[1,1], 3:[1,1], 4:[1,2], 5:[2,3] },
    reward_base_min: 300, reward_base_max: 700,
    suggested_tools: [],
    contraindications: [],
  },
  {
    id: "soziales_kompliment",
    category: "soziales",
    title_template: "Mache {count} ehrliche Komplimente",
    description_template: "{count} echte Komplimente heute – an reale Menschen, nicht digital. Spezifisch und ehrlich.",
    tags: ["positiv", "empathie", "kurz"],
    difficulty_min: 1, difficulty_max: 3,
    variable_type: "count",
    variable_ranges: { 1:[1,2], 2:[2,3], 3:[3,5] },
    reward_base_min: 150, reward_base_max: 400,
    suggested_tools: [],
    contraindications: [],
  },

  // ── DISZIPLIN ──────────────────────────────────────────────────────────
  {
    id: "disziplin_kalt_duschen",
    category: "disziplin",
    title_template: "{count} Sekunden Kalt-Dusche",
    description_template: "Normal duschen, dann genau {count} Sekunden eiskaltes Wasser. Tief ausatmen wenn es kalt wird.",
    tags: ["willenskraft", "morgenroutine", "kurz"],
    difficulty_min: 1, difficulty_max: 6,
    variable_type: "count",
    variable_ranges: { 1:[20,30], 2:[30,45], 3:[45,60], 4:[60,90], 5:[90,120], 6:[120,180] },
    reward_base_min: 300, reward_base_max: 800,
    suggested_tools: [],
    contraindications: ["herzprobleme"],
  },
  {
    id: "disziplin_handy_weg",
    category: "disziplin",
    title_template: "Handy für {minutes} Minuten weglegen",
    description_template: "Lege dein Handy in einen anderen Raum für {minutes} Minuten. Kein kurzes Nachschauen.",
    tags: ["fokus", "digital_detox", "willenskraft"],
    difficulty_min: 1, difficulty_max: 6,
    variable_type: "minutes",
    variable_ranges: { 1:[30,45], 2:[45,60], 3:[60,90], 4:[90,120], 5:[120,180], 6:[180,240] },
    reward_base_min: 250, reward_base_max: 700,
    suggested_tools: [],
    contraindications: [],
  },
  {
    id: "disziplin_social_detox",
    category: "disziplin",
    title_template: "Social Media {minutes} Minuten Pause",
    description_template: "Schließe alle Social-Media-Apps für {minutes} Minuten. Kein öffnen, kein 'nur kurz checken'.",
    tags: ["social_media", "willenskraft"],
    difficulty_min: 2, difficulty_max: 7,
    variable_type: "minutes",
    variable_ranges: { 2:[60,90], 3:[90,120], 4:[120,180], 5:[180,240], 6:[240,360], 7:[360,480] },
    reward_base_min: 300, reward_base_max: 900,
    suggested_tools: [],
    contraindications: [],
  },

  // ── ERNÄHRUNG ──────────────────────────────────────────────────────────
  {
    id: "ernaehrung_wasser",
    category: "ernaehrung",
    title_template: "Trinke {count} Gläser Wasser heute",
    description_template: "Stell sicher dass du heute {count} große Gläser (250ml+) Wasser trinkst. Kein Saft, kein Kaffee – nur Wasser.",
    tags: ["hydration", "gesundheit", "leicht"],
    difficulty_min: 1, difficulty_max: 4,
    variable_type: "glasses",
    variable_ranges: { 1:[2,3], 2:[4,5], 3:[6,7], 4:[8,10] },
    reward_base_min: 150, reward_base_max: 450,
    suggested_tools: [],
    contraindications: [],
  },
  {
    id: "ernaehrung_mahlzeit_planen",
    category: "ernaehrung",
    title_template: "Plane {count} gesunde Mahlzeiten",
    description_template: "Plane heute konkret {count} gesunde Mahlzeiten – Zutaten, Rezept, Uhrzeit. Aufschreiben.",
    tags: ["planung", "gesundheit"],
    difficulty_min: 1, difficulty_max: 4,
    variable_type: "count",
    variable_ranges: { 1:[1,1], 2:[2,2], 3:[3,3], 4:[3,5] },
    reward_base_min: 200, reward_base_max: 500,
    suggested_tools: [],
    contraindications: [],
  },
  {
    id: "ernaehrung_kein_zucker",
    category: "ernaehrung",
    title_template: "Keine Süßigkeiten für {minutes} Stunden",
    description_template: "Die nächsten {minutes} Stunden kein Zucker, keine Süßigkeiten, keine gesüßten Getränke.",
    tags: ["zucker", "willenskraft", "ernaehrung"],
    difficulty_min: 2, difficulty_max: 7,
    variable_type: "minutes",
    variable_ranges: { 2:[4,6], 3:[6,8], 4:[8,12], 5:[12,16], 6:[16,20], 7:[20,24] },
    reward_base_min: 300, reward_base_max: 900,
    suggested_tools: [],
    contraindications: [],
  },

  // ── SCHULE ─────────────────────────────────────────────────────────────
  {
    id: "schule_hausaufgaben",
    category: "schule",
    title_template: "Erledige Hausaufgaben – {minutes} Minuten",
    description_template: "Setz dich hin und arbeite {minutes} Minuten konzentriert an Hausaufgaben. Kein Handy.",
    tags: ["hausaufgaben", "schule"],
    difficulty_min: 1, difficulty_max: 6,
    variable_type: "minutes",
    variable_ranges: { 1:[15,20], 2:[20,25], 3:[25,30], 4:[30,40], 5:[40,50], 6:[50,60] },
    reward_base_min: 300, reward_base_max: 800,
    suggested_tools: [],
    contraindications: [],
  },
  {
    id: "schule_karteikarten",
    category: "schule",
    title_template: "{count} Karteikarten für die Prüfung lernen",
    description_template: "Gehe {count} Karteikarten durch – aktiv erinnern, nicht nur lesen. Anki oder Quizlet.",
    tags: ["pruefung", "wiederholung", "gedaechtnis"],
    difficulty_min: 1, difficulty_max: 6,
    variable_type: "count",
    variable_ranges: { 1:[10,15], 2:[15,20], 3:[20,30], 4:[30,40], 5:[40,60], 6:[60,100] },
    reward_base_min: 250, reward_base_max: 800,
    suggested_tools: ["Anki", "Quizlet"],
    contraindications: [],
  },
  {
    id: "schule_stoff_wiederholen",
    category: "schule",
    title_template: "{minutes} Minuten Lernstoff wiederholen",
    description_template: "Ohne Buch: Was erinnerst du aus dem letzten Unterricht? {minutes} Minuten aktive Wiederholung.",
    tags: ["wiederholung", "pruefung"],
    difficulty_min: 2, difficulty_max: 7,
    variable_type: "minutes",
    variable_ranges: { 2:[15,20], 3:[20,25], 4:[25,30], 5:[30,40], 6:[40,50], 7:[50,60] },
    reward_base_min: 300, reward_base_max: 850,
    suggested_tools: [],
    contraindications: [],
  },

  // ── KOCHEN ─────────────────────────────────────────────────────────────
  {
    id: "kochen_neues_rezept",
    category: "kochen",
    title_template: "Koche ein neues Rezept",
    description_template: "Such dir ein Rezept das du noch nie gemacht hast und koche es heute. Schritt für Schritt folgen.",
    tags: ["kreativ", "gesundheit", "kochen"],
    difficulty_min: 3, difficulty_max: 7,
    variable_type: "none",
    variable_ranges: {},
    reward_base_min: 400, reward_base_max: 900,
    suggested_tools: ["YouTube", "Chefkoch"],
    contraindications: [],
  },
  {
    id: "kochen_meal_prep",
    category: "kochen",
    title_template: "Meal Prep für {count} Tage vorbereiten",
    description_template: "Bereite Mahlzeiten für {count} Tage vor: Gemüse schneiden, Getreide kochen, Portionieren.",
    tags: ["vorbereitung", "gesundheit"],
    difficulty_min: 4, difficulty_max: 9,
    variable_type: "count",
    variable_ranges: { 4:[2,2], 5:[3,3], 6:[4,4], 7:[5,5], 8:[5,7], 9:[7,7] },
    reward_base_min: 500, reward_base_max: 1200,
    suggested_tools: [],
    contraindications: [],
  },

  // ── KREATIVITÄT ────────────────────────────────────────────────────────
  {
    id: "kreativitaet_ideen",
    category: "kreativitaet",
    title_template: "{count} kreative Ideen aufschreiben",
    description_template: "Schreibe {count} Ideen auf – egal wie verrückt. Kein Filtern, kein Bewerten. Nur aufschreiben.",
    tags: ["ideation", "kreativ", "schnell"],
    difficulty_min: 1, difficulty_max: 4,
    variable_type: "count",
    variable_ranges: { 1:[3,5], 2:[5,8], 3:[8,12], 4:[12,20] },
    reward_base_min: 200, reward_base_max: 500,
    suggested_tools: [],
    contraindications: [],
  },
  {
    id: "kreativitaet_schreiben",
    category: "kreativitaet",
    title_template: "{minutes} Minuten freies Schreiben",
    description_template: "Schreibe {minutes} Minuten ohne Stopp: Kurzgeschichte, Gedicht oder freier Gedankenstrom. Kein Löschen.",
    tags: ["schreiben", "kreativ"],
    difficulty_min: 2, difficulty_max: 7,
    variable_type: "minutes",
    variable_ranges: { 2:[5,8], 3:[8,12], 4:[12,15], 5:[15,20], 6:[20,30], 7:[30,45] },
    reward_base_min: 300, reward_base_max: 800,
    suggested_tools: [],
    contraindications: [],
  },
  {
    id: "kreativitaet_instrument",
    category: "kreativitaet",
    title_template: "{minutes} Minuten Instrument spielen oder Musik machen",
    description_template: "Spiele {minutes} Minuten ein Instrument oder experimentiere in Garageband / BandLab. Ohne Perfektion.",
    tags: ["musik", "kreativ"],
    difficulty_min: 2, difficulty_max: 7,
    variable_type: "minutes",
    variable_ranges: { 2:[10,12], 3:[12,15], 4:[15,20], 5:[20,25], 6:[25,35], 7:[35,45] },
    reward_base_min: 300, reward_base_max: 900,
    suggested_tools: ["GarageBand", "BandLab"],
    contraindications: [],
  },

  // ── SCHLAF ─────────────────────────────────────────────────────────────
  {
    id: "schlaf_abendroutine",
    category: "schlaf",
    title_template: "Abendroutine: {minutes} Minuten ohne Handy",
    description_template: "{minutes} Minuten vor dem Schlafen komplett offline: Zähneputzen, kurzes Journaling, Zimmer abdunkeln.",
    tags: ["abendroutine", "schlaf", "entspannung"],
    difficulty_min: 2, difficulty_max: 6,
    variable_type: "minutes",
    variable_ranges: { 2:[10,15], 3:[15,20], 4:[20,30], 5:[30,45], 6:[45,60] },
    reward_base_min: 300, reward_base_max: 700,
    suggested_tools: [],
    contraindications: [],
  },
  {
    id: "schlaf_bildschirm_pause",
    category: "schlaf",
    title_template: "Bildschirm-Pause {minutes} Minuten vor dem Schlafen",
    description_template: "Lege alle Bildschirme {minutes} Minuten vor dem Schlafen weg. Lies ein Buch oder meditiere stattdessen.",
    tags: ["schlaf", "digital_detox"],
    difficulty_min: 2, difficulty_max: 6,
    variable_type: "minutes",
    variable_ranges: { 2:[30,40], 3:[40,50], 4:[50,60], 5:[60,75], 6:[75,90] },
    reward_base_min: 300, reward_base_max: 700,
    suggested_tools: [],
    contraindications: [],
  },
];

/**
 * Alle Templates für eine Kategorie zurückgeben.
 */
export function getTemplatesByCategory(category) {
  return QUEST_TEMPLATES.filter(t => t.category === category);
}

/**
 * Templates für Kategorie + interne Schwierigkeit filtern.
 * @param {string} category
 * @param {number} internalDifficulty – 1 bis 10
 * @returns {object[]}
 */
export function getTemplatesForDifficulty(category, internalDifficulty) {
  return QUEST_TEMPLATES.filter(
    t => t.category === category
      && t.difficulty_min <= internalDifficulty
      && t.difficulty_max >= internalDifficulty
  );
}

/**
 * Variablen in ein Template einsetzen.
 * @param {object} template
 * @param {number} internalDifficulty
 * @returns {{ title: string, description: string, value: number, type: string }}
 */
export function applyTemplateVariables(template, internalDifficulty) {
  if (template.variable_type === "none") {
    return {
      title: template.title_template,
      description: template.description_template,
      value: 0,
      type: "none",
    };
  }

  const range = template.variable_ranges[internalDifficulty]
    || template.variable_ranges[Object.keys(template.variable_ranges).at(-1)];
  const [min, max] = range;
  const value = Math.round(min + Math.random() * (max - min));

  return {
    title: template.title_template.replace(/\{count\}|\{minutes\}|\{pages\}|\{glasses\}|\{tasks\}/g, String(value)),
    description: template.description_template.replace(/\{count\}|\{minutes\}|\{pages\}|\{glasses\}|\{tasks\}/g, String(value)),
    value,
    type: template.variable_type,
  };
}