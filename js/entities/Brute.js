// =====================================================================
// Brute.js — colosse lent : SEEK puis charge en ligne droite (zone rouge).
// S'il percute un pilier il est ÉTOURDI et prend +50 % de dégâts :
// c'est la contre-attaque prévue (attirer la Brute contre un obstacle).
// =====================================================================
class Brute extends Enemy {
  static template = [['seekPlayer', 1], ['separation', 0.6], ['avoidObstacles', 2], ['boundaries', 1.5], ['avoidHazards', 1]];

  constructor(x, y, g) { super('brute', x, y, g); }

  think() {
    const { d } = this.toPlayer();
    if (d < 360 && this.atkCd <= 0) this.windup(0.9 * Math.max(0.9, this.g.react));
  }

  strike() {
    this.state = 'charge'; this.st = 0.6;
    this.vel = p5.Vector.fromAngle(this.lockA).mult(12);
    this.atkCd = rand(3, 4); game.shake(3);
  }

  onLunge() {
    super.onLunge();
    if (Math.random() < 0.6) game.fx.particle(this.pos.x, this.pos.y, rand(-0.7, 0.7), rand(-0.7, 0.7), 0.35, 4, '255,60,140', 1);
    for (const o of game.hash.query(this.pos.x, this.pos.y, this.r + 20)) if (o.type === 'swarm') { o.vel.add(p5.Vector.sub(o.pos, this.pos).setMag(5)); o.kbT = 0.2; }
    for (const p of game.arena.pods) if (!p.dead && p.pos.dist(this.pos) < p.r + this.r) p.hit(99);
    for (const o of game.arena.obstacles) if (o.pos.dist(this.pos) < o.r + this.r + 4) {
      this.stun = 1.7; this.state = 'move'; this.vel.mult(-0.3); this.atkCd = 2.5;
      game.shake(8); game.fx.text(this.pos.x, this.pos.y - 40, 'STUNNED', '#ffd34d', 24);
      game.fx.burst(this.pos.x, this.pos.y, 20, '255,220,150', 300, 3, 0); game.fx.ring(this.pos.x, this.pos.y, 10, 80, 0.3, '255,220,150', 4);
      break;
    }
  }

  recoverTime() { return 0.9; }
  bodyShape() { return { el: 1.15, ew: 0.85 }; }

  showExtraBody(ctx, s) { // cornes
    ctx.strokeStyle = `rgb(${this.col})`; ctx.lineWidth = 3; ctx.beginPath();
    ctx.moveTo(s * 0.6, -s * 0.5); ctx.quadraticCurveTo(s * 1.4, -s * 0.7, s * 1.5, -s * 0.1);
    ctx.moveTo(s * 0.6, s * 0.5); ctx.quadraticCurveTo(s * 1.4, s * 0.7, s * 1.5, s * 0.1); ctx.stroke();
  }

  showOverlay(ctx, t) {
    super.showOverlay(ctx, t);
    if (this.stun > 0) { ctx.fillStyle = '#ffd34d'; for (let k = 0; k < 3; k++) { const a = t * 5 + (k * TAU) / 3; ctx.beginPath(); ctx.arc(this.pos.x + Math.cos(a) * 20, this.pos.y - this.r - 12 + Math.sin(a) * 6, 3, 0, TAU); ctx.fill(); } }
  }

  showTelegraph(ctx) {
    if (this.state !== 'windup') return;
    const p = 1 - this.st / this.stMax, L = 430, w = this.r * 1.6;
    ctx.save(); ctx.translate(this.pos.x, this.pos.y); ctx.rotate(this.lockA);
    ctx.fillStyle = 'rgba(255,30,90,.12)'; ctx.fillRect(0, -w / 2, L, w);
    ctx.fillStyle = 'rgba(255,40,110,.35)'; ctx.fillRect(0, -w / 2, L * p, w);
    ctx.strokeStyle = 'rgba(255,90,150,.8)'; ctx.lineWidth = 2; ctx.strokeRect(0, -w / 2, L, w);
    ctx.restore();
  }
}
