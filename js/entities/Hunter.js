// =====================================================================
// Hunter.js — chasseur agressif : PURSUE (il vise là où le joueur VA),
// puis coup de griffe en cône, annoncé par une zone rouge qui se remplit.
// Après son coup il reste vulnérable un court instant (fenêtre de riposte).
// =====================================================================
class Hunter extends Enemy {
  static template = [
    ['pursuePlayer', 1, { frames: 24 }], ['separation', 1], ['avoidObstacles', 2.2], ['boundaries', 1.5], ['avoidHazards', 1], ['reactToPlayer', 1],
  ];

  constructor(x, y, g, type = 'hunter') { super(type, x, y, g); }

  reach() { return this.r + game.player.r + 50; }

  think() {
    const { d } = this.toPlayer();
    if (d < this.r + game.player.r + 46 && this.atkCd <= 0) this.windup(0.52 * this.g.react);
  }

  strike() {
    const P = game.player, reach = this.reach(), pa = Math.atan2(P.pos.y - this.pos.y, P.pos.x - this.pos.x);
    game.fx.add(new Effect('slash', this.pos.x, this.pos.y, { ang: this.lockA, arc: 1.7, range: reach, max: 0.16, col: '255,60,80', dir: 1, w: 1.1 }));
    if (this.pos.dist(P.pos) < reach && Math.abs(angDiff(pa, this.lockA)) < 0.95) Combat.hurtPlayer(this.T.dmg, this, this.pos.x, this.pos.y);
    this.state = 'recover'; this.st = 0.55; this.atkCd = rand(1.1, 1.6);
    this.vel.add(p5.Vector.fromAngle(this.lockA).mult(2.7));
  }

  eyeColor() { return [255, 40, 70]; }

  showExtraBody(ctx, s) { // épines dorsales
    ctx.fillStyle = '#1d1020';
    for (let k = -1; k <= 1; k++) { ctx.beginPath(); ctx.moveTo(-s * 0.3 + k * s * 0.35, -s * 0.15); ctx.lineTo(-s * 0.8 + k * s * 0.35, 0); ctx.lineTo(-s * 0.3 + k * s * 0.35, s * 0.15); ctx.fill(); }
  }

  showTelegraph(ctx) {
    if (this.state !== 'windup') return;
    const p = 1 - this.st / this.stMax, R = this.reach(), { x, y } = this.pos;
    ctx.fillStyle = `rgba(255,30,60,${0.1 + 0.15 * p})`; ctx.beginPath(); ctx.moveTo(x, y); ctx.arc(x, y, R, this.lockA - 0.85, this.lockA + 0.85); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,40,70,.35)'; ctx.beginPath(); ctx.moveTo(x, y); ctx.arc(x, y, R * p, this.lockA - 0.85, this.lockA + 0.85); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(255,80,100,.8)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x, y, R, this.lockA - 0.85, this.lockA + 0.85); ctx.stroke();
  }
}
