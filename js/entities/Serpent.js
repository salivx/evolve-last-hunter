// =====================================================================
// Serpent.js — tête d'un serpent de cristal. La tête POURSUIT le joueur
// avec un peu de WANDER (trajectoire ondulante) ; le corps est une chaîne
// de SerpentSegment qui font chacun un ARRIVE sur le segment précédent
// (le "snake" de l'exemple Arrival du cours). Frapper le corps blesse la tête.
// =====================================================================
class Serpent extends Enemy {
  static template = [['pursuePlayer', 0.9, { frames: 20 }], ['wander', 0.5], ['separation', 0.4], ['avoidObstacles', 2], ['boundaries', 1.5], ['avoidHazards', 1]];

  constructor(x, y, g) {
    super('serpent', x, y, g);
    this.segments = [];
    this.biteCd = 0;
  }

  spawnBody(n = 10) {
    let prev = this;
    for (let i = 0; i < n; i++) {
      const s = new SerpentSegment(this.pos.x, this.pos.y, this, prev, i);
      this.segments.push(s);
      game.enemies.push(s);
      prev = s;
    }
  }

  think() {
    this.biteCd -= DT;
    const { d } = this.toPlayer();
    if (d < 130 && this.atkCd <= 0) this.windup(0.45 * this.g.react);
  }

  strike() { // bond de morsure
    this.state = 'lunge'; this.st = 0.22;
    this.vel = p5.Vector.fromAngle(this.lockA).mult(9.5);
    this.atkCd = rand(1.4, 2.2);
  }

  onLunge() { super.onLunge(); }

  // Dessin : une tête de dragon cristallin (le corps est dessiné par les segments)
  show(ctx, t) {
    const sp = this.spawnT > 0 ? 1 - this.spawnT / 0.55 : 1;
    if (sp <= 0) return;
    const s = this.r, { x, y } = this.pos;
    ctx.save(); ctx.translate(x, y); ctx.rotate(this.face); ctx.globalAlpha = sp;
    ctx.fillStyle = this.flash > 0 ? '#fff' : '#0c1a14';
    ctx.beginPath(); ctx.moveTo(s * 1.6, 0); ctx.lineTo(s * 0.4, -s * 0.9); ctx.lineTo(-s * 0.9, -s * 0.7); ctx.lineTo(-s * 0.9, s * 0.7); ctx.lineTo(s * 0.4, s * 0.9); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = `rgba(${this.col},.9)`; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = `rgba(${this.col},.35)`; ctx.beginPath(); ctx.moveTo(s * 0.9, 0); ctx.lineTo(-s * 0.2, -s * 0.45); ctx.lineTo(-s * 0.2, s * 0.45); ctx.fill();
    ctx.globalCompositeOperation = 'lighter';
    for (const yy of [-s * 0.4, s * 0.4]) Glow.draw(ctx, s * 0.55, yy, s * 0.55, [120, 255, 170], (this.state === 'windup' ? 1.2 : 0.8) * sp);
    ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1; ctx.restore();
    this.showOverlay(ctx, t);
  }

  showTelegraph(ctx) {
    if (this.state !== 'windup') return;
    const p = 1 - this.st / this.stMax;
    ctx.strokeStyle = `rgba(255,60,90,${0.3 + 0.5 * p})`; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(this.pos.x, this.pos.y); ctx.lineTo(this.pos.x + Math.cos(this.lockA) * 160, this.pos.y + Math.sin(this.lockA) * 160); ctx.stroke();
  }
}
