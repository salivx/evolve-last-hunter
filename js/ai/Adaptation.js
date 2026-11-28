// =====================================================================
// Adaptation.js — l'IA "apprend" les habitudes du joueur, progressivement
// et de façon lisible (pas de triche : elle ne lit pas les touches à l'avance).
// Chaque utilisation d'une technique augmente un niveau 0..1 qui redescend
// lentement. Les ennemis s'en servent dans reactToPlayer().
// =====================================================================
class Adaptation {
  constructor() {
    this.level = { dash: 0, spin: 0, nova: 0 };
    this.told = {};
  }

  use(k) { this.level[k] = Math.min(1, this.level[k] + (k === 'dash' ? 0.035 : k === 'spin' ? 0.05 : 0.06)); }

  update() {
    for (const k in this.level) this.level[k] = Math.max(0, this.level[k] - DT * 0.004);
    const labels = { dash: 'DASH STRIKES', spin: 'CHARGED SPINS', nova: 'SHOCKWAVE' };
    for (const k in labels) for (const th of [0.35, 0.7]) {
      if (this.level[k] >= th && !this.told[k + th]) { this.told[k + th] = 1; Hud.evoNote('Adaptation', `The swarm is reading your ${labels[k]}`); }
    }
  }
}
