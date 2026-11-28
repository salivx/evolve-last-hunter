// =====================================================================
// Mite.js — petite proie inoffensive qui DÉAMBULE (wander), évite les
// obstacles et les bords (boundaries), et S'ÉVADE (evade) quand le joueur
// approche. Elle donne beaucoup d'XP : il faut la rattraper !
// C'est une proie optionnelle : elle ne bloque pas la fin de la vague.
// =====================================================================
class Mite extends Enemy {
  static template = [['wander', 1], ['evadePlayer', 1.7, { radius: 240 }], ['separation', 0.8], ['avoidObstacles', 2], ['boundaries', 1.8], ['avoidHazards', 1.5]];

  constructor(x, y, g) { super('mite', x, y, g); }

  bodyShape() { return { el: 1, ew: 0.75 }; }
  eyeColor() { return [140, 255, 220]; }

  show(ctx, t) {
    ctx.globalCompositeOperation = 'lighter';
    Glow.draw(ctx, this.pos.x, this.pos.y, 26, [120, 255, 220], 0.35 + 0.15 * Math.sin(t * 5 + this.id));
    ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
    super.show(ctx, t);
  }
}
