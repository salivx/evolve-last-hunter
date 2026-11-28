// =====================================================================
// BehaviorManager.js — "gestionnaire de comportements" de chaque Vehicle.
//
// - BehaviorManager.registry (statique) : la liste de TOUS les comportements
//   disponibles, nom -> fonction(vehicle, params) qui renvoie une force.
// - Chaque véhicule possède son propre manager avec la liste des comportements
//   qu'il utilise, leurs poids, et s'ils sont actifs.
// - getSteeringForce() fait la somme pondérée :
//     force = Σ poids_i × comportement_i(vehicle)
//
// On peut ajouter / retirer / activer / désactiver / changer le poids d'un
// comportement pendant le jeu (c'est ce que font l'IA adaptative, le génome
// et le panneau de réglages), et sauver / charger des configurations.
// =====================================================================
class BehaviorManager {
  static registry = {};

  // Enregistre un comportement disponible pour tous les véhicules
  static register(name, fn) {
    BehaviorManager.registry[name] = fn;
  }

  constructor(vehicle) {
    this.vehicle = vehicle;
    this.list = [];
  }

  add(name, weight = 1, params = {}) {
    let b = this.getBehavior(name);
    if (b) { b.weight = weight; b.params = params; b.active = true; return b; }
    b = new Behavior(name, weight, params);
    this.list.push(b);
    return b;
  }

  remove(name) { this.list = this.list.filter(b => b.name !== name); }
  activate(name) { const b = this.getBehavior(name); if (b) b.active = true; }
  deactivate(name) { const b = this.getBehavior(name); if (b) b.active = false; }
  changeWeight(name, weight) { const b = this.getBehavior(name); if (b) b.weight = weight; }
  getBehavior(name) { return this.list.find(b => b.name === name); }
  isActive(name) { const b = this.getBehavior(name); return !!(b && b.active); }

  // Somme pondérée des forces de tous les comportements actifs
  getSteeringForce() {
    const total = createVector(0, 0);
    for (const b of this.list) {
      if (!b.active || b.weight === 0) { b.lastForce = null; continue; }
      const f = b.compute(this.vehicle).mult(b.weight);
      b.lastForce = f;
      total.add(f);
    }
    return total;
  }

  // ---------- sauvegarde / chargement de comportements complexes ----------
  toJSON() { return this.list.map(b => b.toJSON()); }

  load(arr) {
    if (!Array.isArray(arr)) return;
    this.list = arr.map(o => {
      const b = new Behavior(o.name, o.weight, o.params || {});
      b.active = o.active !== false;
      return b;
    });
  }

  static savePreset(key, data) {
    try { localStorage.setItem('evolve_preset_' + key, JSON.stringify(data)); return true; } catch (e) { return false; }
  }

  static loadPreset(key) {
    try { return JSON.parse(localStorage.getItem('evolve_preset_' + key)); } catch (e) { return null; }
  }
}
