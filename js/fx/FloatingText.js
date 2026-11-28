// =====================================================================
// FloatingText.js — nombre de dégâts ou message qui monte et s'efface.
// =====================================================================
class FloatingText extends Vehicle {
  constructor(x, y, text, col, size = 22) {
    super(x + rand(-8, 8), y, { vy: -1.2, maxSpeed: 10 });
    this.text = String(text);
    this.col = col;
    this.size = size;
    this.t = 0.8;
  }

  update() {
    this.t -= DT;
    this.vel.mult(0.94);
    this.pos.add(this.vel);
    if (this.t <= 0) this.dead = true;
  }

  show(ctx) {
    ctx.globalAlpha = Math.min(1, this.t * 2.5);
    ctx.font = `700 ${this.size}px Teko,Impact,sans-serif`;
    ctx.textAlign = 'center';
    ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(0,0,0,.8)';
    ctx.strokeText(this.text, this.pos.x, this.pos.y);
    ctx.fillStyle = this.col;
    ctx.fillText(this.text, this.pos.x, this.pos.y);
    ctx.globalAlpha = 1;
  }
}
