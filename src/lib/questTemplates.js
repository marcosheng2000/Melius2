/**
 * QUEST TEMPLATES
 * Strukturierter Template-Pool – KI kombiniert & personalisiert diese.
 * Keine generischen Aufgaben, keine Duplikate, immer konkret.
 */

export const QUEST_TEMPLATES = {
  fitness: {
    effortless: [
      { title: "10 Liegestütze jetzt", description: "Steh auf, mach 10 Liegestütze. Kein Aufwärmen nötig. Einfach machen.", duration: 3 },
      { title: "5 Minuten Spaziergang", description: "Verlasse den Raum, geh 5 Minuten frische Luft schnappen.", duration: 5 },
      { title: "Stretching-Pause", description: "Strecke dich 3 Minuten lang: Nacken, Schultern, Rücken. Stehend.", duration: 3 },
      { title: "20 Kniebeugen", description: "Steh auf und mach 20 saubere Kniebeugen – Rücken gerade.", duration: 4 },
      { title: "Treppe steigen", description: "Nimm die nächsten 10 Minuten immer die Treppe. Lift ignorieren.", duration: 5 },
    ],
    everyday: [
      { title: "{X} Min Workout ohne Geräte", description: "HIIT zu Hause: 30s Burpees, 30s Pause, 30s Mountain Climbers – 4 Runden.", duration: 12 },
      { title: "Jogging-Runde draußen", description: "Lauf {X} Minuten in konstantem Tempo. Kein Handy, nur Bewegung.", duration: 15 },
      { title: "Yoga für Anfänger", description: "Folge einem 10-Min YouTube-Video (z.B. 'Yoga with Adriene' Anfänger). Matte bereit.", duration: 12 },
      { title: "Körpergewicht-Zirkel", description: "3 Runden: 15 Push-Ups, 20 Squats, 30s Plank, 15 Sit-Ups. Pause zwischen Runden.", duration: 15 },
      { title: "Tanzen zur Lieblingsmusik", description: "Spiel deine Lieblings-Playlist und tanz 10 Minuten. Ernsthaft – kein Chillen.", duration: 10 },
    ],
    hard: [
      { title: "30 Min Kraft-Session", description: "Push/Pull/Legs Split: Wähle 4 Übungen, je 4×10 Wiederholungen mit Pausen.", duration: 30 },
      { title: "5-km-Lauf", description: "Lauf 5 km mit einer Zielzeit. Track es mit einer App (Nike Run, Strava etc.).", duration: 35 },
      { title: "HIIT-Intensiv-Training", description: "Tabata-Protokoll: 20s Maximalintensität, 10s Pause, 8 Runden, 4 Übungen.", duration: 25 },
      { title: "Calisthenics-Challenge", description: "Skill-Arbeit: Arbeite 30 Min an einer Calisthenics-Übung (Handstand, L-Sit etc.).", duration: 30 },
    ],
    unbreakable: [
      { title: "60 Min Ausdauer-Run", description: "Lauf 60 Minuten in Zone 2 (kannst dabei sprechen). Kein Stopp erlaubt.", duration: 60 },
      { title: "Vollständige Kraft-Session", description: "Vollständiges Ganzkörper-Workout: Warm-Up, 5 Übungen × 5 Sätze, Cool-Down.", duration: 75 },
    ],
  },

  lernen: {
    effortless: [
      { title: "3 neue Vokabeln lernen", description: "Öffne Duolingo oder Anki. Lerne exakt 3 neue Vokabeln und wiederhole sie.", duration: 5 },
      { title: "Einen Artikel lesen", description: "Lies einen Artikel zu einem Thema das dich interessiert. Vollständig lesen.", duration: 5 },
      { title: "YouTube-Lernvideo", description: "Schau ein kurzes YouTube-Video (z.B. Kurzgesagt, TED-Ed) – Notizen machen.", duration: 5 },
      { title: "Wiki-Rabbit-Hole", description: "Wähle ein zufälliges Thema auf Wikipedia und lies den Hauptartikel durch.", duration: 5 },
    ],
    everyday: [
      { title: "{X} Min fokussiertes Lesen", description: "Buch oder Sachtext – {X} Minuten ohne Unterbrechung. Handy in anderen Raum.", duration: 15 },
      { title: "Online-Kurs Lektion", description: "Öffne Coursera, Udemy oder Khan Academy. Schließe eine komplette Lektion ab.", duration: 15 },
      { title: "Flashcards-Session", description: "Erstelle 10 Karteikarten zu einem Lernthema oder lerne bestehende durch.", duration: 12 },
      { title: "Podcast beim Gehen", description: "Hör einen Bildungs-Podcast (Lex Fridman, Tim Ferriss) während du 15 Min gehst.", duration: 15 },
      { title: "Zusammenfassung schreiben", description: "Was hast du diese Woche gelernt? Schreibe eine halbseitige Zusammenfassung.", duration: 10 },
    ],
    hard: [
      { title: "Deep-Learning-Session", description: "30 Minuten konzentriertes Lernen mit der Pomodoro-Technik (25+5). Nur 1 Thema.", duration: 30 },
      { title: "Kapitel abschließen", description: "Lies und verstehe ein vollständiges Buchkapitel. Notizen mit eigenen Worten.", duration: 40 },
      { title: "Neues Konzept erklären", description: "Lerne ein neues Konzept und erkläre es schriftlich so, als wäre der Leser 12.", duration: 35 },
    ],
    unbreakable: [
      { title: "Lern-Marathon: 60 Min", description: "60 Min Tiefenarbeit zu einem Lernthema. Struktur: 3×20 Min Blöcke, je 5 Min Pause.", duration: 60 },
      { title: "Komplettes Kapitel + Test", description: "Lies ein Kapitel, erstelle 10 Fragen dazu, beantworte sie ohne Nachschauen.", duration: 75 },
    ],
  },

  achtsamkeit: {
    effortless: [
      { title: "Box Breathing (4-4-4-4)", description: "Atme 4 Sek ein, 4 halten, 4 aus, 4 halten – 5 Zyklen. Augen zu.", duration: 3 },
      { title: "Dankbarkeits-Notiz", description: "Schreib 3 Dinge auf, für die du heute dankbar bist. Kein Handy dabei.", duration: 3 },
      { title: "1-Minuten Body-Scan", description: "Schließ die Augen, scanne deinen Körper von oben nach unten. Wo ist Spannung?", duration: 3 },
      { title: "Digital-Detox Pause", description: "Lege alle Screens für 5 Minuten weg. Schau aus dem Fenster, nichts tun.", duration: 5 },
    ],
    everyday: [
      { title: "Geführte Meditation", description: "Öffne Headspace, Calm oder YouTube 'guided meditation 10 minutes'. Kopfhörer an.", duration: 10 },
      { title: "Journaling-Session", description: "Schreibe 10 Minuten ohne Pause: Gedanken, Gefühle, Ziele, ohne Zensur.", duration: 10 },
      { title: "Atemübung: 4-7-8", description: "4 Sek einatmen, 7 halten, 8 ausatmen. 8 Zyklen. Bekämpft Stress nachweislich.", duration: 8 },
      { title: "Natur-Pause", description: "Geh nach draußen, sitz oder steh 10 Min in der Natur. Handy in der Tasche.", duration: 12 },
    ],
    hard: [
      { title: "20 Min Meditation", description: "Freie Meditation ohne Guide: Fokus auf Atemzüge, Gedanken kommen und gehen lassen.", duration: 20 },
      { title: "Tiefes Journaling", description: "Schreibe 30 Minuten zu einer Frage: 'Was hält mich aktuell zurück?'", duration: 30 },
    ],
    unbreakable: [
      { title: "45 Min Stille-Session", description: "45 Minuten ohne Ablenkung: Meditation, Journaling oder einfach sein. Kein Handy.", duration: 45 },
    ],
  },

  produktivitaet: {
    effortless: [
      { title: "To-Do Liste schreiben", description: "Schreib die 3 wichtigsten Aufgaben für heute auf. Auf Papier, nicht digital.", duration: 5 },
      { title: "Inbox auf Null", description: "Räum deine E-Mail-Inbox auf: Löschen, Archivieren, Beantworten was < 2 Min dauert.", duration: 5 },
      { title: "Desktop aufräumen", description: "Bereinige deinen Desktop und Downloads-Ordner. Alles in entsprechende Ordner.", duration: 5 },
      { title: "Morgenroutine planen", description: "Plane die ersten 30 Minuten nach dem Aufwachen morgen. Schreib es auf.", duration: 4 },
    ],
    everyday: [
      { title: "{X} Min Deep Work", description: "Timebox: Stelle Timer auf {X} Min, schließe alle Tabs außer der einen Aufgabe.", duration: 25 },
      { title: "Wochenplanung", description: "Plane die nächsten 5 Tage: Termine, Ziele, wichtigste Aufgaben pro Tag.", duration: 15 },
      { title: "Notion / Obsidian Setup", description: "Richte ein Produktivitäts-System ein oder verbessere dein bestehendes.", duration: 15 },
      { title: "Prokrastinierte Aufgabe angehen", description: "Wähle die Aufgabe, die du am meisten vermeidest. Starte sie – nur 10 Minuten.", duration: 12 },
    ],
    hard: [
      { title: "Pomodoro-Block (4×25)", description: "4 Pomodoros à 25 Min mit je 5 Min Pause. Nur eine Aufgabe pro Block.", duration: 120 },
      { title: "Projekt-Review & Planung", description: "Überprüfe alle laufenden Projekte, aktualisiere Status, setze nächste Schritte.", duration: 30 },
    ],
    unbreakable: [
      { title: "90-Min Flow-State", description: "90 Minuten an deiner wichtigsten Aufgabe. Kein Social Media. Timer läuft.", duration: 90 },
    ],
  },

  disziplin: {
    effortless: [
      { title: "Kalt duschen (30 Sek)", description: "Dusche normal, dann 30 Sekunden kalt. Atme tief aus wenn das Wasser kalt wird.", duration: 3 },
      { title: "Handy weglegen", description: "Lege dein Handy für die nächste Stunde in einen anderen Raum. Jetzt.", duration: 2 },
      { title: "Frühes Aufstehen morgen", description: "Stell deinen Wecker 30 Min früher als gewohnt. Plane was du dann tust.", duration: 3 },
    ],
    everyday: [
      { title: "Social-Media-Detox", description: "Lösche alle Social-Media-Apps für heute vom Homescreen. 24 Stunden Pause.", duration: 10 },
      { title: "Tägliche Verpflichtung einhalten", description: "Wähle eine Gewohnheit die du heute noch nicht gemacht hast – und mach sie jetzt.", duration: 15 },
      { title: "Unbehagen willkommen heißen", description: "Tue etwas das du vermeidest: ein schwieriges Gespräch, eine Aufgabe, ein Anruf.", duration: 15 },
    ],
    hard: [
      { title: "Verzicht-Challenge", description: "Verzichte für 24 Stunden auf dein größtes Laster (Zucker, Social, Netflix). Heute starten.", duration: 30 },
      { title: "Früh aufstehen + produktiv sein", description: "Steh um 6 Uhr auf, kein Handy, direkt mit deiner wichtigsten Aufgabe beginnen.", duration: 30 },
    ],
    unbreakable: [
      { title: "Digital-Detox-Tag", description: "Nur Telefonate, kein Social, kein Streaming, kein YouTube. Voller Tag.", duration: 60 },
    ],
  },

  soziales: {
    effortless: [
      { title: "Freund anschreiben", description: "Schreib einer Person die du lange nicht kontaktiert hast eine kurze Nachricht.", duration: 3 },
      { title: "Kompliment machen", description: "Mach heute 3 ehrliche Komplimente an echte Menschen (nicht digital).", duration: 5 },
      { title: "Aktives Zuhören üben", description: "Höre beim nächsten Gespräch 5 Minuten lang nur zu, ohne selbst zu antworten.", duration: 5 },
    ],
    everyday: [
      { title: "Telefonat führen", description: "Ruf jemanden an den du schätzt – kein Chat, richtiges Gespräch, mindestens 10 Min.", duration: 15 },
      { title: "Networking-Nachricht", description: "Schreib 2 ehrliche Nachrichten auf LinkedIn oder per Mail an Leute die dich inspirieren.", duration: 12 },
      { title: "Gemeinsam etwas planen", description: "Organisiere ein Treffen oder Event mit Freunden/Familie. Datum festlegen.", duration: 10 },
    ],
    hard: [
      { title: "Feedback einholen", description: "Bitte 3 Personen um ehrliches Feedback zu dir als Person oder einem Projekt.", duration: 30 },
      { title: "Fremde ansprechen", description: "Starte heute 2 echte Gespräche mit Menschen die du nicht gut kennst.", duration: 25 },
    ],
    unbreakable: [
      { title: "Community beitragen", description: "Trage aktiv zu einer Community bei: Vortrag, Workshop, Forum-Beitrag, Hilfe anbieten.", duration: 60 },
    ],
  },

  kochen: {
    effortless: [
      { title: "Rezept heraussuchen", description: "Suche ein Rezept das du diese Woche kochen willst. Zutaten-Liste schreiben.", duration: 5 },
      { title: "Küche aufräumen", description: "Räume Küche vollständig auf – abwaschen, Arbeitsfläche, Herd sauber machen.", duration: 5 },
    ],
    everyday: [
      { title: "Neues Rezept kochen", description: "Koche heute ein Rezept das du noch nie gemacht hast. Schritt für Schritt folgen.", duration: 20 },
      { title: "Meal Prep für 3 Tage", description: "Bereite Mahlzeiten für 3 Tage vor: Gemüse schneiden, Getreide kochen, Saucen machen.", duration: 25 },
      { title: "Schnelles gesundes Gericht", description: "Koche in unter 15 Minuten etwas Gesundes. Challenge: keine Fertigprodukte.", duration: 15 },
    ],
    hard: [
      { title: "Komplexes Rezept meistern", description: "Wähle ein anspruchsvolles Rezept (z.B. selbstgemachte Pasta, Risotto) und koche es.", duration: 45 },
    ],
    unbreakable: [
      { title: "Wöchentlicher Meal-Prep", description: "Bereite alle Mahlzeiten für die ganze Woche vor. Plane, kaufe ein, koche alles.", duration: 90 },
    ],
  },

  schule: {
    effortless: [
      { title: "Unterlagen ordnen", description: "Sortiere deine Schulunterlagen, Notizen oder Dokumente für ein Fach.", duration: 5 },
      { title: "Karteikarten durchgehen", description: "Gehe 5 Min durch bestehende Karteikarten (Anki, Quizlet etc.).", duration: 5 },
    ],
    everyday: [
      { title: "Hausaufgaben erledigen", description: "Erledige alle ausstehenden Hausaufgaben vollständig. Timer: {X} Minuten.", duration: 20 },
      { title: "Stoff wiederholen", description: "Wiederhole den letzten Unterrichtsstoff ohne Buch – was erinnerst du?", duration: 15 },
      { title: "Prüfungsvorbereitung", description: "Lerne für eine anstehende Prüfung: Zusammenfassung erstellen, Übungen lösen.", duration: 20 },
    ],
    hard: [
      { title: "Tiefes Lernen: Ein Thema", description: "Lerne ein komplexes Thema vollständig: Lies, mache Notizen, teste dich selbst.", duration: 40 },
      { title: "Musteraufgaben lösen", description: "Löse 10 Übungsaufgaben zu einem Prüfungsthema. Ohne Lösung anschauen.", duration: 35 },
    ],
    unbreakable: [
      { title: "Prüfungs-Marathon", description: "60 Min intensive Vorbereitung: Zusammenfassung + 20 Übungsaufgaben + Selbsttest.", duration: 60 },
    ],
  },

  ernaehrung: {
    effortless: [
      { title: "2 Gläser Wasser trinken", description: "Steh auf und trink jetzt sofort 2 große Gläser Wasser. Kein Saft, nur Wasser.", duration: 2 },
      { title: "Mahlzeit planen", description: "Plane was du heute essen wirst: Frühstück, Mittagessen, Abendessen. Aufschreiben.", duration: 5 },
      { title: "Zucker tracken", description: "Kontrolliere einmal alle Lebensmittel die du heute gegessen hast auf Zuckergehalt.", duration: 5 },
    ],
    everyday: [
      { title: "Gesunde Mahlzeit ohne Zucker", description: "Koche oder bestelle eine Mahlzeit komplett ohne zugesetzten Zucker.", duration: 15 },
      { title: "Gemüse-Boost", description: "Iss heute bei jeder Mahlzeit eine Portion Gemüse. Tracken und dokumentieren.", duration: 10 },
      { title: "Kaloriencheck", description: "Tracke heute alle Mahlzeiten mit MyFitnessPal oder ähnlichem. Ehrlich sein.", duration: 15 },
    ],
    hard: [
      { title: "Meal Prep gesunde Woche", description: "Plane und bereite 5 gesunde Mahlzeiten vor. Kein Fast-Food diese Woche.", duration: 40 },
    ],
    unbreakable: [
      { title: "24h Clean Eating", description: "Esse 24 Stunden nur unverarbeitete Lebensmittel. Kein Zucker, kein Junk Food.", duration: 60 },
    ],
  },

  kreativitaet: {
    effortless: [
      { title: "3 Ideen aufschreiben", description: "Schreibe 3 kreative Ideen auf – egal wie verrückt. Kein Filtern.", duration: 5 },
      { title: "Kritzeln / Skizzieren", description: "Nimm Stift und Papier und skizziere etwas 5 Minuten lang. Kein Perfektionismus.", duration: 5 },
    ],
    everyday: [
      { title: "Freies Schreiben", description: "Schreibe 10 Minuten ohne Stopp: Kurzgeschichte, Gedicht oder einfach Gedanken.", duration: 10 },
      { title: "Musik produzieren / spielen", description: "Spiele 15 Minuten ein Instrument oder experimentiere in Garageband/BandLab.", duration: 15 },
      { title: "Foto-Challenge", description: "Fotografiere heute 5 interessante Dinge in deinem Alltag. Suche nach Schönheit.", duration: 15 },
    ],
    hard: [
      { title: "Kreativprojekt vorantreiben", description: "Arbeite 30 Min an einem laufenden kreativen Projekt: Musik, Art, Writing, Code.", duration: 30 },
    ],
    unbreakable: [
      { title: "Kreativ-Session: 60 Min", description: "60 Minuten ununterbrochenes Schaffen. Kein Social, kein Ablenkung. Vollgas.", duration: 60 },
    ],
  },

  schlaf: {
    effortless: [
      { title: "Schlafzeit festlegen", description: "Entscheide jetzt: Wann gehst du heute schlafen? Stell den Wecker 30 Min vorher.", duration: 3 },
      { title: "Schlafraum vorbereiten", description: "Mache dein Zimmer schlaffertig: Abdunkeln, lüften, Ordnung, Handy wegräumen.", duration: 5 },
    ],
    everyday: [
      { title: "Abendroutine einhalten", description: "Führe eine 10-Min Abendroutine durch: kein Handy, Zähneputzen, kurzes Journaling.", duration: 15 },
      { title: "Bildschirm-Pause vor Schlaf", description: "Lege alle Screens 1 Stunde vor dem Schlafen weg. Lese stattdessen ein Buch.", duration: 10 },
    ],
    hard: [
      { title: "Schlafrituale einführen", description: "Lege 30 Min ein komplettes Schlafritual fest und führe es heute durch.", duration: 30 },
    ],
    unbreakable: [
      { title: "Schlaf-Reset-Tag", description: "Heute komplett ohne Bildschirm nach 20 Uhr. Buch lesen, früh schlafen gehen.", duration: 60 },
    ],
  },
};

/**
 * Gibt zufällige Templates für eine Kategorie + Schwierigkeit zurück.
 */
export function getTemplatesForDifficulty(category, difficulty, count = 3) {
  const catTemplates = QUEST_TEMPLATES[category] || QUEST_TEMPLATES.fitness;
  const tierTemplates = catTemplates[difficulty] || catTemplates.everyday || [];
  const shuffled = [...tierTemplates].sort(() => Math.random() - 0.5);
  return shuffled.slice(0, count);
}