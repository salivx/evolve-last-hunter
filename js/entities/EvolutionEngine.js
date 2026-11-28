// =====================================================================
// EvolutionEngine.js — le boss (toutes les 5 vagues).
// En déplacement il utilise des steering behaviors (pursue + avoid +
// boundaries) ; ses attaques sont annoncées (zones rouges) et suivies de
// fenêtres de vulnérabilité (EXPOSED : +50 % de dégâts).
//   Phase 1 : poursuite, frappe au sol (slam), charge
//   Phase 2 : invoque des formations de swarmlings, salves de projectiles
//   Phase 3 : PRÉDIT la position du joueur (charges en chaîne visant là où il va)
//   Phase 4 : se divise en 3 fragments autonomes (EngineFragment)
// =====================================================================
class EvolutionEngine extends Enemy {
  static template = [['pursuePlayer', 1, { frames: 10 }], ['avoidObstacles', 2], ['boundaries', 1.5]];

  constructor(x, y, type = 'boss') {
    super(type, x, y, Genome.random());
    this.atkT = 1.5;
    this.atk = null;
    this.isFragment = false;
  }

  get B() { return game.bossState; }

  tick() {
    const B = this.B;
    if (!B) { this.dead = true; return; }
    this.exposed -= DT; this.atkT -= DT; this.flash -= DT; this.kbT -= DT; this.slowT -= DT;
    this.anim += DT * (3 + this.vel.mag() * 1.5);
    if (this.spawnT > 0) { this.spawnT -= DT; return; }
    const P = game.player, d = this.pos.dist(P.pos);
    if (!this.isFragment) {
      const hp = this.hp / B.maxHp, ph = hp > 0.75 ? 1 : hp > 0.5 ? 2 : 3;
      if (ph > B.phase) {
        B.phase = ph; Hud.banner('PHASE ' + ph, ph === 2 ? 'IT CALLS THE SWARM' : 'IT PREDICTS YOUR MOVES', 1.8);
        AudioEngine.sfx('evolve'); game.fx.ring(this.pos.x, this.pos.y, 40, 400, 0.6, '255,60,170', 8); game.shake(10);
        this.state = 'move'; this.atkT = 1; this.exposed = 0; Hud.evoNote('Boss evolved', 'The Engine rewrote its own behaviour');
      }
      if (hp <= 0.25) return this.split();
    }
    if (this.stun > 0) { this.stun -= DT; this.vel.mult(Math.exp(-5 * DT)); return this.move(); }
    const speedK = (this.slowT > 0 ? 0.6 : 1) * (B.phase >= 3 && !this.isFragment ? 1.2 : 1);
    if (this.state === 'move') {
      this.maxSpeed = this.T.maxSpeed * speedK;
      this.applyForce(this.behaviors.getSteeringForce());
      this.vel.add(this.acc); this.acc.set(0, 0); this.vel.limit(this.maxSpeed);
      if (d < this.r + P.r - 4) Combat.hurtPlayer(10, this, this.pos.x, this.pos.y);
      if (this.atkT <= 0) this.pick(d);
    } else if (this.state === 'wind') {
      this.st -= DT; this.vel.mult(Math.exp(-8 * DT));
      if (this.atk !== 'charge') this.face += angDiff(Math.atan2(P.pos.y - this.pos.y, P.pos.x - this.pos.x), this.face) * 0.1; else this.face = this.lockA;
      if (this.st <= 0) this.strike();
    } else if (this.state === 'charge') {
      this.chargeStep(d);
    } else if (this.state === 'rec') {
      this.st -= DT; this.vel.mult(Math.exp(-5 * DT));
      if (this.st <= 0) this.state = 'move';
    }
    this.move();
  }

  move() {
    this.pos.add(this.vel);
    if (this.state === 'move' && this.vel.mag() > 0.3) this.face += angDiff(this.vel.heading(), this.face) * 0.1;
  }

  // Choix de l'attaque selon la phase
  pick(d) {
    const r = Math.random(), ph = this.B.phase;
    if (d < 200 && r < 0.45) this.wind('sweep', 0.7);
    else if (ph === 1) this.wind(r < 0.6 ? 'slam' : 'charge', r < 0.6 ? 0.95 : 0.85);
    else if (ph === 2) { if (r < 0.35) this.wind('summon', 0.9); else if (r < 0.65) this.wind('volley', 0.8); else this.wind('slam', 0.9); }
    else { if (r < 0.4) { this.B.chain = 2; this.wind('charge', 0.75); } else if (r < 0.65) this.wind('volley', 0.75); else if (r < 0.8) this.wind('summon', 0.9); else this.wind('slam', 0.85); }
    this.atkT = ph === 3 ? rand(1.4, 2) : rand(1.9, 2.7);
  }

  wind(atk, t) {
    const P = game.player;
    this.state = 'wind'; this.atk = atk; this.st = this.stMax = t; this.hitDone = false;
    if (atk === 'charge') {
      const pr = this.B.phase >= 3 && !this.isFragment ? 33 : 0; // phase 3 : prédiction (pursue) de la cible
      this.lock.set(P.pos.x + P.vel.x * pr, P.pos.y + P.vel.y * pr);
      this.lockA = Math.atan2(this.lock.y - this.pos.y, this.lock.x - this.pos.x);
    } else if (atk === 'slam') this.lock.set(P.pos.x + P.vel.x * 15, P.pos.y + P.vel.y * 15);
    else this.lockA = Math.atan2(P.pos.y - this.pos.y, P.pos.x - this.pos.x);
  }

  strike() {
    const T = this.T, P = game.player, { x, y } = this.pos;
    if (this.atk === 'slam') {
      const R = 125, L = this.lock;
      this.pos.x = lerpv(x, L.x, 0.6); this.pos.y = lerpv(y, L.y, 0.6);
      game.fx.ring(L.x, L.y, 20, R + 20, 0.4, '255,60,140', 10); game.fx.burst(L.x, L.y, 30, '255,90,160', 420, 3, 1, 0.5); game.shake(14); AudioEngine.sfx('nova');
      if (P.pos.dist(L) < R + P.r) Combat.hurtPlayer(T.dmg + 4, this, L.x, L.y);
      for (const o of game.hash.query(L.x, L.y, R)) if (!o.T.boss) Combat.hitEnemy(o, 30, Math.atan2(o.pos.y - L.y, o.pos.x - L.x), 300, { silent: true, noStop: true, noCrit: true });
      this.state = 'rec'; this.st = 1.2; this.exposed = 1.4; game.fx.text(this.pos.x, this.pos.y - this.r - 20, 'EXPOSED', '#ffd34d', 24);
    } else if (this.atk === 'sweep') {
      const reach = this.r + 115;
      game.fx.add(new Effect('slash', x, y, { ang: this.lockA, arc: 2.3, range: reach, max: 0.22, col: '255,60,120', dir: 1, w: 2 }));
      AudioEngine.sfx('heavy'); game.shake(6);
      if (this.pos.dist(P.pos) < reach + P.r && Math.abs(angDiff(Math.atan2(P.pos.y - y, P.pos.x - x), this.lockA)) < 1.2) Combat.hurtPlayer(T.dmg, this, x, y);
      this.state = 'rec'; this.st = 0.7; this.exposed = 0.7;
    } else if (this.atk === 'charge') {
      this.state = 'charge'; this.st = this.isFragment ? 0.5 : 0.65; this.hitDone = false;
      this.vel = p5.Vector.fromAngle(this.lockA).mult(this.isFragment ? 10.3 : 13);
      game.shake(4);
    } else if (this.atk === 'volley') {
      const n = this.B.phase >= 3 ? 20 : 14, off = rand(0, TAU);
      for (let i = 0; i < n; i++) { const a = off + (i / n) * TAU; game.foes.push(new EnemyBolt(x + Math.cos(a) * this.r, y + Math.sin(a) * this.r, Math.cos(a) * 4, Math.sin(a) * 4, this, 0)); }
      AudioEngine.sfx('shoot'); this.state = 'rec'; this.st = 0.6;
    } else if (this.atk === 'summon') {
      // formation circulaire de swarmlings autour du joueur
      const n = 8 + this.B.lvl * 2;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * TAU, sx = P.pos.x + Math.cos(a) * 240, sy = P.pos.y + Math.sin(a) * 240;
        if (Math.hypot(sx, sy) < ARENA_R - 30) { const m = new Swarmling(sx, sy); m.spawnT = 0.8; game.enemies.push(m); game.fx.add(new Effect('portal', sx, sy, { max: 0.8 })); }
      }
      game.fx.text(x, y - this.r - 20, 'RISE, CHILDREN', '#ff7ad9', 26); AudioEngine.sfx('evolve');
      this.state = 'rec'; this.st = 0.7;
    }
  }

  chargeStep(d) {
    const P = game.player, B = this.B;
    this.st -= DT;
    if (!this.hitDone && d < this.r + P.r) { this.hitDone = true; Combat.hurtPlayer(this.T.dmg + 6, this, this.pos.x, this.pos.y); }
    if (Math.random() < 0.8) game.fx.particle(this.pos.x + rand(-0.5, 0.5) * this.r, this.pos.y + rand(-0.5, 0.5) * this.r, rand(-1, 1), rand(-1, 1), 0.4, 5, '255,60,170', 1);
    for (const o of game.hash.query(this.pos.x, this.pos.y, this.r + 20)) if (!o.T.boss) { o.vel.add(p5.Vector.sub(o.pos, this.pos).setMag(6.6)); o.kbT = 0.2; }
    for (const p of game.arena.pods) if (!p.dead && p.pos.dist(this.pos) < p.r + this.r) p.hit(99);
    let wall = this.pos.mag() > ARENA_R - this.r - 6;
    for (const o of game.arena.obstacles) if (o.pos.dist(this.pos) < o.r + this.r + 4) wall = true;
    if (wall) {
      this.stun = this.isFragment ? 1.2 : 2.1; this.exposed = this.stun + 0.5; this.vel.mult(-0.2); this.state = 'move'; this.atkT = this.stun + 0.8; B.chain = 0;
      game.shake(12); game.fx.text(this.pos.x, this.pos.y - this.r - 20, 'EXPOSED!', '#ffd34d', 30);
      game.fx.burst(this.pos.x, this.pos.y, 30, '255,220,150', 380, 3, 0); game.fx.ring(this.pos.x, this.pos.y, 20, 140, 0.4, '255,220,150', 6);
    } else if (this.st <= 0) {
      if (B.chain > 0 && !this.isFragment) { B.chain--; this.wind('charge', 0.42); } else { this.state = 'rec'; this.st = 0.8; }
    }
  }

  // Phase 4 : division en trois fragments
  split() {
    const B = this.B;
    this.dead = true; B.phase = 4;
    Hud.banner('PHASE 4', 'IT DIVIDES', 1.8); AudioEngine.sfx('nova'); game.shake(16);
    game.fx.burst(this.pos.x, this.pos.y, 60, '255,60,170', 500, 4, 1, 0.7); game.fx.ring(this.pos.x, this.pos.y, 30, 300, 0.6, '255,60,170', 10);
    const each = Math.max(this.hp, B.maxHp * 0.2) / 3;
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * TAU, f = new EngineFragment(this.pos.x + Math.cos(a) * 50, this.pos.y + Math.sin(a) * 50);
      f.hp = f.maxHp = each; f.spawnT = 0.4; f.vel = p5.Vector.fromAngle(a).mult(6.6); f.atkT = rand(1, 2);
      game.enemies.push(f);
    }
  }

  showTelegraph(ctx) {
    if (this.state !== 'wind') return;
    const p = 1 - this.st / this.stMax, { x, y } = this.pos;
    if (this.atk === 'slam') {
      const R = 125, L = this.lock;
      ctx.fillStyle = `rgba(255,30,90,${0.12 + 0.12 * p})`; ctx.beginPath(); ctx.arc(L.x, L.y, R, 0, TAU); ctx.fill();
      ctx.fillStyle = 'rgba(255,40,110,.3)'; ctx.beginPath(); ctx.arc(L.x, L.y, R * p, 0, TAU); ctx.fill();
      ctx.strokeStyle = 'rgba(255,90,150,.9)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(L.x, L.y, R, 0, TAU); ctx.stroke();
    } else if (this.atk === 'sweep') {
      const R = this.r + 115;
      ctx.fillStyle = `rgba(255,30,60,${0.1 + 0.15 * p})`; ctx.beginPath(); ctx.moveTo(x, y); ctx.arc(x, y, R, this.lockA - 1.15, this.lockA + 1.15); ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(255,40,70,.3)'; ctx.beginPath(); ctx.moveTo(x, y); ctx.arc(x, y, R * p, this.lockA - 1.15, this.lockA + 1.15); ctx.closePath(); ctx.fill();
    } else if (this.atk === 'charge') {
      const L = this.pos.dist(this.lock) + 220, w = this.r * 1.7;
      ctx.save(); ctx.translate(x, y); ctx.rotate(this.lockA);
      ctx.fillStyle = 'rgba(255,30,90,.12)'; ctx.fillRect(0, -w / 2, L, w); ctx.fillStyle = 'rgba(255,40,110,.35)'; ctx.fillRect(0, -w / 2, L * p, w);
      ctx.strokeStyle = 'rgba(255,90,150,.85)'; ctx.lineWidth = 2; ctx.strokeRect(0, -w / 2, L, w); ctx.restore();
    } else {
      ctx.strokeStyle = `rgba(255,79,216,${0.3 + 0.6 * p})`; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(x, y, this.r + 20 + p * 50, 0, TAU); ctx.stroke();
    }
  }

  // Grand insecte biomécanique avec un cœur lumineux (doré quand il est vulnérable)
  show(ctx, t) {
    const s = this.r, c = this.col, fa = this.face, sp = this.spawnT > 0 ? Math.max(0, 1 - this.spawnT / 1.6) : 1;
    if (sp <= 0) return;
    ctx.save(); ctx.translate(this.pos.x, this.pos.y);
    ctx.globalCompositeOperation = 'lighter'; Glow.draw(ctx, 0, 0, s * 2.6, [255, 40, 120], (0.3 + (this.exposed > 0 ? 0.3 : 0)) * sp);
    ctx.globalAlpha = sp; ctx.strokeStyle = 'rgba(255,50,110,.55)'; ctx.lineWidth = 3;
    for (let k = 0; k < 3; k++) { const a = t * (k % 2 ? -1 : 1) * 0.8 + k * 2; ctx.beginPath(); ctx.arc(0, 0, s * 1.75 + k * 10, a, a + 1.6); ctx.stroke(); }
    ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = sp; ctx.lineCap = 'round';
    for (let i = 0; i < 8; i++) {
      const side = i < 4 ? -1 : 1, k = i % 4, a = fa + side * (0.7 + k * 0.5) + Math.sin(this.anim + k * 1.3 + (side > 0 ? 3 : 0)) * 0.18;
      const kx = Math.cos(a) * s * 1.25, ky = Math.sin(a) * s * 1.25 - s * 0.7, fx = Math.cos(a) * s * 2.2, fy = Math.sin(a) * s * 1.9;
      ctx.strokeStyle = '#0a0710'; ctx.lineWidth = s * 0.2; ctx.beginPath(); ctx.moveTo(Math.cos(a) * s * 0.5, Math.sin(a) * s * 0.5); ctx.lineTo(kx, ky); ctx.lineTo(fx, fy); ctx.stroke();
      ctx.strokeStyle = `rgba(${c},.7)`; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(kx, ky); ctx.lineTo(fx, fy); ctx.stroke();
    }
    ctx.rotate(fa);
    ctx.fillStyle = '#0e0912'; ctx.beginPath(); ctx.ellipse(-s * 0.75, 0, s * 0.95, s * 0.8, 0, 0, TAU); ctx.fill();
    ctx.strokeStyle = `rgba(${c},.55)`; ctx.lineWidth = 2;
    for (let k = 1; k < 4; k++) { ctx.beginPath(); ctx.ellipse(-s * 0.75, 0, (s * 0.95 * k) / 4, (s * 0.8 * k) / 4, 0, -1.2, 1.2); ctx.stroke(); }
    ctx.fillStyle = this.flash > 0 ? '#fff' : '#16101e'; ctx.beginPath(); ctx.ellipse(s * 0.2, 0, s * 0.9, s * 0.75, 0, 0, TAU); ctx.fill();
    for (const yy of [-1, 1]) { ctx.fillStyle = '#241832'; ctx.beginPath(); ctx.moveTo(-s * 0.3, yy * s * 0.18); ctx.lineTo(s * 0.6, yy * s * 0.14); ctx.lineTo(s * 0.3, yy * s * 0.74); ctx.lineTo(-s * 0.45, yy * s * 0.62); ctx.closePath(); ctx.fill(); ctx.strokeStyle = `rgba(${c},.85)`; ctx.lineWidth = 1.5; ctx.stroke(); }
    ctx.fillStyle = '#2a1a36';
    for (let k = 0; k < 5; k++) for (const yy of [-1, 1]) { const x0 = -s * 0.1 - k * s * 0.3; ctx.beginPath(); ctx.moveTo(x0, yy * s * 0.7); ctx.lineTo(x0 - s * 0.12, yy * (s * 1.05 + (k % 2) * 6)); ctx.lineTo(x0 - s * 0.24, yy * s * 0.68); ctx.fill(); }
    ctx.strokeStyle = '#0a0710'; ctx.lineWidth = s * 0.14; ctx.beginPath();
    ctx.moveTo(s * 0.9, -s * 0.3); ctx.quadraticCurveTo(s * 1.5, -s * 0.45, s * 1.45, -s * 0.05); ctx.moveTo(s * 0.9, s * 0.3); ctx.quadraticCurveTo(s * 1.5, s * 0.45, s * 1.45, s * 0.05); ctx.stroke();
    const pulse = 0.6 + 0.4 * Math.sin(t * 6), cc = this.exposed > 0 ? [255, 230, 120] : [255, 60, 170];
    ctx.globalCompositeOperation = 'lighter';
    Glow.draw(ctx, s * 0.15, 0, s * (0.9 + pulse * 0.3), cc, 0.9 * sp); Glow.draw(ctx, s * 0.85, -s * 0.22, s * 0.3, [255, 40, 80], sp); Glow.draw(ctx, s * 0.85, s * 0.22, s * 0.3, [255, 40, 80], sp);
    ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = sp;
    ctx.fillStyle = this.exposed > 0 ? '#fff6c8' : '#ffd0f0'; ctx.beginPath(); ctx.arc(s * 0.15, 0, s * 0.16, 0, TAU); ctx.fill();
    ctx.restore(); ctx.globalAlpha = 1;
    if (this.stun > 0) { ctx.fillStyle = '#ffd34d'; for (let k = 0; k < 4; k++) { const a = t * 5 + (k * TAU) / 4; ctx.beginPath(); ctx.arc(this.pos.x + Math.cos(a) * s * 0.7, this.pos.y - s - 14 + Math.sin(a) * 8, 4, 0, TAU); ctx.fill(); } }
  }

  showOverlay() {}
}
