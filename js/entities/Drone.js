// =====================================================================
// Drone.js — drone compagnon (amélioration). Les drones volent en FORMATION
// en V derrière le joueur : chacun fait un ARRIVE sur sa place dans la
// formation (exercice "formation" du cours), et tire des Missiles guidés.
// =====================================================================
BehaviorManager.register('formationSlot', v => v.arrive(v.slotPosition()));

class Drone extends Vehicle {
  constructor(index) {
    const P = game.player;
    super(P.pos.x, P.pos.y, { maxSpeed: 7, maxForce: 0.6, r: 7 });
    this.index = index;
    this.cd = rand(0.2, 0.8);
    this.behaviors.add('formationSlot', 1);
    this.behaviors.add('separation', 0.6);
  }

  // Place n°i dans un V orienté à l'opposé de la visée du joueur
  slotPosition() {
    const P = game.player, i = this.index, row = Math.floor(i / 2) + 1, side = i % 2 ? -1 : 1;
    const back = P.aim + Math.PI, lx = -row * 26, ly = side * row * 30; // coordonnées locales (derrière, à gauche/droite)
    const c = Math.cos(P.aim), s = Math.sin(P.aim);
    return createVector(P.pos.x + lx * c - ly * s, P.pos.y - 14 + lx * s + ly * c);
  }

  update() {
    this.applyForce(this.behaviors.getSteeringForce());
    super.update();
    this.cd -= DT;
    if (this.cd <= 0) {
      const target = game.nearestEnemy(this.pos, 380);
      if (target) { game.friendly.push(new Missile(this.pos.x, this.pos.y, target)); this.cd = 0.75; }
    }
  }

  show(ctx) {
    const { x, y } = this.pos;
    ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.beginPath(); ctx.ellipse(x, y + 26, 7, 3, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#e6ecff'; ctx.beginPath(); ctx.arc(x, y, 7, 0, TAU); ctx.fill();
    ctx.fillStyle = '#1a1a40'; ctx.beginPath(); ctx.arc(x, y, 4, 0, TAU); ctx.fill();
    ctx.globalCompositeOperation = 'lighter'; Glow.draw(ctx, x, y, 16, [95, 225, 255], 0.8);
    ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
  }
}
