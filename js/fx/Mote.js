// =====================================================================
// Mote.js — poussière lumineuse d'ambiance qui flotte dans l'air.
// Elle utilise le comportement WANDER (déambulation) du cours, très lent.
// =====================================================================
class Mote extends Vehicle {
  constructor(x, y) {
    super(x, y, { maxSpeed: 0.35, maxForce: 0.01 });
    this.ph = rand(0, 6);
    this.behaviors.add('wander', 1);
  }

  update() {
    this.applyForce(this.behaviors.getSteeringForce());
    this.vel.y -= 0.004; // léger courant ascendant
    super.update();
    this.ph += DT * 2;
    // les poussières restent autour de la caméra (on les "recycle" de l'autre côté)
    const c = game.cam, hw = width / 2 + 30, hh = height / 2 + 30;
    if (this.pos.x < c.x - hw) this.pos.x += hw * 2; else if (this.pos.x > c.x + hw) this.pos.x -= hw * 2;
    if (this.pos.y < c.y - hh) this.pos.y += hh * 2; else if (this.pos.y > c.y + hh) this.pos.y -= hh * 2;
  }

  show(ctx) {
    Glow.draw(ctx, this.pos.x, this.pos.y, 5 + 2 * Math.sin(this.ph), game.arena.biome.mote, 0.35 + 0.25 * Math.sin(this.ph * 1.3));
  }
}
