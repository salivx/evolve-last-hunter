// =====================================================================
// Commander.js — chef d'escouade. Il DÉAMBULE (wander) en gardant ses
// distances avec le joueur, et ses Gardes le suivent avec le comportement
// SUIVI DE LEADER (non naïf) du cours. Toutes les 4,5 s il "rallie" les
// ennemis proches : +25 % de vitesse et encerclement coordonné.
// =====================================================================
BehaviorManager.register('keepDistance', v => v.kite ? v.kite(380) : createVector(0, 0));

class Commander extends Spitter {
  static template = [['wander', 0.8], ['keepDistance', 1], ['separation', 1], ['avoidObstacles', 2.2], ['boundaries', 1.8], ['avoidHazards', 1]];

  constructor(x, y, g) {
    super(x, y, g, 'commander');
    this.rallyT = 2;
    this.guards = [];
  }

  // Crée l'escouade qui suit ce leader
  spawnGuards(n = 4) {
    for (let i = 0; i < n; i++) {
      const gd = new Guard(this.pos.x + rand(-40, 40), this.pos.y + rand(-40, 40), null, this);
      this.guards.push(gd);
      game.enemies.push(gd);
    }
  }

  think() {
    this.rallyT -= DT;
    if (this.rallyT > 0) return;
    this.rallyT = 4.5;
    let c = 0;
    for (const o of game.hash.query(this.pos.x, this.pos.y, 300)) if (o !== this && !o.T.boss) { o.buffT = 4; c++; }
    if (c) { game.fx.ring(this.pos.x, this.pos.y, 20, 300, 0.5, '255,215,90', 4); game.fx.text(this.pos.x, this.pos.y - 30, 'RALLY!', '#ffd34d', 22); }
  }

  eyeColor() { return [255, 220, 120]; }
  showExtraBelow() {}
  showTelegraph() {}

  showOverlay(ctx, t) {
    super.showOverlay(ctx, t);
    const { x, y } = this.pos, wv = Math.sin(t * 6) * 3; // étendard
    ctx.strokeStyle = '#cfc6f5'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x + 6, y - 4); ctx.lineTo(x + 6, y - 44); ctx.stroke();
    ctx.fillStyle = '#ffc547'; ctx.beginPath(); ctx.moveTo(x + 6, y - 44); ctx.lineTo(x + 28, y - 38 + wv); ctx.lineTo(x + 6, y - 30); ctx.fill();
  }
}
