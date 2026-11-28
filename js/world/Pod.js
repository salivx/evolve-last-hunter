// =====================================================================
// Pod.js — cocon destructible (sous-classe d'Obstacle). Il bloque le passage,
// et une fois cassé il libère des éclats (monnaie), de l'XP et parfois du soin.
// Les Brutes et le boss le détruisent en chargeant.
// =====================================================================
class Pod extends Obstacle {
  constructor(x, y) {
    super(x, y, 17, 'pod');
    this.hp = 28;
    this.flash = 0;
  }

  hit(dmg) {
    if (this.dead) return;
    this.hp -= dmg;
    this.flash = 0.1;
    game.fx.burst(this.pos.x, this.pos.y, 5, '255,200,90', 180, 2, 0);
    if (this.hp > 0) return;
    this.dead = true;
    const { x, y } = this.pos;
    game.fx.burst(x, y, 24, '255,197,71', 300, 3, 1, 0.6);
    game.fx.ring(x, y, 10, 70, 0.35, '255,197,71', 3);
    for (let i = 0; i < 4; i++) game.pickups.push(new Pickup(x, y, 'shard', 1));
    for (let i = 0; i < 3; i++) game.pickups.push(new Pickup(x, y, 'xp', 2));
    if (Math.random() < 0.45) game.pickups.push(new Pickup(x, y, 'hp', 15));
    AudioEngine.sfx('crit');
  }

  show(ctx, t) {
    const { x, y } = this.pos, r = this.r, pulse = Math.sin(t * 3 + this.ph);
    this.flash -= DT;
    ctx.fillStyle = 'rgba(0,0,0,.4)'; ctx.beginPath(); ctx.ellipse(x + 4, y + 4, r * 1.1, r * 0.55, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = this.flash > 0 ? '#fff' : '#2a1f12'; ctx.beginPath(); ctx.ellipse(x, y - 10, r * 0.9, r * 1.15, 0, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#ffc547'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x - 8, y - 22); ctx.lineTo(x + 2, y - 10); ctx.lineTo(x - 4, y); ctx.stroke();
    ctx.globalCompositeOperation = 'lighter'; Glow.draw(ctx, x, y - 10, 34, [255, 190, 70], 0.4 + pulse * 0.15);
    ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
  }
}
