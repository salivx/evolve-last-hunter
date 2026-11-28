// =====================================================================
// NeuroEvolution.js — population de cerveaux (NeuroBrain) pour les Mimics.
// - chaque Mimic qui apparaît reçoit un individu de la population
// - fitness accumulée pendant la vague (dégâts infligés, esquives, survie)
// - fin de vague : on garde les 2 meilleurs (élitisme), les autres sont
//   remplacés par des copies mutées de bons parents.
// Le meilleur cerveau peut être sauvegardé / rechargé (localStorage).
// =====================================================================
class NeuroEvolution {
  constructor(size = 8) {
    this.size = size;
    this.generation = 1;
    this.enabled = NeuroBrain.available();
    this.agents = [];
    if (!this.enabled) return;
    try {
      const saved = NeuroEvolution.loadBest();
      for (let i = 0; i < size; i++) {
        let b;
        if (saved && i < size / 2) { b = NeuroBrain.deserialize(saved); if (i) b.mutate(0.1, 0.3); }
        else b = new NeuroBrain();
        this.agents.push({ brain: b, fit: 0, n: 0 });
      }
    } catch (e) { console.warn('TensorFlow.js indisponible, les Mimics utiliseront pursue.', e); this.enabled = false; this.agents = []; }
  }

  assign() {
    if (!this.enabled) return null;
    const a = this.agents[(Math.random() * this.agents.length) | 0];
    a.n++;
    return a;
  }

  record(agent, fit) { if (agent) agent.fit += fit; }

  evolve() {
    if (!this.enabled || this.agents.every(a => a.n === 0)) return;
    const ranked = [...this.agents].sort((a, b) => b.fit / Math.max(1, b.n) - a.fit / Math.max(1, a.n));
    const keep = ranked.slice(0, 2), parents = ranked.slice(0, 4);
    const next = keep.map(a => ({ brain: a.brain, fit: 0, n: 0 }));
    while (next.length < this.size) {
      const b = parents[(Math.random() * parents.length) | 0].brain.copy();
      b.mutate(0.12, 0.5);
      next.push({ brain: b, fit: 0, n: 0 });
    }
    for (const a of ranked.slice(2)) a.brain.dispose(); // libère la mémoire APRÈS avoir copié les parents
    this.best = keep[0].brain;
    this.agents = next;
    this.generation++;
  }

  saveBest() {
    if (!this.enabled) return false;
    try { localStorage.setItem('evolve_brain', JSON.stringify((this.best || this.agents[0].brain).serialize())); return true; } catch (e) { return false; }
  }

  static loadBest() {
    try { return JSON.parse(localStorage.getItem('evolve_brain') || 'null'); } catch (e) { return null; }
  }

  dispose() { for (const a of this.agents) a.brain.dispose(); this.agents = []; }
}
