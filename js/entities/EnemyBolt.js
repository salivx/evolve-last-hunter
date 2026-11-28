// =====================================================================
// EnemyBolt.js — projectile ennemi. Il a un très léger SEEK vers le joueur
// (maxForce minuscule) : il est lisible et on peut l'esquiver ou le renvoyer
// d'un coup d'arme (parade).
// =====================================================================
class EnemyBolt extends Projectile {
  constructor(x, y, vx, vy, src, homing = 0.012) {
    super(x, y, vx, vy, { r: 7, life: 3.2, dmg: 10, col: '255,150,40', gc: [255, 130, 30], maxForce: homing });
    this.src = src;
  }

  step() {
    if (this.maxForce > 0) this.applyForce(this.seek(game.player.pos));
    this.move();
    if (Math.random() < 0.5) game.fx.particle(this.pos.x, this.pos.y, rand(-0.3, 0.3), rand(-0.3, 0.3), 0.3, 3, '255,150,40', 1);
    const P = game.player;
    if (this.pos.dist(P.pos) < this.r + P.r) {
      if (P.dashT > 0) { if (!P.perfect && P.dashAge < 0.14) Combat.perfectDodge(); }
      else { Combat.hurtPlayer(this.dmg, this.src, this.pos.x, this.pos.y); this.dead = true; }
    }
  }

  show(ctx) {
    Glow.draw(ctx, this.pos.x, this.pos.y, 22, this.gc, 1);
    ctx.globalAlpha = 1; ctx.fillStyle = '#ffe0a0';
    ctx.beginPath(); ctx.arc(this.pos.x, this.pos.y, 4, 0, TAU); ctx.fill();
  }
}
