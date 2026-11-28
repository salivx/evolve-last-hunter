// =====================================================================
// PlayerBolt.js — projectile tiré par le joueur : flèche de l'arc, tir
// renvoyé (parade) ou vague de faux "Reaper's Echo" (kind = 'wave').
// =====================================================================
class PlayerBolt extends Projectile {
  constructor(x, y, vx, vy, o = {}) {
    super(x, y, vx, vy, o);
    this.kind = o.kind || 'bolt';
    this.big = o.big || false;
    if (this.kind === 'wave') this.solid = false;
  }

  update() { this.pos.add(this.vel); }

  step() {
    this.move();
    const near = game.hash.query(this.pos.x, this.pos.y, this.r + 40);
    for (const e of near) {
      if (this.hitIds.has(e.id) || e.spawnT > 0) continue;
      if (this.pos.dist(e.pos) < e.r + this.r) {
        this.hitIds.add(e.id);
        Combat.hitEnemy(e, this.dmg, this.vel.heading(), this.kind === 'wave' ? 260 : 120, { noStop: true });
        if (--this.pierce <= 0) { this.dead = true; break; }
      }
    }
  }

  show(ctx) {
    if (this.kind !== 'wave') return super.show(ctx);
    const a = this.vel.heading();
    ctx.globalAlpha = Math.min(1, this.life * 2);
    ctx.strokeStyle = 'rgba(255,90,200,.8)'; ctx.lineWidth = 7;
    ctx.beginPath(); ctx.arc(this.pos.x - Math.cos(a) * 20, this.pos.y - Math.sin(a) * 20, 34, a - 1, a + 1); ctx.stroke();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke();
    ctx.globalAlpha = 1;
  }
}
