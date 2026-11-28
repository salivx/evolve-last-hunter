// =====================================================================
// Genome.js — l'ADN d'un ennemi : un nombre par gène, borné par GENES.
// Croisement (crossover) uniforme + mélange, et mutation gaussienne.
// =====================================================================
class Genome {
  static random() {
    const g = {};
    for (const k in GENES) { const [a, b] = GENES[k]; g[k] = lerpv(a, b, rand(0.3, 0.6)); }
    g.react = lerpv(GENES.react[0], GENES.react[1], rand(0.6, 0.95)); // au début : réactions lentes (fair)
    return g;
  }

  static clamp(g) {
    for (const k in GENES) g[k] = clampv(g[k], GENES[k][0], GENES[k][1]);
    return g;
  }

  // Croisement : chaque gène vient d'un parent, ou d'un mélange des deux
  static crossover(a, b) {
    const c = {};
    for (const k in GENES) {
      c[k] = Math.random() < 0.5 ? a[k] : b[k];
      if (Math.random() < 0.3) c[k] = lerpv(a[k], b[k], Math.random());
    }
    return c;
  }

  // Mutation : petit bruit (≈ gaussien) sur certains gènes
  static mutate(g, rate = 0.18, amount = 0.22) {
    for (const k in GENES) {
      if (Math.random() < rate) { const [lo, hi] = GENES[k]; g[k] += (Math.random() + Math.random() - 1) * amount * (hi - lo); }
    }
    return Genome.clamp(g);
  }
}
