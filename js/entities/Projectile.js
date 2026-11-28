// =====================================================================
// Projectile.js — classe de base des projectiles (Vehicle qui avance tout
// droit). Les sous-classes ajoutent le guidage (Missile) ou la cible (EnemyBolt).
// =====================================================================
class Projectile extends Vehicle {
  constructor(x, y, vx, vy, o = {}) {
    super(x, y, { vx, vy, r: o.r || 6, maxSpeed: Math.hypot(vx, vy) || 1, maxForce: o.maxForce || 0 });
    this.life = o.life || 1;
    this.dmg = o.dmg || 10;
    this.col = o.col || '95,225,255';
    this.gc = o.gc || [95, 225, 255];
    this.pierce = o.pierce || 1;
    this.hitIds = new Set();
    this.solid = o.solid !== false; // détruit par les obstacles ?
  }

  // Déplacement + durée de vie + collision avec les obstacles
  move() {
    this.update();
    this.life -= DT;
    if (this.life <= 0) this.dead = true;
    if (this.solid) for (const o of game.arena.solids()) if (this.pos.dist(o.pos) < o.r + this.r) { this.dead = true; break; }
  }

  show(ctx) {
    Glow.draw(ctx, this.pos.x, this.pos.y, this.big ? 34 : 18, this.gc, 1);
    ctx.globalAlpha = 1;
    ctx.strokeStyle = '#e6fbff'; ctx.lineWidth = this.big ? 6 : 3;
    ctx.beginPath(); ctx.moveTo(this.pos.x, this.pos.y); ctx.lineTo(this.pos.x - this.vel.x * 1.5, this.pos.y - this.vel.y * 1.5); ctx.stroke();
  }
}
