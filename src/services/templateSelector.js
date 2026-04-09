/**
 * TEMPLATE SELECTOR SERVICE
 * ═══════════════════════════════════════════════════════════════════════
 * Wählt das beste Quest-Template für einen Nutzer aus – basierend auf:
 *   - Kategorie und Schwierigkeit
 *   - Nutzerfeedback (Gewichtung)
 *   - kürzlich verwendete Templates (Deduplizierung)
 *   - Kontraindikationen
 *
 * MIGRATION: Kein Base44-spezifischer Code – vollständig portierbar.
 * ═══════════════════════════════════════════════════════════════════════
 */

import {
  QUEST_TEMPLATES,
  getTemplatesForDifficulty,
  applyTemplateVariables,
} from "@/lib/questTemplates";

/**
 * Berechnet den internen Schwierigkeitsgrad (1–10) aus dem Nutzerprofil.
 *
 * @param {object} profile        – UserProfile
 * @param {string} category       – Kategorie
 * @param {string|null} lastFeedback – letztes Feedback auf Quest dieser Kategorie
 * @returns {number} 1–10
 */
export function calculateInternalDifficulty(profile, category, lastFeedback = null) {
  const totalXp = profile?.total_xp || 0;

  // Basis: XP-basierte Stufe (1–10)
  let base;
  if (totalXp < 100)       base = 1;
  else if (totalXp < 300)  base = 2;
  else if (totalXp < 600)  base = 3;
  else if (totalXp < 1000) base = 4;
  else if (totalXp < 1500) base = 5;
  else if (totalXp < 2500) base = 6;
  else if (totalXp < 4000) base = 7;
  else if (totalXp < 6000) base = 8;
  else if (totalXp < 9000) base = 9;
  else                     base = 10;

  // Nutzer-bevorzugte Schwierigkeit aus Profil
  const prefMap = { leicht: -1, mittel: 0, schwer: 1 };
  base += prefMap[profile?.difficulty] ?? 0;

  // Feedback-Anpassung
  if (lastFeedback === "zu_leicht")     base = Math.min(base + 2, 10);
  if (lastFeedback === "zu_schwer")     base = Math.max(base - 2, 1);
  if (lastFeedback === "genau_richtig") { /* keine Änderung */ }

  return Math.max(1, Math.min(10, base));
}

/**
 * Konvertiert internen Schwierigkeitsgrad (1–10) in sichtbaren Tier-Key.
 * @param {number} internal
 * @returns {"effortless"|"everyday"|"hard"|"unbreakable"}
 */
export function internalToVisibleDifficulty(internal) {
  if (internal <= 2)  return "effortless";
  if (internal <= 5)  return "everyday";
  if (internal <= 7)  return "hard";
  return "unbreakable";
}

/**
 * Wählt ein Template aus basierend auf Gewichtung.
 *
 * @param {string}   category         – Quest-Kategorie
 * @param {number}   internalDifficulty – 1–10
 * @param {object}   options
 * @param {string[]} options.recentTemplateIds  – kürzlich verwendete Template-IDs (ausschließen)
 * @param {object}   options.feedbackMap        – { templateId: "positive"|"negative" }
 * @param {string[]} options.userContraindications – Nutzer-Tags die Templates ausschließen
 * @param {string[]} options.excludeIds          – explizit ausschließen (z. B. für Reroll)
 * @returns {object|null} – Template oder null
 */
export function selectTemplate(category, internalDifficulty, options = {}) {
  const {
    recentTemplateIds = [],
    feedbackMap = {},
    userContraindications = [],
    excludeIds = [],
  } = options;

  // 1. Passende Templates filtern
  let candidates = getTemplatesForDifficulty(category, internalDifficulty);

  // 2. Kontraindikationen ausfiltern
  if (userContraindications.length > 0) {
    candidates = candidates.filter(t =>
      !t.contraindications.some(c => userContraindications.includes(c))
    );
  }

  // 3. Explizit ausgeschlossene IDs entfernen
  const allExclude = new Set([...excludeIds]);
  candidates = candidates.filter(t => !allExclude.has(t.id));

  // Wenn nach Filterung nichts mehr übrig → kürzlich verwendete wieder erlauben
  let pool = candidates.filter(t => !recentTemplateIds.includes(t.id));
  if (pool.length === 0) pool = candidates; // Fallback: alle erlauben
  if (pool.length === 0) return null;

  // 4. Gewichtetes Zufallssampling
  const weights = pool.map(t => {
    const feedback = feedbackMap[t.id];
    if (feedback === "positive")  return 2.5;
    if (feedback === "negative")  return 0.3;
    return 1.0;
  });

  const totalWeight = weights.reduce((a, b) => a + b, 0);
  let rand = Math.random() * totalWeight;
  for (let i = 0; i < pool.length; i++) {
    rand -= weights[i];
    if (rand <= 0) return pool[i];
  }
  return pool[pool.length - 1];
}

/**
 * Wählt 2 unterschiedliche Templates aus (für reguläre Quest + adaptive Quest).
 *
 * @param {string}  category
 * @param {number}  internalDifficulty
 * @param {object}  options  – gleiche Options wie selectTemplate
 * @returns {[object|null, object|null]} [regularTemplate, adaptiveTemplate]
 */
export function selectTemplatePair(category, internalDifficulty, options = {}) {
  const t1 = selectTemplate(category, internalDifficulty, options);
  const t2 = selectTemplate(category, internalDifficulty, {
    ...options,
    excludeIds: [...(options.excludeIds || []), t1?.id].filter(Boolean),
  });
  return [t1, t2 || t1];
}

/**
 * Reward-Berechnung basierend auf Template + interner Schwierigkeit.
 * @param {object} template
 * @param {number} internalDifficulty
 * @param {number} multiplier – z. B. 1.3 für adaptive Quest
 * @returns {{ coins: number, xp: number, durationMinutes: number }}
 */
export function calculateRewards(template, internalDifficulty, multiplier = 1.0) {
  const ratio = (internalDifficulty - 1) / 9; // 0.0 – 1.0
  const coins = Math.round(
    (template.reward_base_min + (template.reward_base_max - template.reward_base_min) * ratio) * multiplier
  );

  // XP ≈ coins / 15 (grobe Relation)
  const xp = Math.round(coins / 15);

  // Dauer aus Variablen-Range oder erstem Eintrag
  const ranges = Object.values(template.variable_ranges || {});
  const levelRange = template.variable_ranges?.[internalDifficulty] || ranges[0] || [10, 20];
  const durationMinutes = template.variable_type === "minutes"
    ? Math.round(levelRange[0] + (levelRange[1] - levelRange[0]) * ratio)
    : template.variable_type === "none"
      ? 20
      : Math.max(5, Math.round((levelRange[0] + levelRange[1]) / 2 * 0.5)); // count → grobe Minutenschätzung

  return { coins, xp, durationMinutes };
}

/**
 * Gibt ein Feedback-Map aus einer Liste abgeschlossener Quests zurück.
 * { templateId: "positive" | "negative" }
 *
 * @param {object[]} completedQuests  – mit Feld `feedback` und `template_id`
 * @returns {object}
 */
export function buildFeedbackMap(completedQuests) {
  const map = {};
  for (const q of completedQuests) {
    if (!q.template_id || !q.feedback) continue;
    if (q.feedback === "gefaellt_mir")       map[q.template_id] = "positive";
    if (q.feedback === "gefaellt_mir_nicht") map[q.template_id] = "negative";
    // zu_leicht / zu_schwer beeinflusst Difficulty, nicht Template-Gewichtung
  }
  return map;
}

/**
 * Letztes Feedback in einer Kategorie (beeinflusst Difficulty-Berechnung).
 * @param {object[]} completedQuests
 * @param {string}   category
 * @returns {string|null}
 */
export function getLastDifficultyFeedback(completedQuests, category) {
  const relevant = completedQuests
    .filter(q => q.category === category && ["zu_leicht", "zu_schwer", "genau_richtig"].includes(q.feedback))
    .sort((a, b) => new Date(b.completed_at || b.created_date) - new Date(a.completed_at || a.created_date));
  return relevant[0]?.feedback ?? null;
}