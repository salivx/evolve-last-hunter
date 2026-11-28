// =====================================================================
// Particle.js — étincelle (kind 0, dessinée comme un trait) ou goutte
// lumineuse (kind 1). C'est un Vehicle sans comportement : vitesse + friction.
// =====================================================================
class Particle extends Vehicle {
  constructor(x, y, vx, vy, life, size, col, kind = 0, drag = 4) {
    super(x, y, { vx, vy, maxSpeed: 1e9 });
    this.life = this.max = life;
    this.size = size;
    this.col = col;     // "r,g,b"
    this.kind = kind;
    this.drag = drag;   // friction (par seconde)
  }

  update() {
    this.life -= DT;
    this.vel.mult(Math.exp(-this.drag * DT));
    this.pos.add(this.vel);
    if (this.life <= 0) this.dead = true;
  }

  show(ctx) {
    const a = this.life / this.max, p = this.pos;
    if (this.kind === 0) {
      ctx.strokeStyle = `rgba(${this.col},${a})`; ctx.lineWidth = this.size;
      ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - this.vel.x * 2.4, p.y - this.vel.y * 2.4); ctx.stroke();
    } else {
      ctx.fillStyle = `rgba(${this.col},${a * 0.85})`;
      ctx.beginPath(); ctx.arc(p.x, p.y, this.size * (0.5 + a * 0.5), 0, TAU); ctx.fill();
    }
  }
}
