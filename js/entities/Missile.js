// =====================================================================
// Missile.js — missile à tête chercheuse tiré par les drones.
// Comportements : PURSUE sur l'ennemi visé + AVOID des obstacles.
// (exercice du cours : "les missiles sont des véhicules avec seek / pursue")
// =====================================================================
BehaviorManager.register('pursueTarget', v => (v.target && !v.target.dead ? v.pursue(v.target, 6) : createVector(0, 0)));

class Missile extends PlayerBolt {
  constructor(x, y, target) {
    const a = target ? Math.atan2(target.pos.y - y, target.pos.x - x) : 0;
    super(x, y, Math.cos(a) * 5, Math.sin(a) * 5, { r: 5, life: 1.6, dmg: 9, pierce: 1, col: '95,225,255', gc: [95, 225, 255] });
    this.maxSpeed = 9;
    this.maxForce = 0.6;
    this.target = target;
    this.behaviors.add('pursueTarget', 1);
    this.behaviors.add('avoidObstacles', 1.5);
  }

  update() {
    if (!this.target || this.target.dead) this.target = game.nearestEnemy(this.pos, 380);
    this.applyForce(this.behaviors.getSteeringForce());
    Vehicle.prototype.update.call(this); // intégration classique avec limite de vitesse
    if (Math.random() < 0.5) game.fx.particle(this.pos.x, this.pos.y, rand(-0.3, 0.3), rand(-0.3, 0.3), 0.2, 2, '150,230,255', 1);
  }
}
