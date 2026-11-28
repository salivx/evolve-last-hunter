// =====================================================================
// Evolution.js — ALGORITHME GÉNÉTIQUE sur les paramètres de pilotage.
//  1. population initiale de génomes
//  2. chaque ennemi reçoit un génome (avec une petite mutation)
//  3. on mesure sa performance pendant le combat
//  4. fitness = attaques réussies, esquives, survie, contournement, coordination
//     (on ne récompense PAS seulement l'agressivité)
//  5. sélection par tournoi, 6. croisement, 7. mutation, 8. nouvelle génération
// =====================================================================
class Evolution {
  constructor(size = 24) {
    this.size = size;
    this.population = Array.from({ length: size }, Genome.random);
    this.records = [];
    this.generation = 1;
  }

  // Génome pour un nouvel ennemi : un individu de la population, légèrement muté
  pick() { return Genome.mutate({ ...this.population[(Math.random() * this.population.length) | 0] }, 0.1, 0.16); }

  static fitness(e) {
    const f = e.fit;
    return f.dmg * 5 + Math.min(e.life, 40) * 0.45 + f.dodge * 3 + f.flank * 6 + f.coord * 0.25 + f.hits * 1.2;
  }

  record(e) { this.records.push({ g: e.g, fit: Evolution.fitness(e) }); }

  static mean(pop) {
    const m = {};
    for (const k in GENES) m[k] = pop.reduce((s, g) => s + g[k], 0) / pop.length;
    return m;
  }

  // Nouvelle génération. Renvoie le trait qui a le plus changé (pour l'afficher au joueur)
  evolve() {
    if (this.records.length < 4) return null;
    const before = Evolution.mean(this.population);
    const tourn = () => { let b = null; for (let i = 0; i < 3; i++) { const r = this.records[(Math.random() * this.records.length) | 0]; if (!b || r.fit > b.fit) b = r; } return b.g; };
    const next = [...this.records].sort((a, b) => b.fit - a.fit).slice(0, 3).map(r => ({ ...r.g })); // élitisme
    while (next.length < this.size) next.push(Genome.mutate(Genome.crossover(tourn(), tourn())));
    this.population = next;
    this.records = [];
    this.generation++;
    const after = Evolution.mean(this.population);
    let best = null, bd = 0;
    for (const k in GENES) { const [lo, hi] = GENES[k], dd = (after[k] - before[k]) / (hi - lo); if (Math.abs(dd) > Math.abs(bd)) { bd = dd; best = k; } }
    if (!best || Math.abs(bd) < 0.035) return { trait: null };
    let [n, d] = TRAITS[best];
    if (best === 'react') { n = bd < 0 ? 'Quickened Nerves' : 'Hesitation'; d = bd < 0 ? 'Wind-ups get shorter (capped)' : 'Wind-ups get longer'; }
    else if (bd < 0) { n = 'Lost: ' + n; d = 'The swarm abandoned this trait'; }
    return { trait: n, desc: d };
  }
}
