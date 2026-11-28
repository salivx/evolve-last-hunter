// =====================================================================
// Effect.js — effet visuel animé de courte durée :
//   'slash'  : croissant lumineux d'une attaque (peut suivre le joueur)
//   'ring'   : onde de choc circulaire
//   'bolt'   : éclair (ligne brisée)
//   'ghost'  : image rémanente du dash
//   'portal' : portail d'apparition des ennemis
// =====================================================================
class Effect extends Vehicle {
  constructor(kind, x, y, o = {}) {
    super(x, y, { maxSpeed: 0 });
    this.kind = kind;
    Object.assign(this, o); // paramètres propres à chaque type d'effet
    this.t = 0;
    this.max = o.max || 0.3;
  }

  update() {
    this.t += DT;
    if (this.follow) this.pos.set(game.player.pos);
    if (this.t >= this.max) this.dead = true;
  }

  show(ctx) {
    const p = this.t / this.max, x = this.pos.x, y = this.pos.y;
    if (this.kind === 'slash') {
      const sw = Math.min(1, p / 0.4), al = p < 0.4 ? 1 : 1 - (p - 0.4) / 0.6;
      const a0 = this.ang - (this.dir * this.arc) / 2, a1 = a0 + this.dir * this.arc * sw, R = this.range, cc = this.dir < 0;
      ctx.fillStyle = `rgba(${this.col},${0.32 * al})`;
      ctx.beginPath(); ctx.arc(x, y, R, a0, a1, cc); ctx.arc(x, y, R * 0.55, a1, a0, !cc); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = `rgba(${this.col},${0.55 * al})`; ctx.lineWidth = 10 * this.w;
      ctx.beginPath(); ctx.arc(x, y, R * 0.84, a0, a1, cc); ctx.stroke();
      ctx.strokeStyle = `rgba(235,252,255,${al})`; ctx.lineWidth = 3 * this.w;
      ctx.beginPath(); ctx.arc(x, y, R * 0.96, a0 + (a1 - a0) * 0.35, a1, cc); ctx.stroke();
    } else if (this.kind === 'ring') {
      const rr = lerpv(this.r0, this.r1, 1 - (1 - p) * (1 - p));
      ctx.strokeStyle = `rgba(${this.col},${1 - p})`; ctx.lineWidth = this.w * (1 - p) + 1;
      ctx.beginPath(); ctx.arc(x, y, rr, 0, TAU); ctx.stroke();
    } else if (this.kind === 'bolt') {
      const a = 1 - p;
      ctx.strokeStyle = `rgba(${this.col || '140,220,255'},${a})`; ctx.lineWidth = (this.w || 2.5) * 2.5;
      ctx.beginPath(); this.pts.forEach((q, i) => (i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1]))); ctx.stroke();
      ctx.strokeStyle = `rgba(255,255,255,${a})`; ctx.lineWidth = 1.5; ctx.stroke();
    } else if (this.kind === 'portal') {
      Glow.draw(ctx, x, y, 90 * (1 - p) + 30, [200, 80, 255], 1 - p);
      ctx.globalAlpha = 1; ctx.strokeStyle = `rgba(220,120,255,${1 - p})`; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(x, y, 20 + p * 80, 0, TAU); ctx.stroke();
    } else if (this.kind === 'ghost') {
      ctx.fillStyle = `rgba(95,225,255,${(1 - p) * 0.4})`;
      ctx.beginPath(); ctx.ellipse(x, y - 12, 11, 16, 0, 0, TAU); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  // Ligne brisée entre deux points (pour les éclairs)
  static jag(x0, y0, x1, y1) {
    const pts = [[x0, y0]], n = 7;
    for (let i = 1; i < n; i++) { const t = i / n; pts.push([lerpv(x0, x1, t) + rand(-14, 14), lerpv(y0, y1, t) + rand(-14, 14)]); }
    pts.push([x1, y1]);
    return pts;
  }
}
