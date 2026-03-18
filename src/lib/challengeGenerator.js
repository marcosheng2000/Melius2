/**
 * Challenge Generator – saubere, klar getrennte Logik
 *
 * Strategie:
 * 1. Templates nach Nutzer-Kategorien filtern
 * 2. Wenn genug Templates (≥9): KI wählt aus Templates die besten 9 aus (3+3+3)
 * 3. Wenn wenige Templates (3–8): KI wählt + füllt Lücken mit passenden Templates auf
 * 4. Wenn keine Templates: KI generiert 9 Challenges frei (Fallback)
 * 5. Ganz ohne KI-Profil: zufällige Template-Auswahl (3+3+3)
 */

import { base44 } from "@/api/base44Client";

const DIFF_MULT = { leicht: 1, mittel: 1.5, schwer: 2.2 };
const pick = (arr, n) => [...arr].sort(() => Math.random() - 0.5).slice(0, n);

/**
 * Hauptfunktion: Generiert exakt 9 DailyChallenges für einen Nutzer
 * @param {object} user - base44 User-Objekt
 * @param {object} prof - UserProfile-Objekt
 * @param {string} today - YYYY-MM-DD
 * @returns {Promise<DailyChallenge[]>}
 */
export async function generateDailyChallenges(user, prof, today) {
  const templates = await base44.entities.ChallengeTemplate.filter({ active: true });
  const goals = prof.goals || [];
  const hasAiProfile = !!(prof.personal_text?.trim() && prof.ai_analysis);

  // Filter templates by user goals (fallback: all templates)
  const relevant = goals.length > 0
    ? templates.filter(t => goals.includes(t.category))
    : templates;
  const pool = relevant.length >= 9 ? relevant : templates;

  // Group by difficulty
  const byDiff = { leicht: [], mittel: [], schwer: [] };
  pool.forEach(t => {
    const d = t.difficulty;
    if (byDiff[d]) byDiff[d].push(t);
    else byDiff.mittel.push(t);
  });

  let selected; // array of template-like objects with title, description, etc.

  if (hasAiProfile && pool.length >= 9) {
    // KI wählt die besten Templates aus dem Pool
    selected = await selectTemplatesWithAI(prof, pool, byDiff);
  } else if (hasAiProfile && pool.length < 9) {
    // KI generiert fehlende Challenges
    selected = await fillWithAI(prof, byDiff, today);
  } else {
    // Einfache Zufallsauswahl
    selected = [
      ...pick(byDiff.leicht, 3),
      ...pick(byDiff.mittel, 3),
      ...pick(byDiff.schwer, 3),
    ];
  }

  // Sicherstellen: max 3 pro Schwierigkeit
  const byDiffSelected = { leicht: [], mittel: [], schwer: [] };
  selected.forEach(s => {
    const d = s.difficulty;
    if (byDiffSelected[d] && byDiffSelected[d].length < 3) byDiffSelected[d].push(s);
    else if (byDiffSelected.mittel.length < 3) byDiffSelected.mittel.push({ ...s, difficulty: "mittel" });
  });
  const finalSelected = [
    ...byDiffSelected.leicht,
    ...byDiffSelected.mittel,
    ...byDiffSelected.schwer,
  ];

  // In DB speichern
  const created = [];
  for (const t of finalSelected) {
    const mult = DIFF_MULT[t.difficulty] || 1;
    const isFromTemplate = !!t.id && t.id !== "ai";
    const c = await base44.entities.DailyChallenge.create({
      user_email: user.email,
      date: today,
      template_id: isFromTemplate ? t.id : "ai_generated",
      title: t.title,
      description: t.description || "",
      category: t.category || goals[0] || "produktivitaet",
      estimated_minutes: t.estimated_minutes || 10,
      difficulty: t.difficulty,
      coin_reward: Math.round((t.base_coin_reward || t.coin_reward || 10) * mult),
      xp_reward: Math.round((t.base_xp_reward || t.xp_reward || 15) * mult),
      status: "pending",
    });
    created.push(c);
  }
  return created;
}

/**
 * KI wählt aus vorhandenen Templates die passendsten aus (3+3+3)
 */
async function selectTemplatesWithAI(prof, pool, byDiff) {
  const goals = prof.goals || [];
  const analysis = prof.ai_analysis || {};

  // Baue vereinfachte Template-Liste für KI
  const templateSummaries = pool.slice(0, 50).map(t => ({
    id: t.id,
    title: t.title,
    category: t.category,
    difficulty: t.difficulty,
    estimated_minutes: t.estimated_minutes,
  }));

  const result = await base44.integrations.Core.InvokeLLM({
    prompt: `Du bist ein Coaching-Assistent. Wähle aus den folgenden Challenge-Templates die 9 passendsten für diesen Nutzer aus – genau 3 leichte, 3 mittlere, 3 schwere.

NUTZERPROFIL:
- Gewählte Bereiche: ${goals.join(", ")}
- Persönliche Ziele: ${analysis.nutzerziele?.join(", ") || "nicht angegeben"}
- Erkannte Probleme: ${analysis.probleme?.join(", ") || "nicht angegeben"}
- Bevorzugte Schwierigkeit: ${prof.difficulty || "mittel"}

VERFÜGBARE TEMPLATES:
${JSON.stringify(templateSummaries, null, 2)}

Antworte NUR mit einem JSON-Array der 9 ausgewählten Template-IDs in der Form:
{"selected_ids": ["id1", "id2", ...]}
Wähle genau 3 mit difficulty="leicht", 3 mit difficulty="mittel", 3 mit difficulty="schwer".`,
    response_json_schema: {
      type: "object",
      properties: {
        selected_ids: { type: "array", items: { type: "string" } }
      }
    }
  });

  const selectedIds = result?.selected_ids || [];
  const selectedTemplates = selectedIds
    .map(id => pool.find(t => t.id === id))
    .filter(Boolean);

  // Fallback: wenn KI nicht genug zurückgibt
  if (selectedTemplates.length < 9) {
    const usedIds = new Set(selectedIds);
    ["leicht", "mittel", "schwer"].forEach(diff => {
      const count = selectedTemplates.filter(t => t.difficulty === diff).length;
      if (count < 3) {
        const fillPool = (byDiff[diff] || []).filter(t => !usedIds.has(t.id));
        pick(fillPool, 3 - count).forEach(t => { selectedTemplates.push(t); usedIds.add(t.id); });
      }
    });
  }

  return selectedTemplates;
}

/**
 * KI füllt fehlende Challenges auf (wenn Templates nicht reichen)
 */
async function fillWithAI(prof, byDiff, today) {
  const goals = prof.goals || [];
  const analysis = prof.ai_analysis || {};

  // Was haben wir bereits?
  const existing = {
    leicht: pick(byDiff.leicht, 3),
    mittel: pick(byDiff.mittel, 3),
    schwer: pick(byDiff.schwer, 3),
  };
  const need = {
    leicht: 3 - existing.leicht.length,
    mittel: 3 - existing.mittel.length,
    schwer: 3 - existing.schwer.length,
  };
  const totalNeed = need.leicht + need.mittel + need.schwer;

  const aiGenerated = [];
  if (totalNeed > 0) {
    const result = await base44.integrations.Core.InvokeLLM({
      prompt: `Du bist ein Coaching-Assistent. Erstelle ${totalNeed} fehlende Challenges auf Deutsch.

NUTZERPROFIL:
- Bereiche: ${goals.join(", ")}
- Ziele: ${analysis.nutzerziele?.join(", ") || ""}
- Probleme: ${analysis.probleme?.join(", ") || ""}
- Text: "${prof.personal_text?.slice(0, 200) || ""}"

Benötigt: ${need.leicht} leichte (2–5 Min), ${need.mittel} mittlere (5–15 Min), ${need.schwer} schwere (15–30 Min).
Jede Challenge: konkreter Titel, klare Handlung, sofort umsetzbar.`,
      response_json_schema: {
        type: "object",
        properties: {
          challenges: {
            type: "array",
            items: {
              type: "object",
              properties: {
                title: { type: "string" },
                description: { type: "string" },
                category: { type: "string" },
                difficulty: { type: "string", enum: ["leicht", "mittel", "schwer"] },
                estimated_minutes: { type: "number" },
                coin_reward: { type: "number" },
                xp_reward: { type: "number" }
              }
            }
          }
        }
      }
    });
    (result?.challenges || []).forEach(c => {
      aiGenerated.push({ ...c, id: "ai" });
    });
  }

  return [
    ...existing.leicht, ...existing.mittel, ...existing.schwer,
    ...aiGenerated
  ];
}

/**
 * Generiert Extra-Challenges nach "Mehr Zeit" – ohne Duplikate
 */
export async function generateExtraChallenges(user, prof, today, existingChallenges, count = 2) {
  const templates = await base44.entities.ChallengeTemplate.filter({ active: true });
  const usedTemplateIds = new Set(existingChallenges.map(c => c.template_id).filter(id => id !== "ai_generated"));
  const available = templates.filter(t => !usedTemplateIds.has(t.id));

  if (!available.length) return [];

  const goals = prof.goals || [];
  const relevant = available.filter(t => goals.includes(t.category));
  const pool = relevant.length >= count ? relevant : available;
  const picked = pick(pool, count);

  const created = [];
  for (const t of picked) {
    const mult = DIFF_MULT[t.difficulty] || 1;
    const c = await base44.entities.DailyChallenge.create({
      user_email: user.email,
      date: today,
      template_id: t.id,
      title: t.title,
      description: t.description || "",
      category: t.category,
      estimated_minutes: t.estimated_minutes,
      difficulty: t.difficulty,
      coin_reward: Math.round((t.base_coin_reward || 10) * mult),
      xp_reward: Math.round((t.base_xp_reward || 15) * mult),
      status: "pending",
    });
    created.push(c);
  }
  return created;
}