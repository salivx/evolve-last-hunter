// =====================================================================
// Hazard.js — zone dangereuse (flaque de lave ou de glace), Vehicle immobile.
// Lave : brûle joueur ET ennemis (on peut y attirer la nuée).
// Glace : ralentit tout le monde.
// =====================================================================
class Hazard extends Vehicle {
  constructor(x, y, r) {
    super(x, y, { r, maxSpeed: 0, maxForce: 0 });
  }

  contains(v, inset = 4) { return this.pos.dist(v.pos) < this.r - inset; }

  // Lueur animée (le fond de la flaque est déjà peint dans l'image de fond)
  showGlow(ctx, t) {
    const ice = game.arena.biome.haz === 'ice';
    Glow.draw(ctx, this.pos.x, this.pos.y, this.r * 1.8, ice ? [90, 190, 255] : [255, 110, 30], 0.35 + Math.sin(t * 2.5 + this.pos.x) * 0.1);
  }
}
