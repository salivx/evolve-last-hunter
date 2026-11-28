// =====================================================================
// Hud.js — interface de jeu (HTML par-dessus le canvas) : vie, énergie,
// XP, niveau, temps, vague, ennemis, mini-carte, combo, capacités,
// barre du boss, notifications d'évolution.
// =====================================================================
const $ = id => document.getElementById(id);

class Hud {
  static timers = {};

  static buildAbilities() {
    const P = game.player;
    const items = [[WEAPONS[P.weapon].icon, 'X / J', 'atk'], ['dash', 'Z / SPACE', 'dashCd'], ['spiral', 'C / K', 'charge'], ['wave', 'Q', 'qCd'], ['crown', 'E', 'ult']];
    $('abil').innerHTML = items.map(([ic, k, id]) => `<div class="slot"><div class="hex" style="--c1:${id === 'ult' ? '#ffb347' : id === 'qCd' ? '#5fe1ff' : '#8a6bff'}"><div class="in">${ICONS[ic]}<div class="cd" id="cd_${id}"></div><div class="t" id="t_${id}"></div></div></div><div class="key">${k}</div></div>`).join('');
  }

  static banner(t, sub = '', dur = 1.6) {
    const b = $('banner');
    b.innerHTML = t + (sub ? `<small>${sub}</small>` : '');
    b.style.opacity = 1;
    clearTimeout(Hud.timers.banner);
    Hud.timers.banner = setTimeout(() => (b.style.opacity = 0), dur * 1000);
  }

  static evoNote(h, p) {
    $('evoh').textContent = h; $('evop').textContent = p;
    const e = $('evo'); e.classList.add('on');
    clearTimeout(Hud.timers.evo);
    Hud.timers.evo = setTimeout(() => e.classList.remove('on'), 3800);
  }

  static traitNote(n, d) {
    $('trn').textContent = n; $('trd').textContent = d;
    const e = $('trait'); e.classList.add('on');
    clearTimeout(Hud.timers.trait);
    Hud.timers.trait = setTimeout(() => e.classList.remove('on'), 4500);
  }

  static update() {
    const g = game, P = g.player, S = P.stats, W = g.waves;
    $('lv').textContent = P.lvl;
    const need = Upgrades.xpNeed(P.lvl);
    $('xpb').style.width = (P.xp / need) * 100 + '%'; $('xpt').textContent = `XP ${P.xp} / ${need}`;
    $('hpb').style.width = Math.max(0, (P.hp / S.maxHp) * 100) + '%'; $('hpt').textContent = Math.ceil(Math.max(0, P.hp)) + ' / ' + S.maxHp;
    $('enb').style.width = P.en + '%'; $('ulb').style.width = P.ult + '%';
    $('sh').textContent = g.shards; $('kc').textContent = g.kills;
    const m = Math.floor(g.runT / 60), s = Math.floor(g.runT % 60);
    $('ck').textContent = String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0');
    $('wave').textContent = W.active ? (W.isBossWave() ? `→ Wave ${W.n} · BOSS ←` : `→ Wave ${W.n} · ${g.arena.biome.n} ←`) : W.n ? 'Evolving...' : 'Get ready';
    $('ec').textContent = g.countedEnemies() + W.list.length;
    $('gen').textContent = 'Generation ' + g.evolution.generation + (g.neuro.enabled ? ' · Brains ' + g.neuro.generation : '');
    const bb = $('bossbar');
    if (g.bossState) {
      bb.classList.remove('hide'); $('bossn').textContent = g.bossState.name;
      $('bossb').style.width = Math.max(0, (g.bossHp() / g.bossState.maxHp) * 100) + '%';
      $('bossp').textContent = g.bossState.phase >= 4 ? 'PHASE 4 · FRAGMENTS' : 'PHASE ' + g.bossState.phase;
    } else bb.classList.add('hide');
    $('combo').style.opacity = g.combo >= 3 ? 1 : 0; $('cn').textContent = 'x' + g.combo;
    const cd = (id, v, max) => { const e = $('cd_' + id); if (!e) return; e.style.height = clampv(v / max, 0, 1) * 100 + '%'; const t = $('t_' + id); if (t) t.textContent = v > 0.05 && id !== 'ult' ? v.toFixed(1) : ''; };
    cd('dashCd', P.dashCd, 0.8 * S.dashCdMul); cd('qCd', Math.max(P.qCd, 0), 5 * S.qCdMul);
    if ($('cd_charge')) $('cd_charge').style.height = 100 - Math.min(1, P.charge / 1.1) * 100 + '%';
    if ($('cd_ult')) { $('cd_ult').style.height = 100 - P.ult + '%'; $('t_ult').textContent = P.ult >= 100 ? 'READY' : ''; }
    $('hurt').style.boxShadow = `inset 0 0 160px 40px rgba(255,20,50,${Math.max(0, g.hurtFlash) * 0.9 + (P.hp < 30 ? 0.25 + Math.sin(g.runT * 6) * 0.1 : 0)})`;
    Hud.minimap();
  }

  static minimap() {
    const g = game, c = $('mm').getContext('2d'), sz = 160, sc = (sz / 2 / ARENA_R) * 0.95;
    c.clearRect(0, 0, sz, sz); c.save(); c.translate(sz / 2, sz / 2);
    c.strokeStyle = 'rgba(157,92,255,.5)'; c.lineWidth = 1.5; c.beginPath(); c.arc(0, 0, ARENA_R * sc, 0, TAU); c.stroke();
    c.fillStyle = g.arena.biome.haz === 'ice' ? 'rgba(90,190,255,.6)' : 'rgba(255,120,40,.6)';
    for (const h of g.arena.hazards) { c.beginPath(); c.arc(h.pos.x * sc, h.pos.y * sc, h.r * sc, 0, TAU); c.fill(); }
    c.fillStyle = 'rgba(180,140,255,.7)'; for (const o of g.arena.obstacles) c.fillRect(o.pos.x * sc - 1.5, o.pos.y * sc - 1.5, 3, 3);
    c.fillStyle = '#ffc547'; for (const p of g.arena.pods) if (!p.dead) c.fillRect(p.pos.x * sc - 1, p.pos.y * sc - 1, 2.5, 2.5);
    for (const e of g.enemies) {
      if (e.type === 'segment') continue;
      const z = e.T.boss ? 7 : e.type === 'brute' ? 4 : e.elite ? 3.5 : 2.2;
      c.fillStyle = e.T.boss || e.type === 'brute' ? '#ff4fd8' : e.elite || e.type === 'commander' ? '#ffc547' : e.type === 'mite' ? '#78ffdc' : e.type === 'flanker' ? '#5fb0ff' : '#ff3355';
      c.fillRect(e.pos.x * sc - z / 2, e.pos.y * sc - z / 2, z, z);
    }
    c.translate(g.player.pos.x * sc, g.player.pos.y * sc); c.rotate(g.player.aim);
    c.fillStyle = '#5fe1ff'; c.beginPath(); c.moveTo(7, 0); c.lineTo(-5, -5); c.lineTo(-5, 5); c.fill();
    c.restore();
  }
}
