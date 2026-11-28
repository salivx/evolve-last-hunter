// =====================================================================
// Sentinel.js — sentinelle qui patrouille en SUIVANT UN CHEMIN (path
// following, exemples 5-*) avec séparation entre sentinelles. Quand le
// joueur est à portée, elle s'arrête et tire. En fin de vague elle bascule
// (BehaviorManager) de followPath vers arrive sur le joueur.
// =====================================================================
class Sentinel extends Enemy {
  static template = [['followPath', 1], ['arrivePlayer', 1, { d: 220 }], ['separation', 1.2], ['avoidObstacles', 1.8]];

  constructor(x, y, g) {
    super('sentinel', x, y, g);
    this.behaviors.deactivate('arrivePlayer');
  }

  think() {
    const { d } = this.toPlayer();
    // fin de vague : la sentinelle quitte sa patrouille et vient chercher le joueur
    if (this.behaviors.isActive('followPath') && game.countedEnemies() <= 4) {
      this.behaviors.deactivate('followPath');
      this.behaviors.activate('arrivePlayer');
    }
    if (d < 430 && this.atkCd <= 0) this.windup(0.7 * this.g.react);
  }

  onWindup() { this.lockA = Math.atan2(game.player.pos.y - this.pos.y, game.player.pos.x - this.pos.x); }

  strike() {
    const a = this.lockA;
    game.foes.push(new EnemyBolt(this.pos.x + Math.cos(a) * this.r, this.pos.y + Math.sin(a) * this.r, Math.cos(a) * 5.4, Math.sin(a) * 5.4, this, 0));
    AudioEngine.sfx('shoot');
    this.state = 'recover'; this.st = 0.35; this.atkCd = rand(2.2, 3);
  }

  bodyShape() { return { el: 1, ew: 1 }; }
  eyeColor() { return [140, 220, 255]; }

  showExtraBody(ctx, s) { // anneau de drone
    ctx.strokeStyle = 'rgba(140,220,255,.7)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, 0, s * 1.3, 0, TAU); ctx.stroke();
  }

  showTelegraph(ctx) {
    if (this.state !== 'windup') return;
    const p = 1 - this.st / this.stMax, a = this.lockA;
    ctx.strokeStyle = `rgba(255,70,90,${0.15 + 0.5 * p})`; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(this.pos.x, this.pos.y); ctx.lineTo(this.pos.x + Math.cos(a) * 430, this.pos.y + Math.sin(a) * 430); ctx.stroke();
  }
}
