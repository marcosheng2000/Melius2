/**
 * CHARAKTER-DEFINITIONEN
 * ══════════════════════════════════════════════════════════════════════
 * Alle Charaktere sind hier definiert. Dreistufige Entwicklung,
 * 5 Seltenheitsstufen (Common → Legendary).
 * Emoji-Art: Common simpel, Legendary detailliert & imposant.
 * ══════════════════════════════════════════════════════════════════════
 */

export const RARITY = {
  common:    { label: "Gewöhnlich", color: "text-slate-400",  bg: "bg-slate-800/60",   border: "border-slate-600/40",  glow: "",                          pullChance: 55 },
  uncommon:  { label: "Ungewöhnlich",color: "text-emerald-400",bg: "bg-emerald-950/60",border: "border-emerald-700/40",glow: "shadow-emerald-900/40",     pullChance: 27 },
  rare:      { label: "Selten",     color: "text-sky-400",   bg: "bg-sky-950/60",     border: "border-sky-700/40",    glow: "shadow-sky-900/40",         pullChance: 12 },
  epic:      { label: "Episch",     color: "text-violet-400",bg: "bg-violet-950/60",  border: "border-violet-600/40", glow: "shadow-violet-800/50",      pullChance: 5  },
  legendary: { label: "Legendär",  color: "text-amber-400", bg: "bg-amber-950/60",   border: "border-amber-500/60",  glow: "shadow-amber-700/60",       pullChance: 1  },
};

// Zieh-Kosten (in Coins)
export const PULL_COSTS = {
  single: 100,   // 1 Ziehung
  multi:  900,   // 10 Ziehungen (10% Rabatt)
};

// Alle Charaktere (Evolution-Ketten)
export const CHARACTERS = [

  // ── COMMON ────────────────────────────────────────────────────────
  { id: "spark_1",    name: "Fünkchen",     rarity: "common",    stage: 1, evolvesTo: "spark_2",    category: "fitness",       art: "🔥",              desc: "Ein kleines Fünkchen, das gerade erst erwacht ist." },
  { id: "spark_2",    name: "Flammus",      rarity: "common",    stage: 2, evolvesFrom: "spark_1",  evolvesTo: "spark_3",      category: "fitness",       art: "🔥💪",             desc: "Flammus hat seine Muskeln entdeckt und trainiert täglich." },
  { id: "spark_3",    name: "Infernox",     rarity: "uncommon",  stage: 3, evolvesFrom: "spark_2",  category: "fitness",       art: "🔥💪🦁",           desc: "Infernox brennt mit der Kraft eines wilden Löwen." },

  { id: "leaf_1",     name: "Blättchen",    rarity: "common",    stage: 1, evolvesTo: "leaf_2",     category: "achtsamkeit",   art: "🌿",              desc: "Ruhig und still, findet es Frieden in kleinen Momenten." },
  { id: "leaf_2",     name: "Waldos",       rarity: "common",    stage: 2, evolvesFrom: "leaf_1",   evolvesTo: "leaf_3",       category: "achtsamkeit",   art: "🌿🌸",             desc: "Waldos hat gelernt, im Moment zu leben und zu blühen." },
  { id: "leaf_3",     name: "Serenalyx",    rarity: "rare",      stage: 3, evolvesFrom: "leaf_2",   category: "achtsamkeit",   art: "🌿🌸✨🕊️",        desc: "Serenalyx strahlt innere Stille aus und berührt Herzen." },

  { id: "book_1",     name: "Blöckchen",    rarity: "common",    stage: 1, evolvesTo: "book_2",     category: "lernen",        art: "📚",              desc: "Blöckchen liebt es, Wissen zu sammeln – Seite für Seite." },
  { id: "book_2",     name: "Leserikus",    rarity: "common",    stage: 2, evolvesFrom: "book_1",   evolvesTo: "book_3",       category: "lernen",        art: "📚🎓",             desc: "Leserikus hat bereits ganze Bibliotheken verschlungen." },
  { id: "book_3",     name: "Omniwise",     rarity: "rare",      stage: 3, evolvesFrom: "book_2",   category: "lernen",        art: "📚🎓🔮✨",         desc: "Omniwise vereint alles Wissen des Universums in sich." },

  // ── UNCOMMON ──────────────────────────────────────────────────────
  { id: "bolt_1",     name: "Stöpsel",      rarity: "uncommon",  stage: 1, evolvesTo: "bolt_2",     category: "produktivitaet", art: "⚡",             desc: "Stöpsel ist immer geladen und bereit für die nächste Aufgabe." },
  { id: "bolt_2",     name: "Voltix",       rarity: "uncommon",  stage: 2, evolvesFrom: "bolt_1",   evolvesTo: "bolt_3",        category: "produktivitaet", art: "⚡🤖",           desc: "Voltix erledigt Aufgaben mit blitzschneller Präzision." },
  { id: "bolt_3",     name: "Thundercore",  rarity: "epic",      stage: 3, evolvesFrom: "bolt_2",   category: "produktivitaet", art: "⚡🤖🌩️👑",       desc: "Thundercore ist die ultimative Produktivitätsmaschine." },

  { id: "star_1",     name: "Glimmsi",      rarity: "uncommon",  stage: 1, evolvesTo: "star_2",     category: "soziales",      art: "⭐",              desc: "Glimmsi bringt überall Licht und Freude in Gespräche." },
  { id: "star_2",     name: "Luminos",      rarity: "uncommon",  stage: 2, evolvesFrom: "star_1",   evolvesTo: "star_3",       category: "soziales",      art: "⭐🌟",             desc: "Luminos strahlt so hell, dass alle ihm folgen möchten." },
  { id: "star_3",     name: "Solarius",     rarity: "epic",      stage: 3, evolvesFrom: "star_2",   category: "soziales",      art: "⭐🌟☀️💫",        desc: "Solarius ist eine soziale Sonne – überall geliebt und bewundert." },

  // ── RARE ──────────────────────────────────────────────────────────
  { id: "ice_1",      name: "Frostli",      rarity: "rare",      stage: 1, evolvesTo: "ice_2",      category: "achtsamkeit",   art: "❄️",              desc: "Frostli behält immer einen kühlen Kopf – sogar im Chaos." },
  { id: "ice_2",      name: "Glacius",      rarity: "rare",      stage: 2, evolvesFrom: "ice_1",    evolvesTo: "ice_3",        category: "achtsamkeit",   art: "❄️🐺",             desc: "Glacius meistert Emotionen wie ein Wolf die eisige Tundra." },
  { id: "ice_3",      name: "Crystalwulf",  rarity: "epic",      stage: 3, evolvesFrom: "ice_2",    category: "achtsamkeit",   art: "❄️🐺💎🌌",        desc: "Crystalwulf ist aus reinem Eis und leuchtet unter dem Mondlicht." },

  // ── EPIC ──────────────────────────────────────────────────────────
  { id: "shadow_1",   name: "Schattenwelpe",rarity: "epic",      stage: 1, evolvesTo: "shadow_2",   category: "fitness",       art: "🐾🌑",            desc: "Aus der Dunkelheit geboren, mit grenzenlosem Potenzial." },
  { id: "shadow_2",   name: "Umbravex",     rarity: "epic",      stage: 2, evolvesFrom: "shadow_1", evolvesTo: "shadow_3",     category: "fitness",       art: "🐾🌑🔮",           desc: "Umbravex hat die Schatten gemeistert und ist unaufhaltbar." },
  { id: "shadow_3",   name: "Voidraxus",    rarity: "legendary", stage: 3, evolvesFrom: "shadow_2", category: "fitness",       art: "🐾🌑🔮👁️🌀",      desc: "Voidraxus existiert zwischen den Dimensionen – Kraft ohne Grenzen." },

  // ── LEGENDARY (nur durch Ziehen) ──────────────────────────────────
  { id: "cosmos_1",   name: "Sternenei",    rarity: "rare",      stage: 1, evolvesTo: "cosmos_2",   category: "lernen",        art: "🥚✨",             desc: "In diesem mystischen Ei schlummert kosmische Intelligenz." },
  { id: "cosmos_2",   name: "Astralis",     rarity: "epic",      stage: 2, evolvesFrom: "cosmos_1", evolvesTo: "cosmos_3",     category: "lernen",        art: "🦅✨🌌",           desc: "Astralis fliegt durch Galaxien und trinkt Sternenwissen." },
  { id: "cosmos_3",   name: "Omnivex",      rarity: "legendary", stage: 3, evolvesFrom: "cosmos_2", category: "lernen",        art: "🦅✨🌌👁️🔱⚡🌟",   desc: "Omnivex ist das Wesen des Wissens selbst – uralte Macht, endlose Weisheit.", levelUnlock: 0 },

  { id: "dragon_1",   name: "Drachling",    rarity: "epic",      stage: 1, evolvesTo: "dragon_2",   category: "produktivitaet", art: "🐉",             desc: "Das junge Drachling brennt vor Ehrgeiz und Energie." },
  { id: "dragon_2",   name: "Pyraveth",     rarity: "epic",      stage: 2, evolvesFrom: "dragon_1", evolvesTo: "dragon_3",      category: "produktivitaet", art: "🐉🔥💪",         desc: "Pyraveth hat seine Flammen gemeistert und ist bereit für Großes." },
  { id: "dragon_3",   name: "Drakorex",     rarity: "legendary", stage: 3, evolvesFrom: "dragon_2", category: "produktivitaet", art: "🐉🔥💪👑⚔️🌋✨",  desc: "Drakorex, der Drachenkönig – Feuer, Macht und Willenskraft vereint.", levelUnlock: 0 },

  // ── LEGENDÄRE LEVEL-BELOHNUNGEN ────────────────────────────────────
  { id: "phoenix",    name: "Phönixus",     rarity: "legendary", stage: 3, category: "achtsamkeit", art: "🦅🔥🌅✨💫🔮🌸",   desc: "Der unsterbliche Phönix – aus der Asche neu geboren, für immer strahlend.", levelUnlock: 10 },
  { id: "titan",      name: "Titanikus",    rarity: "legendary", stage: 3, category: "fitness",      art: "⚡🏔️🦁👑💎🌩️🌀", desc: "Titanikus, Hüter der Berge – unzerbrechlich, ewig stark.", levelUnlock: 20 },
  { id: "celestia",   name: "Celestia",     rarity: "legendary", stage: 3, category: "soziales",     art: "🌟✨👑🌈💫🦋🌸🎆", desc: "Celestia, Göttin des Lichts – ihr Lächeln erhellt selbst die dunkelsten Seelen.", levelUnlock: 30 },
];

// Hilfsfunktionen
export function getCharacterById(id) {
  return CHARACTERS.find(c => c.id === id);
}

export function getEvolutionChain(id) {
  const char = getCharacterById(id);
  if (!char) return [];
  const chain = [];
  // Gehe zur Wurzel
  let current = char;
  while (current.evolvesFrom) {
    current = getCharacterById(current.evolvesFrom);
    if (!current) break;
  }
  // Fülle Kette
  chain.push(current);
  while (current?.evolvesTo) {
    current = getCharacterById(current.evolvesTo);
    if (current) chain.push(current);
  }
  return chain;
}

/**
 * Zieht n zufällige Charaktere basierend auf Seltenheits-Gewichtung.
 * Legendäre Charaktere mit levelUnlock > 0 sind aus dem Pull-Pool ausgeschlossen.
 */
export function pullCharacters(n = 1) {
  const pool = CHARACTERS.filter(c => c.stage === 1 && !(c.rarity === "legendary" && c.levelUnlock > 0));
  const weights = pool.map(c => RARITY[c.rarity]?.pullChance || 1);
  const totalWeight = weights.reduce((a, b) => a + b, 0);

  const results = [];
  for (let i = 0; i < n; i++) {
    let r = Math.random() * totalWeight;
    for (let j = 0; j < pool.length; j++) {
      r -= weights[j];
      if (r <= 0) { results.push(pool[j]); break; }
    }
  }
  return results;
}

/**
 * Gibt alle Charaktere zurück, die bei einem bestimmten Level freigeschaltet werden.
 */
export function getCharactersForLevel(level) {
  return CHARACTERS.filter(c => c.levelUnlock > 0 && c.levelUnlock === level);
}