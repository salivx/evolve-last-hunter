// =====================================================================
// Swarmling.js — petit ennemi de nuée (BOIDS : séparation, alignement,
// cohésion) qui POURSUIT le joueur. Si son gène "coord" est élevé (ou s'il
// est rallié par un Commandant), il passe en mode ENCERCLEMENT : chaque
// swarmling fait un ARRIVE sur sa propre place autour du joueur.
// Le BehaviorManager bascule entre 'pursuePlayer' et 'surround'.
// =====================================================================
BehaviorManager.register('surround', v => v.surround());

class Swarmling extends Enemy {
  static template = [
    ['pursuePlayer', 1], ['surround', 1.1], ['separation', 1], ['alignment', 1], ['cohesion', 1],
    ['avoidObstacles', 2.2], ['boundaries', 1.5], ['avoidHazards', 1], ['reactToPlayer', 1],
  ];

  constructor(x, y, g) {
    super('swarm', x, y, g);
    this.slotA = rand(0, TAU);
    this.slotDir = Math.random() < 0.5 ? -1 : 1;
    this.behaviors.deactivate('surround');
  }

  // Place autour du joueur qui tourne lentement ; rayon selon l'agressivité
  surround() {
    const P = game.player, ring = 58 + (1.6 - this.g.aggr) * 45;
    this.slotA += DT * 0.35 * this.slotDir;
    this.fit.coord += DT;
    return this.arrive(createVector(P.pos.x + Math.cos(this.slotA) * ring, P.pos.y + Math.sin(this.slotA) * ring));
  }

  think() {
    const { d } = this.toPlayer();
    const encircle = (this.g.coord > 0.35 || this.buffT > 0) && d < 300;
    if (encircle) { this.behaviors.activate('surround'); this.behaviors.deactivate('pursuePlayer'); }
    else { this.behaviors.deactivate('surround'); this.behaviors.activate('pursuePlayer'); }
    if (d < 92 && this.atkCd <= 0) this.windup(0.34 * this.g.react);
  }

  onWindup() { this.lockA = Math.atan2(game.player.pos.y - this.pos.y, game.player.pos.x - this.pos.x); }

  strike() { // morsure en bond
    this.state = 'lunge'; this.st = 0.17;
    this.vel = p5.Vector.fromAngle(this.lockA).mult(8.7);
    this.atkCd = rand(1.1, 1.8) / Math.max(0.8, this.g.aggr);
  }

  showTelegraph(ctx) {
    if (this.state !== 'windup') return;
    const p = 1 - this.st / this.stMax;
    ctx.strokeStyle = `rgba(255,50,80,${0.4 + 0.5 * p})`; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(this.pos.x, this.pos.y, this.r + 4 + p * 4, 0, TAU); ctx.stroke();
  }
}
