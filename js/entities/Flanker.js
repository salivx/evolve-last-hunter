// =====================================================================
// Flanker.js — contourne le joueur : ARRIVE sur un point situé DERRIÈRE
// lui (à l'opposé de sa visée), puis fonce en ligne droite.
// =====================================================================
BehaviorManager.register('flank', v => v.flank());

class Flanker extends Enemy {
  static template = [['flank', 1.2], ['separation', 1], ['avoidObstacles', 2.2], ['boundaries', 1.5], ['avoidHazards', 1], ['reactToPlayer', 1]];

  constructor(x, y, g) { super('flanker', x, y, g); }

  flankPoint() {
    const P = game.player, fa = P.aim + Math.PI + this.side * (1 - this.g.flank) * 1.3;
    return createVector(P.pos.x + Math.cos(fa) * 135, P.pos.y + Math.sin(fa) * 135);
  }

  flank() {
    const { d } = this.toPlayer();
    if (d > 380) return this.pursue(game.player, 30);
    return this.arrive(this.flankPoint());
  }

  think() {
    const { d } = this.toPlayer();
    const inPos = d <= 380 && this.pos.dist(this.flankPoint()) < 75;
    if ((inPos || d < 110) && this.atkCd <= 0) this.windup(0.3 * this.g.react);
  }

  onWindup() { this.lock.set(game.player.pos); this.lockA = Math.atan2(this.lock.y - this.pos.y, this.lock.x - this.pos.x); }

  strike() {
    this.state = 'lunge'; this.st = 0.26;
    this.vel = p5.Vector.sub(this.lock, this.pos).setMag(10.7);
    this.atkCd = rand(1.6, 2.4);
  }

  bodyShape() { return { el: 1.45, ew: 0.7 }; }
  eyeColor() { return [120, 230, 255]; }

  showTelegraph(ctx) {
    if (this.state !== 'windup') return;
    const p = 1 - this.st / this.stMax;
    ctx.strokeStyle = `rgba(255,60,90,${0.3 + 0.5 * p})`; ctx.setLineDash([8, 6]); ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(this.pos.x, this.pos.y); ctx.lineTo(this.lock.x, this.lock.y); ctx.stroke(); ctx.setLineDash([]);
  }
}
