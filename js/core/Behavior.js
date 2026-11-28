// =====================================================================
// Behavior.js — un comportement de base nommé (seek, wander, separation...)
// avec un poids (son importance) et un état actif / inactif.
// La fonction de calcul est cherchée dans BehaviorManager.registry.
// =====================================================================
class Behavior {
  constructor(name, weight = 1, params = {}) {
    this.name = name;
    this.weight = weight;
    this.params = params;
    this.active = true;
    this.lastForce = null; // dernière force calculée (affichée en mode debug)
  }

  // Calcule la force de pilotage (p5.Vector) de ce comportement pour un véhicule
  compute(vehicle) {
    const fn = BehaviorManager.registry[this.name];
    if (!fn) return createVector(0, 0);
    return fn(vehicle, this.params) || createVector(0, 0);
  }

  toJSON() {
    return { name: this.name, weight: this.weight, params: this.params, active: this.active };
  }
}
