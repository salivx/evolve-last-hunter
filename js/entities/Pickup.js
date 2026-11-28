// =====================================================================
// Pickup.js — bonus au sol : XP (vert), éclat (or, monnaie) ou soin (rouge).
// Quand le joueur est assez proche (champ magnétique), le bonus active son
// comportement ARRIVE vers le joueur (activation dynamique du BehaviorManager).
// =====================================================================
class Pickup extends Vehicle {
  constructor(x, y, kind, value) {
    super(x, y, { vx: rand(-2.3, 2.3), vy: rand(-2.3, 2.3), maxSpeed: 14, maxForce: 0.9, r: 6 });
    this.kind = kind;   // 'xp' | 'shard' | 'hp'
    this.value = value;
    this.t = 0;
    this.behaviors.add('seekPlayer', 1);
    this.behaviors.deactivate('seekPlayer'); // activé seulement dans le champ magnétique
  }

  update() {
    this.t += DT;
    const P = game.player, d = this.pos.dist(P.pos);
    if (d < P.stats.magnet && this.t > 0.25) this.behaviors.activate('seekPlayer');
    if (this.behaviors.isActive('seekPlayer')) this.applyForce(this.behaviors.getSteeringForce());
    else this.vel.mult(Math.exp(-5 * DT));
    super.update();
    if (d < P.r + 10 && this.t > 0.2) { this.dead = true; game.collect(this); }
  }

  color() { return this.kind === 'xp' ? [90, 255, 190] : this.kind === 'shard' ? [255, 197, 71] : [255, 70, 100]; }

  showGlow(ctx) { Glow.draw(ctx, this.pos.x, this.pos.y, this.kind === 'hp' ? 20 : 13, this.color(), 0.9); }

  show(ctx) {
    const { x, y } = this.pos;
    ctx.fillStyle = this.kind === 'xp' ? '#c9ffe9' : this.kind === 'shard' ? '#fff0c0' : '#ffd0da';
    ctx.beginPath(); ctx.moveTo(x, y - 5); ctx.lineTo(x + 4, y); ctx.lineTo(x, y + 5); ctx.lineTo(x - 4, y); ctx.fill();
  }
}
