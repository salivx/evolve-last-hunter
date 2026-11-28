// =====================================================================
// SerpentSegment.js — un anneau du serpent. Comportement unique :
// 'snakeFollow' = ARRIVE sur l'anneau précédent avec une distance d'arrêt d
// (le paramètre d ajouté à seek/arrive dans l'exercice "snake" du cours).
// Les dégâts reçus sont transmis à la tête ; toucher un anneau blesse le joueur.
// =====================================================================
BehaviorManager.register('snakeFollow', v => v.arrive(v.prev.pos, v.spacing));

class SerpentSegment extends Enemy {
  static template = [['snakeFollow', 1]];

  constructor(x, y, owner, prev, index) {
    super('segment', x, y, owner.g);
    this.owner = owner;
    this.prev = prev;
    this.index = index;
    this.spacing = 15;
    this.r = 12 - index * 0.5;
    this.spawnT = 0.55;
    this.touchCd = 0;
  }

  tick() {
    if (this.owner.dead) { this.dead = true; game.fx.burst(this.pos.x, this.pos.y, 6, this.col.join(), 200, 2.5, 1, 0.4); return; }
    this.touchCd -= DT;
    if (this.spawnT > 0) { this.spawnT -= DT; this.pos.set(this.prev.pos); return; }
    this.applyForce(this.behaviors.getSteeringForce());
    this.vel.add(this.acc); this.acc.set(0, 0); this.vel.limit(this.maxSpeed * (this.owner.state === 'lunge' ? 2.2 : 1));
    this.pos.add(this.vel);
    this.face = Math.atan2(this.prev.pos.y - this.pos.y, this.prev.pos.x - this.pos.x);
    const P = game.player;
    if (this.touchCd <= 0 && this.pos.dist(P.pos) < this.r + P.r) { this.touchCd = 0.8; Combat.hurtPlayer(this.T.dmg, this.owner, this.pos.x, this.pos.y); }
  }

  // Les dégâts vont à la tête
  redirect() { return this.owner; }

  show(ctx) {
    if (this.spawnT > 0) return;
    const { x, y } = this.pos, c = this.col, p = this.prev.pos;
    // trait épais et semi-transparent entre deux anneaux (bords arrondis), comme dans l'exercice
    ctx.lineCap = 'round'; ctx.strokeStyle = `rgba(${c},.25)`; ctx.lineWidth = this.r * 2;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(p.x, p.y); ctx.stroke();
    ctx.fillStyle = this.owner.flash > 0 ? '#fff' : '#0c1a14'; ctx.beginPath(); ctx.arc(x, y, this.r, 0, TAU); ctx.fill();
    ctx.strokeStyle = `rgba(${c},.8)`; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.fillStyle = `rgba(${c},.5)`; ctx.beginPath(); ctx.moveTo(x + Math.cos(this.face + 1.6) * this.r * 0.9, y + Math.sin(this.face + 1.6) * this.r * 0.9);
    ctx.lineTo(x + Math.cos(this.face + 2.6) * this.r * 1.5, y + Math.sin(this.face + 2.6) * this.r * 1.5); ctx.lineTo(x + Math.cos(this.face + 3.1) * this.r * 0.6, y + Math.sin(this.face + 3.1) * this.r * 0.6); ctx.fill();
  }

  showOverlay() {}
}
