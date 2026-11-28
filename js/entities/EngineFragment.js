// =====================================================================
// EngineFragment.js — l'un des 3 fragments autonomes du boss (phase 4).
// Plus petit et plus rapide : coup circulaire de près, charge de loin.
// =====================================================================
class EngineFragment extends EvolutionEngine {
  constructor(x, y) {
    super(x, y, 'frag');
    this.isFragment = true;
  }

  pick(d) {
    this.wind(d < 150 ? 'sweep' : 'charge', d < 150 ? 0.6 : 0.75);
    this.atkT = rand(1.7, 2.5);
  }
}
