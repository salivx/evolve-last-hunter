// =====================================================================
// Player.js — le chasseur, contrôlé au clavier / à la souris / à la main.
// Le déplacement utilise AUSSI la formule de Reynolds :
//     vitesse souhaitée = direction des touches × vitesse max
//     force = vitesse souhaitée − vitesse actuelle  (limitée = accélération)
// ce qui donne une accélération et un freinage doux mais réactifs.
// =====================================================================
class Player extends Vehicle {
  constructor(weapon, meta) {
    super(0, 0, { r: 14, maxSpeed: 4.4, maxForce: 0.95 });
    this.weapon = weapon;
    // Statistiques modifiées par les améliorations
    const r = k => meta[k] || 0;
    this.stats = {
      dmg: 1 + 0.06 * r('edge'), atkSpd: 1, crit: 0.08 + 0.03 * r('luck'), critMult: 2, range: 1,
      dashMul: 1, dashCdMul: 1, qCdMul: 1, magnet: 110 * (1 + 0.2 * r('magnet')), maxHp: 100 + 12 * r('vit'),
      speed: 4.4 * (1 + 0.04 * r('swift')) * WEAPONS[weapon].spd,
      chain: 0, retort: false, drones: 0, vamp: 0, impact: false, reaper: false, chrono: false, taken: {},
    };
    this.hp = this.stats.maxHp;
    this.en = 100; this.ult = 0; this.revives = r('revive');
    this.aim = 0; this.face = 0;
    this.atkCd = 0; this.step = 0; this.comboReset = 0; this.swingT = 0; this.charge = 0;
    this.dashT = 0; this.dashAge = 0; this.dashCd = 0; this.dashDir = createVector(1, 0); this.postDash = 0; this.perfect = false;
    this.inv = 0; this.qCd = 0; this.req = null; this.critNext = false; this.ice = 0;
    this.lvl = 1; this.xp = 0; this.pendingLv = 0;
    this.trail = []; this.walk = 0;
  }

  update() {
    const S = this.stats, I = Input;
    this.atkCd -= DT; this.comboReset -= DT; this.swingT -= DT; this.inv -= DT; this.dashCd -= DT; this.qCd -= DT; this.postDash -= DT; this.ice -= DT;
    if (this.comboReset <= 0) this.step = 0;
    this.en = Math.min(100, this.en + 13 * DT);
    if (this.req) return Combat.updateRequiem();

    this.updateAim();
    const dir = I.moveDir();

    if (this.dashT > 0) {
      // pendant le dash : vitesse constante, invulnérable
      this.dashT -= DT; this.dashAge += DT;
      if (Math.random() < 0.9) game.fx.add(new Effect('ghost', this.pos.x, this.pos.y, { max: 0.25 }));
      if (this.dashT <= 0) { this.vel.mult(0.3); this.postDash = 0.22; if (S.chain) Combat.chainLightning(); }
    } else {
      // STEERING : vitesse souhaitée − vitesse actuelle, limitée par l'accélération
      const maxS = S.speed * (this.charge > 0 ? 0.45 : 1) * (this.swingT > 0 ? 0.75 : 1) * (this.ice > 0 ? 0.6 : 1);
      const desired = p5.Vector.mult(dir, maxS);
      const steer = p5.Vector.sub(desired, this.vel).limit(dir.mag() > 0 ? 0.95 : 0.72);
      this.vel.add(steer);
    }
    this.pos.add(this.vel);
    game.arena.collide(this);

    // zones dangereuses
    for (const h of game.arena.hazards) {
      if (this.dashT > 0 || !h.contains(this, 8)) continue;
      if (game.arena.biome.haz === 'ice') { this.ice = 0.15; continue; }
      this.hp -= 18 * DT;
      if (Math.random() < 0.2) game.fx.particle(this.pos.x, this.pos.y, rand(-0.5, 0.5), -1.2, 0.4, 3, '255,140,40', 1);
      if (this.hp <= 0) game.gameOver();
    }
    this.walk += this.vel.mag() * 0.05;
    this.handleActions(dir);
    this.trail.unshift({ x: this.pos.x, y: this.pos.y - 14 });
    if (this.trail.length > 12) this.trail.pop();
  }

  // Visée : souris (ou main), avec aide à la visée vers l'ennemi le plus pertinent
  updateAim() {
    const I = Input;
    let ma = Math.atan2(I.mouse.wy - this.pos.y, I.mouse.wx - this.pos.x);
    if (HandControl.active && HandControl.aim !== null) ma = HandControl.aim;
    const kbAtk = I.keys.j || I.keys.k || I.keys.enter || I.keys.x || I.keys.c;
    if (I.autoAim) {
      let best = null, bs = 1e9;
      const free = kbAtk || I.mouseIdle > 1.2;
      for (const e of game.hash.query(this.pos.x, this.pos.y, 300)) {
        if (e.spawnT > 0) continue;
        const d = this.pos.dist(e.pos);
        if (d > 300) continue;
        const off = Math.abs(angDiff(Math.atan2(e.pos.y - this.pos.y, e.pos.x - this.pos.x), ma));
        if (!free && (off > 1.1 || d > 170)) continue;
        const sc = d + (free ? 0 : off * 120);
        if (sc < bs) { bs = sc; best = e; }
      }
      if (best) ma = Math.atan2(best.pos.y - this.pos.y, best.pos.x - this.pos.x);
      else if (kbAtk && this.vel.mag() > 0.7) ma = this.vel.heading();
    }
    this.aim += angDiff(ma, this.aim) * 0.5;
    this.face = this.aim;
  }

  handleActions(dir) {
    const I = Input, S = this.stats;
    if ((I.pressed.has(' ') || I.pressed.has('l') || I.pressed.has('shift') || I.pressed.has('z')) && this.dashCd <= 0) {
      const d = dir.mag() > 0 ? dir.copy() : p5.Vector.fromAngle(this.aim);
      this.dashDir = d; this.dashT = 0.17 * Math.sqrt(S.dashMul);
      this.vel = p5.Vector.mult(d, 15.3 * Math.sqrt(S.dashMul));
      this.dashCd = 0.8 * S.dashCdMul; this.dashAge = 0; this.perfect = false; this.charge = 0;
      AudioEngine.sfx('dash'); game.fx.burst(this.pos.x, this.pos.y, 8, '120,220,255', 160, 2, 0, 0.3);
      game.adapt.use('dash');
    }
    const chargeHeld = I.mouse.r || I.keys.k || I.keys.c;
    if (chargeHeld && this.dashT <= 0 && this.atkCd <= 0) {
      this.charge = Math.min(1.1, this.charge + DT);
      if (this.charge > 0.25 && Math.random() < 0.5) { const a = rand(0, TAU); game.fx.particle(this.pos.x + Math.cos(a) * 60, this.pos.y + Math.sin(a) * 60, -Math.cos(a) * 3.3, -Math.sin(a) * 3.3, 0.25, 2, WEAPONS[this.weapon].col, 0, 0); }
    } else if (this.charge > 0) {
      if (this.charge > 0.2) Combat.spin(Math.min(1, this.charge));
      this.charge = 0;
    }
    const attack = I.pressed.has('lmb') || I.mouse.l || I.keys.j || I.keys.enter || I.keys.x || HandControl.pinch;
    if (attack && this.atkCd <= 0 && this.charge <= 0 && this.dashT <= 0) Combat.attack();
    if (I.pressed.has('q') || I.pressed.has('u')) {
      const cost = 30 * S.qCdMul;
      if (this.qCd <= 0 && this.en >= cost) { this.en -= cost; this.qCd = 5 * S.qCdMul; Combat.nova(); game.adapt.use('nova'); }
      else game.fx.text(this.pos.x, this.pos.y - 30, 'NOT READY', '#8f8ab8', 16);
    }
    if (I.pressed.has('e') || I.pressed.has('i')) {
      if (this.ult >= 100) Combat.startRequiem();
      else game.fx.text(this.pos.x, this.pos.y - 30, 'REQUIEM ' + Math.floor(this.ult) + '%', '#ffb347', 16);
    }
  }

  // ------------------------------------------------------------------ dessin
  show(ctx, t) {
    const x = this.pos.x, y = this.pos.y, a = this.aim;
    if (this.inv > 0 && Math.floor(t * 20) % 2 && !this.dashT) ctx.globalAlpha = 0.5;
    // écharpe rouge (suit les positions passées)
    if (this.trail.length > 2) {
      ctx.lineCap = 'round';
      for (let i = this.trail.length - 1; i > 0; i--) {
        const p0 = this.trail[i], p1 = this.trail[i - 1], w = 8 * (1 - i / this.trail.length) + 2, wob = Math.sin(t * 12 + i) * 2;
        ctx.strokeStyle = i % 2 ? '#c01530' : '#e3263f'; ctx.lineWidth = w;
        ctx.beginPath(); ctx.moveTo(p0.x + wob, p0.y + i * 1.2); ctx.lineTo(p1.x, p1.y + (i - 1) * 1.2); ctx.stroke();
      }
    }
    const st = Math.sin(this.walk * 2) * 4;
    ctx.fillStyle = '#0d0b1a'; ctx.beginPath(); ctx.ellipse(x - 5, y + 2 + st * 0.5, 4, 6, 0, 0, TAU); ctx.ellipse(x + 5, y + 2 - st * 0.5, 4, 6, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#1b1838'; ctx.beginPath(); ctx.moveTo(x - 12, y + 2); ctx.quadraticCurveTo(x - 14, y - 18, x, y - 22); ctx.quadraticCurveTo(x + 14, y - 18, x + 12, y + 2); ctx.quadraticCurveTo(x, y + 8, x - 12, y + 2); ctx.fill();
    ctx.strokeStyle = '#4a3cff'; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.fillStyle = '#e3263f'; ctx.beginPath(); ctx.ellipse(x, y - 19, 10, 4, 0, 0, TAU); ctx.fill();
    const hx = x + Math.cos(a) * 1.5, hy = y - 28;
    ctx.fillStyle = '#e8c7a8'; ctx.beginPath(); ctx.arc(hx, hy, 7, 0, TAU); ctx.fill();
    ctx.fillStyle = '#120e22'; ctx.beginPath(); ctx.arc(hx, hy - 2, 7.5, Math.PI * 0.95, Math.PI * 2.05);
    for (let k = 0; k < 5; k++) { const ang = Math.PI + k * 0.8; ctx.lineTo(hx + Math.cos(ang) * 11, hy - 2 + Math.sin(ang) * 9); }
    ctx.fill();
    this.showWeapon(ctx, x, y, a);
    if (this.charge > 0) {
      const c = Math.min(1, this.charge / 1.1);
      ctx.strokeStyle = `rgba(${WEAPONS[this.weapon].col},${0.4 + c * 0.5})`; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(x, y - 8, 30, -Math.PI / 2, -Math.PI / 2 + TAU * c); ctx.stroke();
      if (c >= 0.9) Glow.draw(ctx, x, y - 8, 60, [170, 140, 255], 0.4);
    }
    ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
  }

  showWeapon(ctx, x, y, a) {
    const wp = this.weapon, wc = WEAPONS[wp].gc, bx = x + Math.cos(a) * 10, by = y - 12 + Math.sin(a) * 6;
    ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
    if (wp === 'bow') {
      const ox = x + Math.cos(a) * 6, oy = y - 12 + Math.sin(a) * 6, r0 = a - 1.1, r1 = a + 1.1, pull = this.charge > 0 ? Math.min(1, this.charge) * 10 : 0;
      ctx.strokeStyle = 'rgba(120,255,200,.35)'; ctx.lineWidth = 7; ctx.beginPath(); ctx.arc(ox, oy, 20, r0, r1); ctx.stroke();
      ctx.strokeStyle = '#e0fff4'; ctx.lineWidth = 2.5; ctx.stroke();
      ctx.strokeStyle = 'rgba(200,255,230,.7)'; ctx.lineWidth = 1; ctx.beginPath();
      ctx.moveTo(ox + Math.cos(r0) * 20, oy + Math.sin(r0) * 20); ctx.lineTo(ox + Math.cos(a) * (6 - pull), oy + Math.sin(a) * (6 - pull)); ctx.lineTo(ox + Math.cos(r1) * 20, oy + Math.sin(r1) * 20); ctx.stroke();
      Glow.draw(ctx, ox + Math.cos(a) * 20, oy + Math.sin(a) * 20, 14 + pull, wc, 0.6);
    } else if (wp === 'scythe') {
      const ex = bx + Math.cos(a) * 44, ey = by + Math.sin(a) * 44, px = -Math.sin(a), py = Math.cos(a), cx = ex + px * 16, cy = ey + py * 16, st = Math.atan2(ey - cy, ex - cx);
      ctx.strokeStyle = '#cfc6f5'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(bx - Math.cos(a) * 12, by - Math.sin(a) * 12); ctx.lineTo(ex, ey); ctx.stroke();
      ctx.strokeStyle = 'rgba(200,110,255,.45)'; ctx.lineWidth = 10; ctx.beginPath(); ctx.arc(cx, cy, 16, st, st + 2.6); ctx.stroke();
      ctx.strokeStyle = '#f1dcff'; ctx.lineWidth = 2.5; ctx.stroke(); Glow.draw(ctx, cx, cy, 24, wc, 0.5);
    } else if (wp === 'great') {
      const ex = bx + Math.cos(a) * 54, ey = by + Math.sin(a) * 54;
      ctx.strokeStyle = 'rgba(255,170,80,.35)'; ctx.lineWidth = 15; ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(ex, ey); ctx.stroke();
      ctx.strokeStyle = '#ffe9cc'; ctx.lineWidth = 6; ctx.stroke();
      ctx.strokeStyle = '#5a3a20'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(bx - Math.sin(a) * 8, by + Math.cos(a) * 8); ctx.lineTo(bx + Math.sin(a) * 8, by - Math.cos(a) * 8); ctx.stroke();
      Glow.draw(ctx, ex, ey, 20, wc, 0.6);
    } else {
      const ex = bx + Math.cos(a) * 36, ey = by + Math.sin(a) * 36, a2 = a + 0.55, b2x = x + Math.cos(a2) * 8, b2y = y - 10 + Math.sin(a2) * 6;
      ctx.strokeStyle = 'rgba(80,200,255,.35)'; ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(ex, ey); ctx.moveTo(b2x, b2y); ctx.lineTo(b2x + Math.cos(a2) * 24, b2y + Math.sin(a2) * 24); ctx.stroke();
      ctx.strokeStyle = '#dff8ff'; ctx.lineWidth = 2.5; ctx.stroke(); Glow.draw(ctx, ex, ey, 16, wc, 0.6);
    }
    ctx.globalAlpha = 1;
  }
}
