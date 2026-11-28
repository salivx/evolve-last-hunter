// =====================================================================
// config.js — toutes les données réglables du jeu (approche "data-driven").
// Unités : les vitesses sont en pixels / frame et les forces en pixels / frame²,
// comme dans les exemples du cours (la simulation tourne à 60 pas / seconde).
// Les durées (timers) sont en secondes.
// =====================================================================

const DT = 1 / 60;            // pas de simulation fixe (s)
const TAU = Math.PI * 2;
const ARENA_R = 1150;         // rayon de l'arène circulaire
const HALF = ARENA_R + 420;   // demi-taille du fond pré-rendu

// Petites fonctions utilitaires (sans p5, pour pouvoir les utiliser partout)
const rand = (a, b) => a + Math.random() * (b - a);
const clampv = (v, a, b) => (v < a ? a : v > b ? b : v);
const lerpv = (a, b, t) => a + (b - a) * t;
const angDiff = (a, b) => { let d = a - b; while (d > Math.PI) d -= TAU; while (d < -Math.PI) d += TAU; return d; };

// ---------------------------------------------------------------------
// Statistiques de base de chaque type d'ennemi
// ---------------------------------------------------------------------
const TYPES = {
  swarm:     { r: 11, hp: 18,   maxSpeed: 3.0,  maxForce: 0.45, xp: 1,  col: [176, 80, 255], dmg: 7,  legs: 6, mass: 1 },
  hunter:    { r: 16, hp: 46,   maxSpeed: 2.55, maxForce: 0.35, xp: 3,  col: [255, 55, 80],  dmg: 14, legs: 8, mass: 2 },
  flanker:   { r: 13, hp: 28,   maxSpeed: 3.9,  maxForce: 0.55, xp: 3,  col: [70, 175, 255], dmg: 10, legs: 4, mass: 1.4 },
  spitter:   { r: 14, hp: 30,   maxSpeed: 2.2,  maxForce: 0.3,  xp: 3,  col: [255, 150, 40], dmg: 10, legs: 6, mass: 1.5, pref: 300 },
  brute:     { r: 30, hp: 230,  maxSpeed: 1.6,  maxForce: 0.22, xp: 14, col: [255, 50, 140], dmg: 22, legs: 8, mass: 8, heavy: true },
  commander: { r: 18, hp: 90,   maxSpeed: 1.9,  maxForce: 0.25, xp: 8,  col: [255, 205, 80], dmg: 0,  legs: 6, mass: 3 },
  guard:     { r: 14, hp: 40,   maxSpeed: 2.8,  maxForce: 0.4,  xp: 3,  col: [255, 170, 60], dmg: 11, legs: 6, mass: 1.6 },
  serpent:   { r: 17, hp: 170,  maxSpeed: 2.7,  maxForce: 0.28, xp: 12, col: [90, 255, 160], dmg: 14, legs: 0, mass: 3 },
  segment:   { r: 12, hp: 1,    maxSpeed: 4.5,  maxForce: 0.9,  xp: 0,  col: [90, 255, 160], dmg: 8,  legs: 2, mass: 1, noCount: true },
  mite:      { r: 9,  hp: 12,   maxSpeed: 2.6,  maxForce: 0.3,  xp: 3,  col: [120, 255, 220], dmg: 0, legs: 6, mass: 0.8, noCount: true, prey: true },
  sentinel:  { r: 15, hp: 55,   maxSpeed: 2.2,  maxForce: 0.25, xp: 5,  col: [120, 200, 255], dmg: 10, legs: 4, mass: 2 },
  mimic:     { r: 14, hp: 50,   maxSpeed: 3.1,  maxForce: 0.45, xp: 6,  col: [255, 90, 230], dmg: 12, legs: 6, mass: 1.5 },
  boss:      { r: 62, hp: 2300, maxSpeed: 1.8,  maxForce: 0.25, xp: 0,  col: [255, 40, 140], dmg: 20, legs: 8, mass: 60, heavy: true, boss: true },
  frag:      { r: 30, hp: 1,    maxSpeed: 2.75, maxForce: 0.4,  xp: 10, col: [255, 70, 170], dmg: 15, legs: 8, mass: 12, heavy: true, boss: true },
};

// ---------------------------------------------------------------------
// Paramètres globaux des steering behaviors (modifiables par les sliders)
// ---------------------------------------------------------------------
const STEER = {
  predictionFrames: 12,   // pursue / evade : combien de frames on anticipe
  wanderDistance: 70,     // distance du cercle de wander devant le véhicule
  wanderRadius: 30,       // rayon du cercle de wander
  wanderDisplace: 0.35,   // variation max de l'angle theta à chaque frame
  lookAhead: 70,          // longueur max du vecteur "ahead" (évitement)
  separationDist: 34,     // distance de séparation souhaitée
  neighborRadius: 72,     // rayon de voisinage (alignement / cohésion)
  slowRadius: 80,         // rayon de freinage du comportement arrive
  leaderBehind: 55,       // suivi de leader : distance derrière le leader
  leaderSight: 70,        // suivi de leader : rayon du cercle devant le leader
};

// ---------------------------------------------------------------------
// Génome (algorithme génétique) : bornes min / max de chaque gène
// Les bornes garantissent l'équité : l'évolution ne peut jamais dépasser ces limites.
// ---------------------------------------------------------------------
const GENES = {
  aggr: [0.6, 1.5],    // poids de la poursuite + vitesse
  sep: [0.6, 2.2],     // poids de la séparation
  ali: [0, 1.3],       // poids de l'alignement
  coh: [0, 1.3],       // poids de la cohésion
  flank: [0, 1],       // tendance à contourner le joueur
  pref: [0.75, 1.35],  // multiplicateur de la distance préférée (tireurs)
  react: [0.8, 1.25],  // multiplicateur du temps de préparation d'attaque (min 0.8 = équitable)
  evade: [0, 1.2],     // esquive des attaques du joueur
  caution: [0, 1.5],   // évitement des zones dangereuses
  coord: [0, 1],       // encerclement coordonné
};
const TRAITS = {
  aggr: ['Bloodlust', 'Enemies press attacks harder'], sep: ['Scatter Instinct', 'The swarm spreads out to avoid your sweeps'],
  ali: ['Flowing Ranks', 'Packs move as one current'], coh: ['Hive Mind', 'Swarms cluster and regroup faster'],
  flank: ['Flanking Instinct', 'More enemies circle behind you'], pref: ['Wary Distance', 'Ranged foes keep further back'],
  react: ['Quickened Nerves', 'Attack wind-ups get shorter (capped)'], evade: ['Adaptive Reflexes', 'Enemies sidestep your swings'],
  caution: ['Hazard Sense', 'The swarm learns to avoid lava'], coord: ['Pack Tactics', 'Swarmlings encircle before striking'],
};

// ---------------------------------------------------------------------
// Armes du joueur
// MELEE[arme][étape du combo] = [arc, portée, dégâts, recul(px/s), élan(px/s), cooldown(s), épaisseur]
// SPIN[arme] = [portée, portée bonus/charge, dégâts, dégâts bonus/charge, recul, recul bonus/charge]
// ---------------------------------------------------------------------
const WEAPONS = {
  blades: { n: 'Arc Blades', d: 'Fast 3-hit combo, deadly dash strikes', cost: 0, icon: 'sword', col: '95,205,255', gc: [95, 225, 255], spd: 1 },
  great: { n: 'Greatblade', d: 'Slow crushing swings, huge knockback', cost: 30, icon: 'shatter', col: '255,170,80', gc: [255, 170, 80], spd: 0.9 },
  bow: { n: 'Plasma Bow', d: 'Ranged bolts, piercing charged shot', cost: 50, icon: 'bolt', col: '120,255,200', gc: [120, 255, 200], spd: 1.06 },
  scythe: { n: 'Void Scythe', d: 'Wide sweeps that drag enemies in', cost: 80, icon: 'scythe', col: '200,110,255', gc: [200, 110, 255], spd: 1 },
};
const MELEE = {
  blades: [[2.6, 88, 11, 260, 210, 0.24, 1], [2.6, 88, 11, 260, 210, 0.24, 1], [1.8, 104, 21, 520, 380, 0.4, 1.4]],
  great: [[2.9, 118, 27, 560, 170, 0.5, 1.8], [2.9, 118, 27, 560, 170, 0.5, 1.8], [3.5, 138, 52, 950, 320, 0.72, 2.4]],
  scythe: [[3.7, 122, 14, 200, 130, 0.33, 1.5], [3.7, 122, 14, 200, 130, 0.33, 1.5], [5.6, 142, 27, -460, 150, 0.5, 1.9]],
};
const SPIN = { blades: [108, 50, 18, 42, 500, 300], great: [135, 80, 32, 85, 800, 450], scythe: [170, 70, 16, 38, -520, -200] };

// Améliorations permanentes (achetées avec les éclats entre deux parties)
const META = [
  { id: 'vit', n: 'Vitality', d: '+12 max HP', max: 5, cost: r => 15 + r * 15 },
  { id: 'edge', n: 'Keen Edge', d: '+6% damage', max: 5, cost: r => 20 + r * 15 },
  { id: 'swift', n: 'Swiftness', d: '+4% move speed', max: 4, cost: r => 15 + r * 15 },
  { id: 'luck', n: 'Predator Luck', d: '+3% critical chance', max: 4, cost: r => 20 + r * 20 },
  { id: 'magnet', n: 'Lodestone', d: '+20% pickup radius', max: 3, cost: r => 10 + r * 10 },
  { id: 'revive', n: 'Second Wind', d: 'Revive once per run at 50% HP', max: 1, cost: () => 120 },
];

// Biomes (l'arène change après chaque boss)
const BIOMES = [
  { n: 'Violet Ruins', hue: 248, sat: [10, 19], lit: [7.5, 13.5], base: '#0c0b14', moss: [[18, 40, 28], [25, 55, 30]], crystal: [150, 70, 255], cc: ['#7d3cff', '#d9b8ff'], rune: '160,100,255', haz: 'lava', amb: [130, 70, 255], mote: [190, 150, 255], vd: '#06070b', pools: 4 },
  { n: 'Ember Wastes', hue: 10, sat: [16, 28], lit: [7, 12], base: '#130907', moss: [[70, 22, 8], [90, 35, 12]], crystal: [255, 120, 40], cc: ['#ff5a14', '#ffe0b0'], rune: '255,120,60', haz: 'lava', amb: [255, 90, 40], mote: [255, 170, 90], vd: '#0b0403', pools: 6 },
  { n: 'Frozen Lab', hue: 205, sat: [16, 28], lit: [9, 15], base: '#09111a', moss: [[30, 70, 95], [50, 95, 120]], crystal: [90, 200, 255], cc: ['#2f8fff', '#e0f6ff'], rune: '110,210,255', haz: 'ice', amb: [90, 190, 255], mote: [210, 240, 255], vd: '#03070c', pools: 5 },
];
