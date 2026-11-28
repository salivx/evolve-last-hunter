// =====================================================================
// Game.js — chef d'orchestre : état de la partie, boucle de simulation à
// pas fixe (60 Hz, séparée du rendu), collisions, vagues, évolution,
// caméra, et rendu de la scène avec profondeur (tri par Y).
// =====================================================================
class Game {
  static CLASSES = {
    swarm: Swarmling, hunter: Hunter, flanker: Flanker, spitter: Spitter, brute: Brute, commander: Commander,
    serpent: Serpent, mite: Mite, sentinel: Sentinel, mimic: Mimic,
  };

  constructor() {
    this.state = 'title';
    this.cam = { x: 0, y: 0 };
    this.tick = 0;
    this.acc = 0;
    this.shakeV = 0; this.hitstop = 0; this.slowT = 0; this.hurtFlash = 0;
    this.hash = new SpatialHash(64);
    this.fx = this.makeFx();
    // Nuée de boids sur l'écran titre (instances de Vehicle : séparation, alignement, cohésion, flee souris)
    this.titleBoids = Array.from({ length: 130 }, () => {
      const v = new Vehicle(rand(0, width), rand(0, height), { vx: rand(-1, 1), vy: rand(-1, 1), maxSpeed: 1.9, maxForce: 0.04 });
      v.c = Math.random() < 0.7 ? [176, 80, 255] : [255, 55, 80];
      return v;
    });
    this.buildVignette();
  }

  // ---------------------------------------------------------------- partie
  newRun() {
    const sv = SaveData.data;
    if (this.neuro) this.neuro.dispose();
    this.waves = new WaveManager();
    this.evolution = new Evolution();
    this.neuro = new NeuroEvolution();
    this.adapt = new Adaptation();
    this.arena = new Arena(0);
    this.player = new Player(sv.unlock[sv.weapon] ? sv.weapon : 'blades', sv.meta);
    this.enemies = []; this.foes = []; this.friendly = []; this.pickups = []; this.drones = [];
    this.effects = []; this.particles = []; this.texts = []; this.decals = []; this.motes = [];
    this.bossState = null;
    this.kills = 0; this.shards = 0; this.combo = 0; this.comboT = 0; this.maxCombo = 0; this.runT = 0;
    this.cam.x = 0; this.cam.y = 0; this.acc = 0;
    this.shakeV = 0; this.hitstop = 0; this.slowT = 0;
    Hud.buildAbilities();
  }

  // Petite "boîte à outils" d'effets (toutes les créations passent par des Vehicles)
  makeFx() {
    const self = this;
    return {
      add(e) { self.effects.push(e); },
      particle(x, y, vx, vy, life, size, col, kind = 0, drag = 4) { if (self.particles.length > 1400) self.particles.shift(); self.particles.push(new Particle(x, y, vx, vy, life, size, col, kind, drag)); },
      burst(x, y, n, col, sp = 260, size = 2.5, kind = 0, life = 0.4) { for (let i = 0; i < n; i++) { const a = rand(0, TAU), s = (rand(0.3, 1) * sp) / 60; this.particle(x, y, Math.cos(a) * s, Math.sin(a) * s, rand(0.5, 1) * life, rand(0.6, 1.2) * size, col, kind); } },
      ring(x, y, r0, r1, max, col, w) { self.effects.push(new Effect('ring', x, y, { r0, r1, max, col, w })); },
      text(x, y, s, col, size) { self.texts.push(new FloatingText(x, y, s, col, size)); },
    };
  }

  shake(v) { this.shakeV = Math.min(18, this.shakeV + v); }

  // Voisins d'un véhicule (calculés une seule fois par pas de simulation)
  neighborsOf(v) {
    if (v._nbTick !== this.tick) { v._nbTick = this.tick; v._nb = this.hash.query(v.pos.x, v.pos.y, STEER.neighborRadius + 10, []); }
    return v._nb;
  }

  nearestEnemy(pos, R) {
    let best = null, bd = R;
    for (const e of this.hash.query(pos.x, pos.y, R)) { if (e.spawnT > 0 || e.T.noCount) continue; const d = pos.dist(e.pos); if (d < bd) { bd = d; best = e; } }
    return best;
  }

  countedEnemies() { let n = 0; for (const e of this.enemies) if (!e.dead && !e.T.noCount) n++; return n; }

  spawnEnemy(type, x, y) {
    const e = new Game.CLASSES[type](x, y);
    // ~7 % d'élites à partir de la vague 3 : 3× plus de vie, aura dorée, lâchent des éclats
    if (this.waves.n >= 3 && !['commander', 'serpent', 'mite'].includes(type) && Math.random() < 0.07) { e.elite = true; e.hp *= 3; e.maxHp *= 3; e.r *= 1.3; }
    this.enemies.push(e);
    if (type === 'commander') e.spawnGuards(4);
    if (type === 'serpent') e.spawnBody(10);
    return e;
  }

  // ---------------------------------------------------------------- boss
  spawnBoss() {
    const P = this.player, a = Math.atan2(P.pos.y, P.pos.x) + Math.PI, x = Math.cos(a) * 480, y = Math.sin(a) * 480;
    const lvl = Math.max(1, Math.round(this.waves.n / 5));
    const e = new EvolutionEngine(x, y);
    e.hp = e.maxHp = 2300 * (1 + 0.8 * (lvl - 1)); e.spawnT = 1.6; e.atkT = 2.4;
    this.enemies.push(e);
    this.bossState = { maxHp: e.hp, phase: 1, lvl, chain: 0, name: 'THE EVOLUTION ENGINE' + (lvl > 1 ? ' · MK ' + ['II', 'III', 'IV', 'V', 'VI'][Math.min(4, lvl - 2)] : '') };
    Hud.banner('THE EVOLUTION ENGINE', 'PHASE 1 · IT HUNTS YOU', 2.6); AudioEngine.sfx('evolve'); this.shake(14);
    this.fx.add(new Effect('portal', x, y, { max: 1.6 }));
  }

  bossHp() { let s = 0; for (const e of this.enemies) if (!e.dead && e.T.boss) s += Math.max(0, e.hp); return s; }

  checkBossDone() {
    const B = this.bossState;
    if (!B || B.phase < 4 || this.enemies.some(e => !e.dead && e.T.boss)) return;
    const lvl = B.lvl, P = this.player;
    this.bossState = null;
    Hud.banner('THE ENGINE FALLS', '+' + 20 * lvl + ' SHARDS', 2.6); AudioEngine.sfx('level');
    P.hp = P.stats.maxHp; this.slowT = 1.2;
    for (let i = 0; i < 20 * lvl; i++) this.pickups.push(new Pickup(P.pos.x + rand(-200, 200), P.pos.y + rand(-200, 200), 'shard', 1));
    for (let i = 0; i < 30; i++) this.pickups.push(new Pickup(P.pos.x + rand(-200, 200), P.pos.y + rand(-200, 200), 'xp', 4));
  }

  // Après chaque boss : nouveau biome (tout ce qui reste au sol est ramassé)
  changeBiome() {
    for (const p of this.pickups) this.collect(p, true);
    this.arena = new Arena(this.arena.biomeIndex + 1);
    this.pickups = []; this.foes = []; this.friendly = []; this.decals = []; this.effects = []; this.motes = [];
    this.player.pos.set(0, 0); this.player.vel.set(0, 0); this.cam.x = 0; this.cam.y = 0;
    Hud.banner('ENTERING ' + this.arena.biome.n.toUpperCase(), 'THE ARENA SHIFTS', 2.2);
    this.fx.burst(0, 0, 40, this.arena.biome.mote.join(), 400, 3, 1, 0.6); AudioEngine.sfx('evolve');
  }

  // Fin de vague : algorithme génétique + neuro-évolution + notifications
  evolveEnemies() {
    const res = this.evolution.evolve();
    this.neuro.evolve();
    if (!res) return;
    Hud.evoNote('Evolution!', 'Generation ' + this.evolution.generation + ' — your swarm is learning...');
    AudioEngine.sfx('evolve');
    if (res.trait) setTimeout(() => Hud.traitNote(res.trait, res.desc), 900);
  }

  collect(p, silent = false) {
    const P = this.player;
    if (p.kind === 'xp') {
      P.xp += p.value;
      while (P.xp >= Upgrades.xpNeed(P.lvl)) { P.xp -= Upgrades.xpNeed(P.lvl); P.lvl++; P.pendingLv++; }
    } else if (p.kind === 'shard') { this.shards += p.value; SaveData.data.shards += p.value; }
    else { P.hp = Math.min(P.stats.maxHp, P.hp + p.value); if (!silent) this.fx.text(P.pos.x, P.pos.y - 28, '+' + p.value, '#4dff9a', 20); }
  }

  gameOver() {
    const P = this.player;
    if (this.state === 'over') return;
    if (P.revives > 0) { P.revives--; P.hp = P.stats.maxHp * 0.5; P.inv = 2; Combat.nova(1.3); Hud.banner('SECOND WIND', '', 1.4); return; }
    this.state = 'over'; P.hp = 0;
    AudioEngine.sfx('hurt'); this.fx.burst(P.pos.x, P.pos.y, 40, '255,60,80', 400, 3, 1, 0.8);
    SaveData.data.best = Math.max(SaveData.data.best, this.waves.n); SaveData.save();
    setTimeout(() => Menu.showGameOver(), 900);
  }

  // ---------------------------------------------------------------- boucle
  frame(dt) {
    dt = Math.min(0.1, dt);
    const t = millis() / 1000;
    if (this.state === 'title') return this.renderTitle();
    if (this.state === 'play') {
      this.timeScale = this.slowT > 0 ? 0.3 : 1;
      if (this.slowT > 0) this.slowT -= dt;
      if (this.hitstop > 0) this.hitstop -= dt; // hit-stop : la simulation se fige un instant
      else {
        this.acc += dt * this.timeScale;
        let n = 0;
        while (this.acc >= DT && n++ < 5) { this.update(); this.acc -= DT; }
        if (n >= 5) this.acc = 0;
      }
    } else if (this.state === 'over') this.updateFx();
    this.render(t);
    Hud.update();
  }

  update() {
    this.tick++; this.runT += DT;
    const P = this.player;
    this.hash.rebuild(this.enemies);
    P.update();
    for (const e of this.enemies) if (!e.dead) e.tick();
    this.hash.rebuild(this.enemies);
    this.resolveEnemies();
    this.enemies = this.enemies.filter(e => !e.dead);
    this.checkBossDone();
    for (const p of this.foes) p.step(); this.foes = this.foes.filter(p => !p.dead);
    for (const p of this.friendly) p.step(); this.friendly = this.friendly.filter(p => !p.dead);
    for (const p of this.pickups) p.update(); this.pickups = this.pickups.filter(p => !p.dead);
    for (const d of this.drones) d.update();
    this.updateFx();
    this.comboT -= DT; if (this.comboT <= 0) this.combo = 0;
    this.adapt.update();
    this.waves.update();
    if (P.pendingLv > 0 && this.state === 'play' && !P.req) { P.pendingLv--; Upgrades.show(); }
    Input.pressed.clear();
  }

  updateFx() {
    for (const e of this.effects) e.update(); this.effects = this.effects.filter(e => !e.dead);
    for (const p of this.particles) p.update(); this.particles = this.particles.filter(p => !p.dead);
    for (const x of this.texts) x.update(); this.texts = this.texts.filter(x => !x.dead);
    for (const d of this.decals) d.t -= DT; if (this.decals.length && this.decals[0].t <= 0) this.decals = this.decals.filter(d => d.t > 0);
    if (this.motes.length < 70) this.motes.push(new Mote(this.cam.x + rand(-width / 2, width / 2), this.cam.y + rand(-height / 2, height / 2)));
    for (const m of this.motes) m.update();
    this.shakeV *= Math.exp(-10 * DT); this.hurtFlash -= DT;
  }

  // Séparation physique des ennemis (personne ne se chevauche) + collisions avec le décor
  resolveEnemies() {
    const S = this.player.stats;
    for (const e of this.enemies) {
      if (e.dead) continue;
      for (const o of this.hash.query(e.pos.x, e.pos.y, e.r + 32)) {
        if (o.id <= e.id || o.spawnT > 0 || o.type === 'segment' || e.type === 'segment') continue;
        const dx = o.pos.x - e.pos.x, dy = o.pos.y - e.pos.y, m = e.r + o.r, d2 = dx * dx + dy * dy;
        if (d2 >= m * m || d2 < 1e-4) continue;
        const d = Math.sqrt(d2), nx = dx / d, ny = dy / d, pen = m - d, me = e.T.mass, mo = o.T.mass, ro = me / (me + mo);
        e.pos.x -= nx * pen * (1 - ro); e.pos.y -= ny * pen * (1 - ro); o.pos.x += nx * pen * ro; o.pos.y += ny * pen * ro;
        if (S.impact) for (const [a, b] of [[e, o], [o, e]]) {
          if (a.kbT > 0 && a.impCd <= 0 && a.vel.mag() > 4.3) { a.impCd = 0.3; Combat.hitEnemy(b, 9, Math.atan2(b.pos.y - a.pos.y, b.pos.x - a.pos.x), 220, { silent: true, noStop: true, noCrit: true }); this.fx.burst(b.pos.x, b.pos.y, 6, '255,200,120', 200, 2, 0); }
        }
      }
      if (e.type !== 'segment') this.arena.collide(e);
    }
  }

  // ---------------------------------------------------------------- rendu
  buildVignette() {
    const c = document.createElement('canvas'); c.width = width; c.height = height;
    const g = c.getContext('2d'), gr = g.createRadialGradient(width / 2, height / 2, Math.min(width, height) * 0.25, width / 2, height / 2, Math.max(width, height) * 0.75);
    gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(2,1,8,.85)'); g.fillStyle = gr; g.fillRect(0, 0, width, height);
    this.vign = c;
  }

  render(t) {
    const ctx = drawingContext, P = this.player, A = this.arena, pd = pixelDensity();
    ctx.setTransform(pd, 0, 0, pd, 0, 0);
    ctx.fillStyle = '#05040a'; ctx.fillRect(0, 0, width, height);
    // caméra : suit le joueur avec une petite avance vers la souris, reste dans la carte
    const lx = (Input.mouse.x - width / 2) * 0.12, ly = (Input.mouse.y - height / 2) * 0.12;
    this.cam.x = lerpv(this.cam.x, P.pos.x + lx, 0.12); this.cam.y = lerpv(this.cam.y, P.pos.y + ly, 0.12);
    const mxc = Math.max(0, HALF - width / 2), myc = Math.max(0, HALF - height / 2);
    this.cam.x = clampv(this.cam.x, -mxc, mxc); this.cam.y = clampv(this.cam.y, -myc, myc);
    Input.updateWorldMouse(this.cam);
    const sx = (Math.random() - 0.5) * this.shakeV * 2, sy = (Math.random() - 0.5) * this.shakeV * 2;
    ctx.translate(Math.round(width / 2 - this.cam.x + sx), Math.round(height / 2 - this.cam.y + sy));
    const vx0 = this.cam.x - width / 2 - 20, vy0 = this.cam.y - height / 2 - 20, vw = width + 40, vh = height + 40;
    const vis = (x, y, m = 80) => x > vx0 - m && x < vx0 + vw + m && y > vy0 - m && y < vy0 + vh + m;
    // fond pré-rendu (on ne copie que la partie visible)
    const bx = clampv(vx0 + HALF, 0, HALF * 2), by = clampv(vy0 + HALF, 0, HALF * 2), bw = Math.min(vw, HALF * 2 - bx), bh = Math.min(vh, HALF * 2 - by);
    if (bw > 0 && bh > 0) ctx.drawImage(A.bg, bx, by, bw, bh, bx - HALF, by - HALF, bw, bh);
    A.patrolPath.show(ctx, Vehicle.debug);
    ctx.globalCompositeOperation = 'lighter';
    for (const h of A.hazards) if (vis(h.pos.x, h.pos.y, h.r + 60)) h.showGlow(ctx, t);
    Glow.draw(ctx, P.pos.x, P.pos.y, 170, [95, 180, 255], 0.1);
    Glow.draw(ctx, 0, 0, 260, A.biome.amb, 0.18 + Math.sin(t * 1.5) * 0.05);
    for (const e of this.effects) if (e.kind === 'portal') e.show(ctx);
    ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
    for (const d of this.decals) { if (!vis(d.x, d.y)) continue; ctx.fillStyle = `rgba(${d.col},${Math.min(0.2, d.t * 0.03)})`; ctx.beginPath(); ctx.ellipse(d.x, d.y, d.r, d.r * 0.6, d.a, 0, TAU); ctx.fill(); }
    ctx.globalCompositeOperation = 'lighter';
    for (const o of this.pickups) if (vis(o.pos.x, o.pos.y)) o.showGlow(ctx);
    ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
    for (const o of this.pickups) if (vis(o.pos.x, o.pos.y)) o.show(ctx);
    for (const e of this.enemies) if (vis(e.pos.x, e.pos.y, 450)) e.showTelegraph(ctx);
    // ombres au sol
    ctx.fillStyle = 'rgba(0,0,0,.45)'; ctx.beginPath();
    for (const e of this.enemies) { if (!vis(e.pos.x, e.pos.y) || e.type === 'segment') continue; ctx.moveTo(e.pos.x + e.r * 1.3, e.pos.y + e.r * 0.55); ctx.ellipse(e.pos.x, e.pos.y + e.r * 0.55, e.r * 1.3, e.r * 0.5, 0, 0, TAU); }
    ctx.moveTo(P.pos.x + 14, P.pos.y + 5); ctx.ellipse(P.pos.x, P.pos.y + 5, 14, 5, 0, 0, TAU); ctx.fill();
    for (const e of this.effects) if (e.kind === 'ghost') e.show(ctx);
    // corps des serpents d'abord (sous les autres), puis tri par Y pour la profondeur
    for (const e of this.enemies) if (e.type === 'segment' && vis(e.pos.x, e.pos.y)) e.show(ctx, t);
    const list = [];
    for (const e of this.enemies) if (e.type !== 'segment' && vis(e.pos.x, e.pos.y)) list.push(e);
    for (const o of A.obstacles) if (vis(o.pos.x, o.pos.y, 200)) list.push(o);
    for (const p of A.pods) if (!p.dead && vis(p.pos.x, p.pos.y)) list.push(p);
    list.push(P);
    list.sort((a, b) => a.pos.y - b.pos.y);
    for (const o of list) o.show(ctx, t);
    for (const d of this.drones) d.show(ctx);
    // projectiles, effets et particules (lumière additive)
    ctx.globalCompositeOperation = 'lighter';
    for (const p of this.foes) p.show(ctx);
    for (const p of this.friendly) p.show(ctx);
    ctx.globalAlpha = 1;
    for (const e of this.effects) if (e.kind !== 'portal' && e.kind !== 'ghost') e.show(ctx);
    for (const p of this.particles) p.show(ctx);
    for (const m of this.motes) m.show(ctx);
    ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
    for (const x of this.texts) x.show(ctx);
    if (Vehicle.debug) { for (const e of this.enemies) if (vis(e.pos.x, e.pos.y)) e.drawDebug(ctx); for (const d of this.drones) d.drawDebug(ctx); }
    // réticule de visée
    const m = Input.mouse;
    ctx.strokeStyle = 'rgba(95,225,255,.6)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(m.wx, m.wy, 9, 0, TAU);
    ctx.moveTo(m.wx - 15, m.wy); ctx.lineTo(m.wx - 5, m.wy); ctx.moveTo(m.wx + 5, m.wy); ctx.lineTo(m.wx + 15, m.wy); ctx.stroke();
    ctx.setTransform(pd, 0, 0, pd, 0, 0);
    ctx.drawImage(this.vign, 0, 0, width, height);
    if (this.slowT > 0) { ctx.fillStyle = `rgba(60,160,255,${Math.min(0.14, this.slowT * 0.3)})`; ctx.fillRect(0, 0, width, height); }
  }

  // Écran titre : une nuée de boids qui fuit la souris
  renderTitle() {
    const ctx = drawingContext, pd = pixelDensity();
    ctx.setTransform(pd, 0, 0, pd, 0, 0);
    ctx.fillStyle = '#05040a'; ctx.fillRect(0, 0, width, height);
    const mouse = createVector(Input.mouse.x, Input.mouse.y);
    ctx.globalCompositeOperation = 'lighter';
    for (const b of this.titleBoids) {
      const nb = this.titleBoids.filter(o => Math.abs(o.pos.x - b.pos.x) < 70 && Math.abs(o.pos.y - b.pos.y) < 70);
      b.applyForce(b.separation(nb, 18).mult(1.6));
      b.applyForce(b.alignment(nb, 70));
      b.applyForce(b.cohesion(nb, 70).mult(0.8));
      if (b.pos.dist(mouse) < 150) b.applyForce(b.flee(mouse).mult(3));
      b.update();
      b.pos.x = (b.pos.x + width) % width; b.pos.y = (b.pos.y + height) % height; // ré-apparition de l'autre côté
      Glow.draw(ctx, b.pos.x, b.pos.y, 10, b.c, 0.8);
    }
    ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
  }
}
