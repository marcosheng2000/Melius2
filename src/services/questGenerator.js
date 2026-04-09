/**
 * QUEST GENERATOR SERVICE
 * ═══════════════════════════════════════════════════════════════════════
 * Haupt-Einstiegspunkt für die Quest-Generierung.
 *
 * Unterstützt 2 Modi (automatisch):
 *   1. "openai" – OpenAI via eigene Backend-Funktion (functions/aiInvoke.js)
 *   2. "rules"  – Regelbasierter Fallback (vollwertig, kein Notbehelf)
 *
 * Der Modus wird automatisch gewählt:
 *   → OpenAI wenn invokeLLM() erfolgreich antwortet
 *   → rules  wenn OpenAI nicht verfügbar oder fehlschlägt
 *
 * ARCHITEKTUR:
 *   UI / Pages
 *     └── services/questGenerator.js  ← dieser Service
 *           ├── services/templateSelector.js  (Template-Auswahl + Rewards)
 *           ├── lib/questTemplates.js          (Template-Pool)
 *           └── services/ai.js                 (OpenAI-Aufruf)
 *
 * MIGRATION: Kein Base44-spezifischer Code. Nur services/ai.js + aiInvoke.js tauschen.
 * ═══════════════════════════════════════════════════════════════════════
 */

import moment from "moment";
import { invokeLLM } from "@/services/ai";
import { applyTemplateVariables } from "@/lib/questTemplates";
import {
  calculateInternalDifficulty,
  internalToVisibleDifficulty,
  selectTemplate,
  selectTemplatePair,
  calculateRewards,
  buildFeedbackMap,
  getLastDifficultyFeedback,
} from "@/services/templateSelector";

// ── OPENAI: Template-basierte Personalisierung ──────────────────────────

/**
 * Personalisiert einen Template-Slot via OpenAI.
 * KI erfindet KEINE freie Quest – sie personalisiert nur Titel/Beschreibung.
 *
 * @param {object} template
 * @param {{ title, description, value, type }} applied  – Variablen bereits eingesetzt
 * @param {object} profile
 * @param {boolean} isAdaptive
 * @returns {Promise<{ title, description }|null>}
 */
async function personalizeViaOpenAI(template, applied, profile, isAdaptive) {
  const prompt = `Du bist ein persönlicher Coach in der Melius Self-Improvement App.
Personalisiere diese Quest leicht für den Nutzer. Verwende das Template als Basis – ändere NUR Titel und Beschreibung minimal, um sie persönlicher zu machen.

TEMPLATE:
Titel: "${applied.title}"
Beschreibung: "${applied.description}"
Variable: ${template.variable_type} = ${applied.value}

NUTZERPROFIL:
- Ziele: ${profile?.personal_text || "nicht angegeben"}
- Interessen: ${JSON.stringify(profile?.interests || {})}
- Level: ${profile?.level || 1}, XP: ${profile?.total_xp || 0}
${isAdaptive ? "- Dies ist die ADAPTIVE Quest: stärker personalisieren, motivierender formulieren." : ""}

REGELN:
- Titel: max. 7 Wörter, kein "Quest" im Titel, Variable ({count}/{minutes}) beibehalten
- Beschreibung: 1–2 Sätze, konkrete Anleitung, Variable beibehalten
- KEINE komplett anderen Aktivitäten erfinden
- Antworte NUR mit JSON`;

  return invokeLLM({
    prompt,
    responseJsonSchema: {
      type: "object",
      properties: {
        title: { type: "string" },
        description: { type: "string" },
      },
      required: ["title", "description"],
    },
  });
}

// ── QUEST AUFBAUEN aus Template + Personalisierung ─────────────────────

function buildQuestFromTemplate({
  template,
  applied,
  personalized,
  internalDifficulty,
  rewards,
  user,
  category,
  today,
  isAdaptive,
  generationMode,
  rerollCount = 0,
}) {
  const title       = personalized?.title       || applied.title;
  const description = personalized?.description || applied.description;

  return {
    user_email:          user.email,
    date:                today,
    category,
    template_id:         template.id,
    title,
    description,
    duration_minutes:    rewards.durationMinutes,
    coin_reward:         rewards.coins,
    xp_reward:           rewards.xp,
    internal_difficulty: internalDifficulty,
    difficulty:          internalToVisibleDifficulty(internalDifficulty),
    has_timer:           applied.hasTimer  ?? (template.has_timer  ?? true),
    quest_type:          applied.questType ?? (template.quest_type ?? "timer"),
    status:              "pending",
    source:              generationMode === "openai" ? "ai" : "system",
    generation_mode:     generationMode,
    is_adaptive:         isAdaptive,
    reroll_count:        rerollCount,
  };
}

// ── HAUPT-GENERIERUNG ──────────────────────────────────────────────────

/**
 * Generiert 2 Quests für einen Nutzer / eine Kategorie:
 *   [0] reguläre Quest
 *   [1] adaptive Quest (personalisierter, höhere Belohnung)
 *
 * @param {object} params
 * @param {object} params.user           – { email, full_name }
 * @param {object} params.profile        – UserProfile
 * @param {string} params.category       – Kategorie-Key
 * @param {object[]} params.recentQuests – letzte abgeschlossene Quests (für Deduplizierung + Feedback)
 * @returns {Promise<[object, object]>}  – [regularQuest, adaptiveQuest]
 */
export async function generateDailyQuestSet({ user, profile, category, recentQuests = [] }) {
  const today = moment().format("YYYY-MM-DD");

  // 1. Schwierigkeit berechnen
  const lastFeedback = getLastDifficultyFeedback(recentQuests, category);
  const internalDifficulty = calculateInternalDifficulty(profile, category, lastFeedback);

  // 2. Template-Auswahl (2 verschiedene)
  const feedbackMap = buildFeedbackMap(recentQuests);
  const recentIds   = recentQuests.slice(0, 14).map(q => q.template_id).filter(Boolean);
  const [t1, t2] = selectTemplatePair(category, internalDifficulty, { recentTemplateIds: recentIds, feedbackMap });

  if (!t1) {
    // Äußerster Fallback: statische Quest
    return [_staticFallback(user, category, today, false), _staticFallback(user, category, today, true)];
  }

  // 3. Variablen einsetzen
  const applied1 = applyTemplateVariables(t1, internalDifficulty);
  const applied2 = applyTemplateVariables(t2, internalDifficulty);

  // 4. Rewards berechnen
  const rewards1 = calculateRewards(t1, internalDifficulty, 1.0);
  const rewards2 = calculateRewards(t2, internalDifficulty, 1.35); // adaptive = +35%

  // 5. OpenAI-Personalisierung versuchen
  let p1 = null, p2 = null, mode = "rules";
  try {
    const [r1, r2] = await Promise.all([
      personalizeViaOpenAI(t1, applied1, profile, false),
      personalizeViaOpenAI(t2, applied2, profile, true),
    ]);
    if (r1?.title) { p1 = r1; p2 = r2; mode = "openai"; }
  } catch {
    // Fallback zu rules
  }

  const regular = buildQuestFromTemplate({
    template: t1, applied: applied1, personalized: p1,
    internalDifficulty, rewards: rewards1,
    user, category, today, isAdaptive: false, generationMode: mode,
  });

  const adaptive = buildQuestFromTemplate({
    template: t2, applied: applied2, personalized: p2,
    internalDifficulty, rewards: rewards2,
    user, category, today, isAdaptive: true, generationMode: mode,
  });

  return [regular, adaptive];
}

/**
 * Generiert eine neue adaptive Quest (Reroll).
 * Schließt die aktuelle Template-ID aus.
 *
 * @param {object} params
 * @param {object} params.user
 * @param {object} params.profile
 * @param {string} params.category
 * @param {string} params.currentTemplateId  – aktuelles Template (ausschließen)
 * @param {object[]} params.recentQuests
 * @param {number}   params.rerollCount       – aktueller Reroll-Zähler
 * @returns {Promise<object>}
 */
export async function rerollAdaptiveQuest({ user, profile, category, currentTemplateId, recentQuests = [], rerollCount = 0 }) {
  const today = moment().format("YYYY-MM-DD");
  const lastFeedback = getLastDifficultyFeedback(recentQuests, category);
  const internalDifficulty = calculateInternalDifficulty(profile, category, lastFeedback);

  const feedbackMap = buildFeedbackMap(recentQuests);
  const recentIds   = recentQuests.slice(0, 7).map(q => q.template_id).filter(Boolean);

  const template = selectTemplate(category, internalDifficulty, {
    recentTemplateIds: recentIds,
    feedbackMap,
    excludeIds: [currentTemplateId].filter(Boolean),
  });

  if (!template) return _staticFallback(user, category, today, true, rerollCount);

  const applied = applyTemplateVariables(template, internalDifficulty);
  const rewards  = calculateRewards(template, internalDifficulty, 1.35);

  let personalized = null, mode = "rules";
  try {
    const p = await personalizeViaOpenAI(template, applied, profile, true);
    if (p?.title) { personalized = p; mode = "openai"; }
  } catch {}

  return buildQuestFromTemplate({
    template, applied, personalized,
    internalDifficulty, rewards,
    user, category, today,
    isAdaptive: true, generationMode: mode, rerollCount,
  });
}

// ── STATISCHER FALLBACK ────────────────────────────────────────────────

function _staticFallback(user, category, today, isAdaptive, rerollCount = 0) {
  const fallbacks = {
    fitness:        ["10 Liegestütze jetzt", "Steh auf, mach 10 Liegestütze. Kein Aufwärmen nötig.", false, "opportunity"],
    lernen:         ["10 Minuten fokussiert lesen", "Buch oder Artikel – 10 Minuten ohne Unterbrechung.", true, "timer"],
    achtsamkeit:    ["Box Breathing – 5 Zyklen", "Atme 4s ein, 4 halten, 4 aus, 4 halten. 5 Zyklen.", true, "timer"],
    produktivitaet: ["3 Aufgaben von der Liste", "Öffne deine To-Do-Liste und erledige 3 Aufgaben vollständig.", false, "daily"],
    disziplin:      ["Handy 30 Minuten weglegen", "Handy in anderen Raum für 30 Minuten. Kein Nachschauen.", false, "daily"],
    soziales:       ["Schreibe jemandem eine Nachricht", "Schreibe einer Person die du schätzt eine ehrliche Nachricht.", false, "opportunity"],
    ernaehrung:     ["2 Gläser Wasser trinken", "Trink heute mindestens 2 große Gläser Wasser.", false, "daily"],
    schule:         ["20 Minuten Hausaufgaben", "Setz dich hin und arbeite 20 Minuten konzentriert.", true, "timer"],
    kochen:         ["Gesunde Mahlzeit zubereiten", "Koch dir heute etwas Gesundes. Keine Fertigprodukte.", false, "daily"],
    kreativitaet:   ["5 Ideen aufschreiben", "Schreib 5 kreative Ideen auf – kein Filtern.", false, "opportunity"],
    schlaf:         ["Abendroutine heute", "Handy weg, Zimmer abdunkeln – bewusste Abendroutine.", false, "daily"],
  };
  const [title, description, hasTimer, questType] = fallbacks[category] || ["Fokus-Session", "Widme dich konzentriert deiner Aufgabe.", true, "timer"];

  return {
    user_email:          user.email,
    date:                today,
    category,
    template_id:         null,
    title,
    description,
    duration_minutes:    15,
    coin_reward:         400,
    xp_reward:           25,
    internal_difficulty: 3,
    difficulty:          "everyday",
    has_timer:           hasTimer,
    quest_type:          questType,
    status:              "pending",
    source:              "system",
    generation_mode:     "rules",
    is_adaptive:         isAdaptive,
    reroll_count:        rerollCount,
  };
}

// ── RE-EXPORT für Backward-Kompatibilität ──────────────────────────────

export { calculateInternalDifficulty, internalToVisibleDifficulty } from "@/services/templateSelector";