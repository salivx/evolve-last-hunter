// =====================================================================
// Combat.js — toutes les actions de combat MANUEL du joueur et la
// résolution des coups (dégâts, critiques, recul, étourdissement, hit-stop,
// tremblement d'écran, particules, nombres de dégâts).
// Les reculs sont exprimés en px/s puis convertis en px/frame (÷ 60).
// =====================================================================
class Combat {
  // ---------------------------------------------------------------- attaques
  static attack() {
    const P = game.player, S = P.stats, wp = P.weapon, st = P.step, ds = P.postDash > 0;
    if (ds) game.adapt.use('dash');
    if (wp === 'bow') return Combat.shoot(st, ds);
    let [arc, range, dmg, kb, lunge, cd, w] = MELEE[wp][st];
    range *= S.range;
    if (ds) { arc = Math.max(arc, 3.3); range *= 1.12; dmg *= 1.7; kb = Math.abs(kb) + 150; game.fx.text(P.pos.x, P.pos.y - 30, 'DASH STRIKE', '#a8f0ff', 18); }
    P.atkCd = cd / S.atkSpd; P.step = (st + 1) % 3; P.comboReset = wp === 'great' ? 1 : 0.75; P.swingT = 0.2;
    P.vel.add(p5.Vector.fromAngle(P.aim).mult(lunge / 60));
    game.fx.add(new Effect('slash', P.pos.x, P.pos.y, { ang: P.aim, arc, range, max: wp === 'great' ? 0.26 : 0.2, col: WEAPONS[wp].col, dir: st === 1 ? -1 : 1, w, follow: true }));
    const h = Combat.slashHits(P.pos.x, P.pos.y, P.aim, arc, range, dmg, kb, { heavy: st === 2 || wp === 'great' });
    if (wp === 'great' && h) { game.hitstop = Math.max(game.hitstop, 0.075); game.shake(5); }
    AudioEngine.sfx(st === 2 || wp === 'great' ? 'heavy' : 'slash');
    if (h) AudioEngine.sfx('hit');
    if (st === 2 && S.reaper) Combat.reaperWave();
  }

  // Arc à plasma : tir simple, finisher en éventail, tirs perçants après un dash
  static shoot(st, ds) {
    const P = game.player, S = P.stats, n = st === 2 ? 3 : 1, dmg = ds ? 22 : 12;
    for (let i = 0; i < n; i++) {
      const a = P.aim + (i - (n - 1) / 2) * 0.13;
      game.friendly.push(new PlayerBolt(P.pos.x + Math.cos(a) * 14, P.pos.y - 8 + Math.sin(a) * 14, Math.cos(a) * 16.3, Math.sin(a) * 16.3, { r: 6, life: 0.7 * S.range, dmg, pierce: ds ? 4 : 1, col: '120,255,200', gc: [120, 255, 200], kind: 'arrow' }));
    }
    if (ds) game.fx.text(P.pos.x, P.pos.y - 30, 'PIERCING VOLLEY', '#a8ffe0', 18);
    P.atkCd = (st === 2 ? 0.32 : 0.16) / S.atkSpd; P.step = (st + 1) % 3; P.comboReset = 0.6; P.swingT = 0.06;
    P.vel.sub(p5.Vector.fromAngle(P.aim).mult(0.8));
    game.fx.burst(P.pos.x + Math.cos(P.aim) * 20, P.pos.y - 8 + Math.sin(P.aim) * 20, 4, '160,255,210', 200, 2, 0, 0.15);
    AudioEngine.sfx('shoot2');
    if (st === 2 && S.reaper) Combat.reaperWave();
  }

  static reaperWave() {
    const P = game.player;
    game.friendly.push(new PlayerBolt(P.pos.x, P.pos.y, Math.cos(P.aim) * 10.3, Math.sin(P.aim) * 10.3, { r: 26, life: 0.8, dmg: 18, pierce: 99, kind: 'wave' }));
  }

  // Attaque chargée (clic droit / C maintenu)
  static spin(c) {
    const P = game.player, S = P.stats, wp = P.weapon;
    game.adapt.use('spin');
    if (wp === 'bow') {
      game.friendly.push(new PlayerBolt(P.pos.x, P.pos.y - 8, Math.cos(P.aim) * 21.7, Math.sin(P.aim) * 21.7, { r: 11 + c * 6, life: 1, dmg: 30 + c * 75, pierce: 99, col: '160,255,220', gc: [140, 255, 210], kind: 'arrow', big: true }));
      P.vel.sub(p5.Vector.fromAngle(P.aim).mult(4.3)); P.atkCd = 0.3; game.shake(4 + c * 5); AudioEngine.sfx('heavy');
      game.fx.ring(P.pos.x, P.pos.y, 10, 70, 0.25, '140,255,210', 4);
      return;
    }
    const k = SPIN[wp], range = (k[0] + c * k[1]) * S.range, dmg = k[2] + c * k[3], kb = k[4] + c * k[5], col = WEAPONS[wp].col;
    game.fx.add(new Effect('slash', P.pos.x, P.pos.y, { ang: P.aim, arc: TAU, range, max: 0.3, col, dir: 1, w: wp === 'great' ? 2.4 : 1.8, follow: true }));
    game.fx.ring(P.pos.x, P.pos.y, 20, range, 0.3, col, 5);
    Combat.slashHits(P.pos.x, P.pos.y, P.aim, TAU, range, dmg, kb, { heavy: true });
    if (wp === 'scythe') for (const e of game.hash.query(P.pos.x, P.pos.y, range + 40)) if (!e.T.boss) e.stun = Math.max(e.stun, 0.6);
    P.atkCd = 0.35; game.hitstop = Math.max(game.hitstop, 0.06); game.shake((wp === 'great' ? 9 : 6) + c * 6);
    AudioEngine.sfx('heavy'); AudioEngine.sfx('hit');
  }

  // Onde de choc (Q)
  static nova(scale = 1) {
    const P = game.player, R = 230 * scale;
    game.fx.ring(P.pos.x, P.pos.y, 20, R, 0.35, '95,225,255', 8); game.fx.ring(P.pos.x, P.pos.y, 10, R * 0.7, 0.45, '200,160,255', 3);
    for (const e of game.hash.query(P.pos.x, P.pos.y, R + 30)) {
      if (e.pos.dist(P.pos) < R + e.r) {
        Combat.hitEnemy(e, 24 * scale, Math.atan2(e.pos.y - P.pos.y, e.pos.x - P.pos.x), 700 * scale, { heavy: true, noStop: true });
        if (!e.T.boss) e.stun = Math.max(e.stun, 0.7);
        if (P.stats.chrono) e.slowT = 3;
      }
    }
    for (const p of game.foes) if (p.pos.dist(P.pos) < R) p.dead = true;
    game.fx.burst(P.pos.x, P.pos.y, 30, '95,225,255', 500, 2.5, 0, 0.4);
    game.shake(9); AudioEngine.sfx('nova'); game.hitstop = Math.max(game.hitstop, 0.05);
  }

  // Éclair en chaîne à la fin d'un dash (amélioration Storm Dash)
  static chainLightning() {
    const P = game.player, hit = new Set(), n = 3 + P.stats.chain;
    let from = { x: P.pos.x, y: P.pos.y };
    for (let i = 0; i < n; i++) {
      let best = null, bd = 1e9;
      for (const e of game.hash.query(from.x, from.y, 260)) {
        if (hit.has(e) || e.spawnT > 0) continue;
        const d = Math.hypot(e.pos.x - from.x, e.pos.y - from.y);
        if (d < bd && d < (i ? 200 : 260)) { bd = d; best = e; }
      }
      if (!best) break;
      hit.add(best);
      game.fx.add(new Effect('bolt', 0, 0, { pts: Effect.jag(from.x, from.y, best.pos.x, best.pos.y), max: 0.22 }));
      Combat.hitEnemy(best, 14, Math.atan2(best.pos.y - from.y, best.pos.x - from.x), 120, { noStop: true });
      from = { x: best.pos.x, y: best.pos.y };
    }
    if (hit.size) AudioEngine.sfx('zap');
  }

  // Ultime (E) : téléportations en chaîne sur les ennemis proches
  static startRequiem() {
    const P = game.player;
    const list = game.enemies.filter(e => !e.dead && e.spawnT <= 0 && !e.T.noCount && e.pos.dist(P.pos) < 650).sort((a, b) => a.pos.dist(P.pos) - b.pos.dist(P.pos)).slice(0, 14);
    if (!list.length) return;
    P.ult = 0; P.req = { list, i: 0, t: 0 }; game.slowT = 0.2;
    Hud.banner('REQUIEM', '', 0.9); AudioEngine.sfx('perfect');
  }

  static updateRequiem() {
    const P = game.player, R = P.req;
    R.t -= DT;
    if (R.t > 0) return;
    while (R.i < R.list.length && R.list[R.i].dead) R.i++;
    if (R.i >= R.list.length) { P.req = null; P.inv = 0.5; Combat.nova(0.8); return; }
    const e = R.list[R.i++], a = Math.atan2(e.pos.y - P.pos.y, e.pos.x - P.pos.x), ox = P.pos.x, oy = P.pos.y;
    P.pos.set(e.pos.x + Math.cos(a) * (e.r + 18), e.pos.y + Math.sin(a) * (e.r + 18));
    P.aim = a + Math.PI;
    game.fx.add(new Effect('bolt', 0, 0, { pts: [[ox, oy], [P.pos.x, P.pos.y]], max: 0.3, col: '255,200,90', w: 3 }));
    game.fx.add(new Effect('ghost', ox, oy, { max: 0.3 }));
    game.fx.add(new Effect('slash', e.pos.x, e.pos.y, { ang: a, arc: TAU * 0.6, range: 70, max: 0.2, col: '255,200,90', dir: R.i % 2 ? 1 : -1, w: 1.6 }));
    Combat.hitEnemy(e, 62, a, 300, { heavy: true, noStop: true });
    AudioEngine.sfx('slash'); game.shake(3); R.t = 0.065;
  }

  // ---------------------------------------------------------------- résolution
  // Touche tout ce qui est dans l'arc (ennemis, cocons) ; renvoie les tirs ennemis (parade)
  static slashHits(x, y, ang, arc, range, dmg, kb, o) {
    let hit = 0;
    for (const e of game.hash.query(x, y, range + 40)) {
      const dx = e.pos.x - x, dy = e.pos.y - y, d = Math.hypot(dx, dy);
      if (d > range + e.r) continue;
      if (arc < TAU && d > e.r + 20 && Math.abs(angDiff(Math.atan2(dy, dx), ang)) > arc / 2 + Math.atan2(e.r, d)) { if (e.evading > 0) e.fit.dodge++; continue; }
      Combat.hitEnemy(e, dmg, Math.atan2(dy, dx), kb, o); hit++;
    }
    for (const p of game.arena.pods) {
      if (p.dead) continue;
      const d = p.pos.dist(createVector(x, y));
      if (d < range + p.r && (arc >= TAU || Math.abs(angDiff(Math.atan2(p.pos.y - y, p.pos.x - x), ang)) < arc / 2 + 0.3)) p.hit(dmg * game.player.stats.dmg);
    }
    for (const p of game.foes) {
      const dx = p.pos.x - x, dy = p.pos.y - y;
      if (Math.hypot(dx, dy) < range + 10 && (arc >= TAU || Math.abs(angDiff(Math.atan2(dy, dx), ang)) < arc / 2 + 0.2)) {
        p.dead = true; // PARADE : le projectile est renvoyé
        game.friendly.push(new PlayerBolt(p.pos.x, p.pos.y, Math.cos(ang) * 12.7, Math.sin(ang) * 12.7, { r: 8, life: 1.4, dmg: 26, pierce: 2 }));
        game.fx.text(p.pos.x, p.pos.y - 10, 'REFLECT', '#5fe1ff', 20); AudioEngine.sfx('reflect');
      }
    }
    return hit;
  }

  static hitEnemy(e, dmg, ang, kb, o = {}) {
    if (e.redirect) e = e.redirect(); // un anneau de serpent transmet le coup à la tête
    if (e.dead || e.spawnT > 0) return;
    const P = game.player, S = P.stats, T = e.T;
    let crit = (Math.random() < S.crit || P.critNext || o.crit) && !o.noCrit;
    dmg *= S.dmg;
    if (crit) { dmg *= S.critMult; P.critNext = false; }
    if (T.heavy && e.stun > 0) dmg *= 1.5;
    if (e.exposed > 0) dmg *= 1.5;
    dmg = Math.round(dmg);
    e.hp -= dmg; e.flash = 0.11;
    const kbm = (kb / 60) * (T.boss ? 0.04 : T.heavy ? (o.heavy ? 0.45 : 0.15) : 1);
    e.vel.add(p5.Vector.fromAngle(ang).mult(kbm)); e.kbT = 0.3;
    if (!T.boss && (!T.heavy || o.heavy)) { if (e.state === 'windup') { e.state = 'move'; e.atkCd = rand(0.6, 1); } e.stag = o.heavy ? 0.4 : 0.2; }
    game.fx.text(e.pos.x, e.pos.y - e.r - 6, crit ? dmg + '!' : dmg, crit ? '#ffd34d' : '#ffffff', crit ? 30 : 21);
    for (let i = 0; i < (crit ? 10 : 5); i++) { const a = ang + rand(-0.7, 0.7), s = rand(3.3, 8.7); game.fx.particle(e.pos.x, e.pos.y, Math.cos(a) * s, Math.sin(a) * s, rand(0.15, 0.3), rand(1.5, 3), crit ? '255,220,120' : '170,240,255', 0, 6); }
    for (let i = 0; i < 4; i++) { const a = ang + rand(-1, 1), s = rand(1, 3.3); game.fx.particle(e.pos.x, e.pos.y, Math.cos(a) * s, Math.sin(a) * s, rand(0.3, 0.5), rand(2, 4), e.col.join(), 1, 5); }
    if (!o.silent) { game.combo++; game.comboT = 2.6; game.maxCombo = Math.max(game.maxCombo, game.combo); P.ult = Math.min(100, P.ult + (crit ? 2.6 : 1.3)); }
    if (crit && S.vamp) P.hp = Math.min(S.maxHp, P.hp + S.vamp);
    if (!o.noStop) game.hitstop = Math.max(game.hitstop, crit ? 0.07 : 0.04);
    game.shake(crit ? 4 : 2);
    if (e.hp <= 0) Combat.killEnemy(e, ang);
    return crit;
  }

  static killEnemy(e, ang = 0) {
    if (e.dead) return;
    e.dead = true; game.kills++;
    const c = e.col.join(), big = e.r > 25;
    game.fx.burst(e.pos.x, e.pos.y, big ? 40 : 14, c, big ? 380 : 240, 3, 1, 0.55);
    game.fx.burst(e.pos.x, e.pos.y, 8, '255,255,255', 300, 1.6, 0, 0.25);
    game.fx.ring(e.pos.x, e.pos.y, e.r, e.r * 3.2, 0.3, c, 3);
    game.decals.push({ x: e.pos.x, y: e.pos.y, r: e.r * rand(1.2, 1.8), col: c, t: 12, a: rand(0, TAU) });
    if (game.decals.length > 150) game.decals.shift();
    const n = e.T.xp;
    for (let i = 0; i < Math.min(n, 6); i++) game.pickups.push(new Pickup(e.pos.x + Math.cos(ang) * 4, e.pos.y + Math.sin(ang) * 4, 'xp', Math.ceil(n / Math.min(n, 6))));
    if (e.elite) for (let i = 0; i < 3; i++) game.pickups.push(new Pickup(e.pos.x, e.pos.y, 'shard', 1));
    if (Math.random() < 0.04) game.pickups.push(new Pickup(e.pos.x, e.pos.y, 'hp', 12));
    if (!e.T.boss && e.type !== 'segment') game.evolution.record(e);
    if (e.agent) game.neuro.record(e.agent, Evolution.fitness(e));
    AudioEngine.sfx('death');
  }

  static hurtPlayer(dmg, src, fromX, fromY) {
    const P = game.player;
    if (P.req || game.state !== 'play') return;
    if (P.dashT > 0) { if (!P.perfect && P.dashAge < 0.14) Combat.perfectDodge(); return; } // invulnérable pendant le dash
    if (P.inv > 0) return;
    dmg = Math.round(dmg * Math.min(1.45, 1 + 0.03 * (game.waves.n - 1)));
    P.hp -= dmg; P.inv = 0.7; game.hurtFlash = 0.45; game.combo = 0;
    AudioEngine.sfx('hurt'); game.hitstop = 0.06; game.shake(10);
    P.vel.add(createVector(P.pos.x - fromX, P.pos.y - fromY).setMag(5.3));
    game.fx.text(P.pos.x, P.pos.y - 24, '-' + dmg, '#ff4466', 26);
    game.fx.burst(P.pos.x, P.pos.y, 10, '255,60,80', 260, 2.5, 0);
    if (src && src.fit) {
      src.fit.dmg += dmg; src.fit.hits++;
      if (Math.abs(angDiff(Math.atan2(fromY - P.pos.y, fromX - P.pos.x), P.aim)) > 2.1) src.fit.flank++; // touché dans le dos
    }
    if (P.hp <= 0) game.gameOver();
  }

  // Esquive parfaite : ralenti, prochain coup critique garanti, énergie
  static perfectDodge() {
    const P = game.player;
    P.perfect = true; P.critNext = true; game.slowT = P.stats.chrono ? 1.1 : 0.55; P.en = Math.min(100, P.en + 25);
    game.fx.text(P.pos.x, P.pos.y - 34, 'PERFECT DODGE', '#7fe9ff', 26);
    AudioEngine.sfx('perfect');
    game.fx.ring(P.pos.x, P.pos.y, 10, 120, 0.4, '120,230,255', 4);
    if (P.stats.retort) Combat.nova(0.6);
  }
}
