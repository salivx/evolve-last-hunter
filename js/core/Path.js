// =====================================================================
// Path.js — chemin fermé (liste de points + rayon) suivi par les Sentinelles
// avec le comportement followPath. Ce n'est pas un objet animé : il est fixe.
// =====================================================================
class Path {
  constructor(points, radius = 26) {
    this.points = points; // tableau de p5.Vector
    this.radius = radius;
  }

  // Chemin de patrouille en boucle autour de l'arène, légèrement irrégulier
  static ring(R, n = 14) {
    const pts = [];
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU;
      const rr = R * (0.88 + Math.random() * 0.2);
      pts.push(createVector(Math.cos(a) * rr, Math.sin(a) * rr));
    }
    return new Path(pts);
  }

  // Le chemin est dessiné au sol, discret (et plus visible en mode debug)
  show(ctx, debug) {
    ctx.save();
    ctx.lineJoin = 'round';
    ctx.strokeStyle = debug ? 'rgba(255,211,77,.18)' : 'rgba(120,200,255,.06)';
    ctx.lineWidth = this.radius * 2;
    this.trace(ctx); ctx.stroke();
    ctx.setLineDash([10, 12]);
    ctx.strokeStyle = debug ? 'rgba(255,211,77,.7)' : 'rgba(120,200,255,.22)';
    ctx.lineWidth = 2;
    this.trace(ctx); ctx.stroke();
    ctx.restore();
  }

  trace(ctx) {
    ctx.beginPath();
    this.points.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
    ctx.closePath();
  }
}
