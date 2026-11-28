// =====================================================================
// Obstacle.js — obstacle circulaire (pilier de cristal ou rocher).
// C'est un Vehicle immobile (maxSpeed = 0) : la règle du projet veut que tout
// élément qui POURRAIT bouger soit un Vehicle. Les ennemis l'évitent avec avoid().
// =====================================================================
class Obstacle extends Vehicle {
  constructor(x, y, r, kind = 'pillar') {
    super(x, y, { r, maxSpeed: 0, maxForce: 0 });
    this.kind = kind;
    this.h = rand(80, 120);        // hauteur du pilier (effet de profondeur)
    this.ph = rand(0, 6);          // phase d'animation du cristal
    this.seed = Math.random();     // forme du rocher
  }

  show(ctx, t) {
    if (this.kind === 'rock') return this.showRock(ctx);
    const { x, y } = this.pos, r = this.r, h = this.h, B = game.arena.biome;
    ctx.fillStyle = 'rgba(0,0,0,.45)'; ctx.beginPath(); ctx.ellipse(x + 10, y + 6, r * 1.5, r * 0.7, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#14121c'; ctx.beginPath(); ctx.ellipse(x, y, r * 1.25, r * 0.62, 0, 0, TAU); ctx.fill();
    const gr = ctx.createLinearGradient(x - r, 0, x + r, 0);
    gr.addColorStop(0, '#0e0c16'); gr.addColorStop(0.45, '#2a2638'); gr.addColorStop(1, '#0c0a12');
    ctx.fillStyle = gr; ctx.fillRect(x - r * 0.85, y - h, r * 1.7, h);
    ctx.strokeStyle = `rgba(${B.crystal},.35)`; ctx.lineWidth = 2;
    for (let k = 1; k < 4; k++) { ctx.beginPath(); ctx.moveTo(x - r * 0.85, y - (h * k) / 4); ctx.lineTo(x + r * 0.85, y - (h * k) / 4); ctx.stroke(); }
    ctx.fillStyle = '#211d2e'; ctx.beginPath(); ctx.ellipse(x, y - h, r * 0.95, r * 0.45, 0, 0, TAU); ctx.fill();
    const cy = y - h - 6 + Math.sin(t * 2 + this.ph) * 3;
    ctx.globalCompositeOperation = 'lighter';
    Glow.draw(ctx, x, cy - 16, 70, B.crystal, 0.55 + Math.sin(t * 3 + this.ph) * 0.12);
    ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
    ctx.fillStyle = B.cc[0]; ctx.beginPath(); ctx.moveTo(x, cy - 52); ctx.lineTo(x + 12, cy - 18); ctx.lineTo(x, cy); ctx.lineTo(x - 12, cy - 18); ctx.closePath(); ctx.fill();
    ctx.fillStyle = B.cc[1]; ctx.beginPath(); ctx.moveTo(x, cy - 52); ctx.lineTo(x + 4, cy - 18); ctx.lineTo(x, cy - 2); ctx.lineTo(x - 6, cy - 18); ctx.closePath(); ctx.fill();
  }

  showRock(ctx) {
    const { x, y } = this.pos;
    ctx.fillStyle = 'rgba(0,0,0,.4)'; ctx.beginPath(); ctx.ellipse(x + 6, y + 5, this.r * 1.1, this.r * 0.6, 0, 0, TAU); ctx.fill();
    Obstacle.rockShape(ctx, x, y - this.r * 0.2, this.r, this.seed);
  }

  // Forme de rocher pseudo-aléatoire (aussi utilisée pour décorer le fond)
  static rockShape(g, x, y, r, s) {
    g.fillStyle = '#0b0c12'; g.beginPath();
    for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU, rr = r * (0.75 + ((s * 997 * (i + 1)) % 1) * 0.35); i ? g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr * 0.8) : g.moveTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr * 0.8); }
    g.closePath(); g.fill();
    g.fillStyle = `hsl(240,8%,${16 + s * 8}%)`; g.beginPath();
    for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU, rr = r * (0.6 + ((s * 577 * (i + 1)) % 1) * 0.3); i ? g.lineTo(x + Math.cos(a) * rr, y - r * 0.25 + Math.sin(a) * rr * 0.7) : g.moveTo(x + Math.cos(a) * rr, y - r * 0.25 + Math.sin(a) * rr * 0.7); }
    g.closePath(); g.fill();
    g.fillStyle = 'rgba(255,255,255,.07)'; g.beginPath(); g.ellipse(x - r * 0.2, y - r * 0.45, r * 0.35, r * 0.15, -0.3, 0, TAU); g.fill();
  }
}
