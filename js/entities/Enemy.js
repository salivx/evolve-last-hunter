// =====================================================================
// Enemy.js — classe de base de tous les ennemis (sous-classe de Vehicle).
//
// Chaque type d'ennemi déclare une liste de comportements dans
// `static template = [[nom, poids, params], ...]`. Ils sont ajoutés à son
// BehaviorManager. Le GÉNOME (algorithme génétique) puis le panneau de
// réglages (sliders) modifient ensuite les poids de ces comportements.
//
// Machine à états d'attaque, lisible et équitable :
//   move -> windup (préparation visible) -> strike -> lunge/charge -> recover
// =====================================================================
class Enemy extends Vehicle {
  static nextId = 0;
  static template = [];
  static overrides = {}; // réglages venant du panneau de sliders, par type

  // Facteur multiplicatif appliqué par le génome à certains comportements
  static GENE_WEIGHT = {
    separation: g => g.sep * 0.9,
    alignment: g => g.ali * 0.5,
    cohesion: g => g.coh * 0.35,
    avoidHazards: g => g.caution * 1.4,
    pursuePlayer: g => g.aggr,
    seekPlayer: g => g.aggr,
  };

  constructor(type, x, y, genome) {
    const T = TYPES[type];
    super(x, y, { r: T.r, maxSpeed: T.maxSpeed, maxForce: T.maxForce });
    this.type = type;
    this.T = T;
    this.col = T.col;
    this.g = genome || game.evolution.pick();
    this.gen = game.evolution.generation;
    const sc = 1 + 0.07 * (game.waves.n - 1); // un peu plus de vie à chaque vague
    this.hp = this.maxHp = T.hp * sc;
    this.id = ++Enemy.nextId;
    this.state = 'move'; this.st = 0; this.stMax = 1;
    this.atkCd = rand(0.6, 1.6);
    this.stun = 0; this.stag = 0; this.flash = 0; this.kbT = 0; this.slowT = 0; this.buffT = 0; this.evading = 0; this.exposed = 0; this.impCd = 0; this.lava = 0;
    this.spawnT = 0.55; this.life = 0;
    this.face = rand(0, TAU); this.anim = rand(0, 10);
    this.side = Math.random() < 0.5 ? -1 : 1;
    this.lockA = 0; this.lock = createVector(0, 0); this.hitDone = false;
    this.fit = { dmg: 0, dodge: 0, flank: 0, coord: 0, hits: 0 };
    for (const [name, w, params] of this.constructor.template) this.behaviors.add(name, w, params || {});
    this.refreshWeights();
  }

  // Poids effectif = poids de base (template ou slider) × facteur du génome
  refreshWeights() {
    const ov = Enemy.overrides[this.type] || {};
    const tpl = this.constructor.template;
    for (const b of this.behaviors.list) {
      const t = tpl.find(x => x[0] === b.name);
      const base = ov.weights && ov.weights[b.name] !== undefined ? ov.weights[b.name] : t ? t[1] : b.weight;
      const gf = Enemy.GENE_WEIGHT[b.name];
      b.weight = base * (gf ? gf(this.g) : 1);
    }
    this.maxSpeed = ov.maxSpeed ?? this.T.maxSpeed;
    this.maxForce = ov.maxForce ?? this.T.maxForce;
  }

  // Multiplicateur de vitesse (ralentissement, ralliement, élite, gène d'agressivité — plafonné)
  speedMul() {
    return (this.slowT > 0 ? 0.5 : 1) * (this.buffT > 0 ? 1.25 : 1) * (this.elite ? 1.08 : 1) * Math.min(1.15, 0.9 + 0.15 * this.g.aggr);
  }

  toPlayer() {
    const P = game.player, d = this.pos.dist(P.pos) || 1;
    return { d, ux: (P.pos.x - this.pos.x) / d, uy: (P.pos.y - this.pos.y) / d };
  }

  // Une mise à jour (pas de simulation)
  tick() {
    this.life += DT; this.anim += DT * (4 + this.vel.mag() * 2);
    this.flash -= DT; this.atkCd -= DT; this.kbT -= DT; this.evading -= DT; this.slowT -= DT; this.impCd -= DT; this.buffT -= DT; this.exposed -= DT;
    if (this.spawnT > 0) { this.spawnT -= DT; return; }
    if (this.hazards()) return;
    if (this.stun > 0 || this.stag > 0) {
      this.stun -= DT; this.stag -= DT;
      this.vel.mult(Math.exp(-6 * DT));
      return this.integrate(false);
    }
    switch (this.state) {
      case 'move':
        this.think();
        if (this.state === 'move') this.applyForce(this.behaviors.getSteeringForce().limit(this.maxForce * 2.2));
        break;
      case 'windup':
        this.st -= DT; this.vel.mult(Math.exp(-9 * DT));
        this.onWindup();
        if (this.st <= 0) { this.hitDone = false; this.strike(); }
        break;
      case 'lunge': case 'charge':
        this.st -= DT;
        this.onLunge();
        if (this.st <= 0 && (this.state === 'lunge' || this.state === 'charge')) { this.state = 'recover'; this.st = this.recoverTime(); }
        break;
      case 'recover':
        this.st -= DT; this.vel.mult(Math.exp(-5 * DT));
        if (this.st <= 0) this.state = 'move';
        break;
    }
    this.integrate(this.state === 'move');
  }

  // Lave = brûlure (on peut y attirer les ennemis), glace = ralentissement
  hazards() {
    for (const h of game.arena.hazards) {
      if (!h.contains(this)) continue;
      if (game.arena.biome.haz === 'ice') { this.slowT = 0.5; continue; }
      this.hp -= 40 * DT; this.lava -= DT;
      if (this.lava <= 0) { this.lava = 0.3; game.fx.text(this.pos.x, this.pos.y - this.r, 'burn', '#ff9a3d', 15); }
      if (this.hp <= 0) { Combat.killEnemy(this, 0); return true; }
    }
    return false;
  }

  integrate(limit) {
    this.vel.add(this.acc); this.acc.set(0, 0);
    if (limit && this.kbT <= 0) this.vel.limit(this.maxSpeed * this.speedMul());
    else if (this.kbT > 0) this.vel.mult(Math.exp(-3 * DT));
    this.pos.add(this.vel);
    const sp = this.vel.mag();
    if (this.state === 'windup') this.face = this.lockA;
    else if (this.state === 'lunge' || this.state === 'charge') this.face = this.vel.heading();
    else if (sp > 0.25) this.face += angDiff(this.vel.heading(), this.face) * 0.17;
  }

  // ---- à redéfinir dans les sous-classes ----
  think() {}
  strike() { this.state = 'recover'; this.st = 0.4; }
  onWindup() {}
  onLunge() {
    const P = game.player;
    if (!this.hitDone && this.pos.dist(P.pos) < this.r + P.r + 2) { this.hitDone = true; Combat.hurtPlayer(this.T.dmg, this, this.pos.x, this.pos.y); }
  }
  recoverTime() { return 0.4; }

  windup(t) {
    this.state = 'windup'; this.st = this.stMax = t;
    const P = game.player;
    this.lockA = Math.atan2(P.pos.y - this.pos.y, P.pos.x - this.pos.x);
    this.lock.set(P.pos);
  }

  // Vitesse souhaitée -> force (formule de Reynolds), utile aux comportements perso
  steerDesired(desired) { return p5.Vector.sub(desired, this.vel).limit(this.maxForce); }

  // ------------------------------------------------------------------
  // Comportement composé "réagir au joueur" (IA adaptative) :
  // - esquive latérale quand le joueur frappe (gène evade)
  // - si le joueur abuse du dash : evade sur sa trajectoire, puis punition
  // - si le joueur abuse des attaques chargées / de l'onde de choc : on s'écarte
  // ------------------------------------------------------------------
  reactToPlayer() {
    const P = game.player, A = game.adapt, d = this.pos.dist(P.pos), f = createVector(0, 0);
    if ((P.swingT > 0 || P.charge > 0.25) && d < 140 && this.g.evade > 0.25) {
      const to = p5.Vector.sub(P.pos, this.pos).normalize();
      const perp = createVector(-to.y * this.side, to.x * this.side).mult(this.maxSpeed * 1.6);
      f.add(this.steerDesired(perp).mult(this.g.evade));
      this.evading = 0.25;
    }
    if (P.dashT > 0 && A.level.dash > 0.15 && d < 240) {
      const toMe = p5.Vector.sub(this.pos, P.pos).normalize();
      if (toMe.dot(P.dashDir) > 0.5) f.add(this.evade(P, 6).mult(A.level.dash * 1.5));
    }
    if (P.postDash > 0 && A.level.dash > 0.3 && d < 260 && this.type !== 'spitter') f.add(this.seek(P.pos).mult(A.level.dash * 0.8));
    if (P.charge > 0.3 && A.level.spin > 0.15 && d < 190) f.add(this.flee(P.pos).mult(A.level.spin * 1.3));
    if (P.qCd <= 0 && A.level.nova > 0.2 && d < 170 && this.type === 'swarm') f.add(this.flee(P.pos).mult(A.level.nova * 0.6));
    return f;
  }

  // ------------------------------------------------------------------ dessin
  bodyShape() { return { el: 1.1, ew: 0.85 }; }
  eyeColor() { return [255, 40, 70]; }

  show(ctx, t) {
    const T = this.T, s = this.r, c = this.col, fa = this.face, sp = this.spawnT > 0 ? 1 - this.spawnT / 0.55 : 1;
    if (sp <= 0) return;
    const { x, y } = this.pos;
    if (this.elite || this.buffT > 0) {
      ctx.globalCompositeOperation = 'lighter';
      Glow.draw(ctx, x, y, s * (this.elite ? 2.6 : 1.8), this.elite ? [255, 190, 60] : [255, 215, 90], (this.elite ? 0.55 : 0.3) * sp);
      ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
    }
    ctx.save(); ctx.translate(x, y); ctx.globalAlpha = sp;
    // pattes (animées pendant la marche)
    const legs = T.legs, half = legs / 2;
    ctx.strokeStyle = '#0b0812'; ctx.lineWidth = Math.max(1.6, s * 0.17); ctx.lineCap = 'round';
    for (let i = 0; i < legs; i++) {
      const side = i < half ? -1 : 1, k = i % half, base = fa + side * (0.9 + k * (1.6 / half)), ph = Math.sin(this.anim + k * 1.7 + (side > 0 ? Math.PI : 0)) * 0.25, a = base + ph;
      ctx.beginPath(); ctx.moveTo(Math.cos(a) * s * 0.4, Math.sin(a) * s * 0.4);
      ctx.lineTo(Math.cos(a) * s * 1.05, Math.sin(a) * s * 1.05 - s * 0.5); ctx.lineTo(Math.cos(a) * s * 1.85, Math.sin(a) * s * 1.6); ctx.stroke();
    }
    this.showExtraBelow(ctx, s, fa);
    ctx.rotate(fa);
    const { el, ew } = this.bodyShape();
    ctx.fillStyle = this.flash > 0 ? '#ffffff' : '#100c18'; ctx.beginPath(); ctx.ellipse(0, 0, s * el, s * ew, 0, 0, TAU); ctx.fill();
    ctx.strokeStyle = `rgba(${c},${0.55 + 0.35 * Math.min(1, (this.gen - 1) / 4)})`; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(-s * 0.1, 0, s * el * 0.85, s * ew * 0.75, 0, Math.PI * 0.6, Math.PI * 1.4, true); ctx.stroke();
    ctx.fillStyle = `rgba(${c},.28)`; ctx.beginPath(); ctx.ellipse(-s * 0.15, 0, s * el * 0.55, s * ew * 0.5, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.08)'; ctx.beginPath(); ctx.ellipse(s * 0.15, -s * ew * 0.38, s * el * 0.45, s * ew * 0.2, 0, 0, TAU); ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,.5)'; ctx.lineWidth = 1.2;
    for (let k = 1; k < 3; k++) { ctx.beginPath(); ctx.moveTo(-s * el * 0.2 * k, -s * ew * 0.7); ctx.quadraticCurveTo(-s * el * 0.2 * k - s * 0.12, 0, -s * el * 0.2 * k, s * ew * 0.7); ctx.stroke(); }
    this.showExtraBody(ctx, s, el, ew);
    // épines = nombre de générations (l'évolution est visible)
    const spikes = Math.min(3, this.gen - 1); ctx.fillStyle = `rgb(${c})`;
    for (let k = 0; k < spikes; k++) for (const sg of [-1, 1]) { ctx.beginPath(); ctx.moveTo(-s * 0.2 - k * s * 0.3, sg * s * ew); ctx.lineTo(-s * 0.35 - k * s * 0.3, sg * (s * ew + 5)); ctx.lineTo(-s * 0.5 - k * s * 0.3, sg * (s * ew - 1)); ctx.fill(); }
    // yeux lumineux (plus brillants si agressif ou en préparation d'attaque)
    ctx.globalCompositeOperation = 'lighter';
    const bright = 0.5 + 0.5 * clampv((this.g.aggr - 0.6) / 0.9, 0, 1) + (this.state === 'windup' ? 0.6 : 0);
    for (const yy of [-s * 0.28, s * 0.28]) Glow.draw(ctx, s * el * 0.62, yy, s * 0.6, this.eyeColor(), bright * sp);
    ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = sp; ctx.fillStyle = '#fff';
    for (const yy of [-s * 0.28, s * 0.28]) { ctx.beginPath(); ctx.arc(s * el * 0.62, yy, Math.max(1.3, s * 0.1), 0, TAU); ctx.fill(); }
    ctx.restore(); ctx.globalAlpha = 1;
    this.showOverlay(ctx, t);
  }

  showExtraBelow(ctx, s, fa) {}
  showExtraBody(ctx, s, el, ew) {}

  // Barre de vie + étiquettes au-dessus de l'ennemi
  showOverlay(ctx) {
    const { x, y } = this.pos, s = this.r;
    if (this.elite) { ctx.fillStyle = '#ffc547'; ctx.font = '700 14px Teko,sans-serif'; ctx.textAlign = 'center'; ctx.fillText('ELITE', x, y - s - 18); }
    if ((this.maxHp > 40 || this.elite) && this.hp < this.maxHp) {
      const w = s * 2; ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.fillRect(x - w / 2, y - s - 14, w, 4);
      ctx.fillStyle = `rgb(${this.col})`; ctx.fillRect(x - w / 2, y - s - 14, w * Math.max(0, this.hp / this.maxHp), 4);
    }
  }

  showTelegraph(ctx) {} // zone d'attaque annoncée (rouge) — redéfini selon le type
}

// Comportement composé partagé par tous les ennemis
BehaviorManager.register('reactToPlayer', v => (v.reactToPlayer ? v.reactToPlayer() : createVector(0, 0)));
