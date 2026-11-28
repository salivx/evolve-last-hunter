// =====================================================================
// Spitter.js — tireur à distance. Comportement composé "kite" :
// FLEE si le joueur est trop près, SEEK s'il est trop loin, sinon il
// tourne autour (vitesse souhaitée perpendiculaire). Tire des EnemyBolt.
// =====================================================================
BehaviorManager.register('kite', (v, p) => v.kite(p.dist));

class Spitter extends Enemy {
  static template = [['kite', 1.1], ['separation', 1], ['avoidObstacles', 2.2], ['boundaries', 1.5], ['avoidHazards', 1], ['reactToPlayer', 1]];

  constructor(x, y, g, type = 'spitter') { super(type, x, y, g); }

  // garder une distance préférée par rapport au joueur
  kite(dist) {
    const P = game.player, pref = (dist || this.T.pref || 300) * this.g.pref, { d, ux, uy } = this.toPlayer();
    if (d < pref - 50) return this.flee(P.pos);
    if (d > pref + 60) return this.seek(P.pos);
    return this.steerDesired(createVector(-uy * this.side, ux * this.side).mult(this.maxSpeed * 0.7));
  }

  think() {
    const { d } = this.toPlayer();
    if (d < 560 && this.atkCd <= 0) this.windup(0.62 * this.g.react);
  }

  onWindup() { this.lockA = Math.atan2(game.player.pos.y - this.pos.y, game.player.pos.x - this.pos.x); }

  strike() {
    const n = game.waves.n >= 5 ? 3 : 1;
    for (let i = 0; i < n; i++) {
      const a = this.lockA + (i - (n - 1) / 2) * 0.22;
      game.foes.push(new EnemyBolt(this.pos.x + Math.cos(a) * this.r, this.pos.y + Math.sin(a) * this.r, Math.cos(a) * 4.8, Math.sin(a) * 4.8, this));
    }
    AudioEngine.sfx('shoot');
    this.state = 'recover'; this.st = 0.4; this.atkCd = rand(2, 2.8);
  }

  eyeColor() { return [255, 200, 80]; }

  showExtraBelow(ctx, s, fa) { // poche de venin lumineuse
    const bx = Math.cos(fa), by = Math.sin(fa);
    ctx.fillStyle = '#2a1406'; ctx.beginPath(); ctx.arc(-bx * s * 0.7, -by * s * 0.7, s * 0.85, 0, TAU); ctx.fill();
    ctx.globalCompositeOperation = 'lighter'; Glow.draw(ctx, -bx * s * 0.7, -by * s * 0.7, s * 1.4, this.col, 0.45);
    ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
  }

  showTelegraph(ctx) {
    if (this.state !== 'windup') return;
    const p = 1 - this.st / this.stMax, a = this.lockA, { x, y } = this.pos;
    ctx.globalCompositeOperation = 'lighter'; Glow.draw(ctx, x + Math.cos(a) * this.r, y + Math.sin(a) * this.r, 10 + p * 22, [255, 140, 30], 0.9);
    ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
    ctx.strokeStyle = `rgba(255,120,40,${0.25 * p})`; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a) * 280, y + Math.sin(a) * 280); ctx.stroke();
  }
}
