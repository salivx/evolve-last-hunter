// =====================================================================
// Upgrades.js — améliorations proposées à chaque niveau (3 cartes au choix).
// Certaines créent des SYNERGIES (dash + éclair, coups critiques + soin...),
// les LÉGENDAIRES changent la façon de jouer.
// =====================================================================
class Upgrades {
  static LIST = [
    { id: 'atk', n: 'Frenzied Edge', d: '+15% attack speed', i: 'sword', a: S => (S.atkSpd *= 1.15) },
    { id: 'crit', n: 'Predator Eye', d: '+8% critical chance', i: 'eye', a: S => (S.crit += 0.08) },
    { id: 'dmg', n: 'Honed Biosteel', d: '+20% damage', i: 'fang', a: S => (S.dmg *= 1.2) },
    { id: 'range', n: 'Long Reach', d: '+15% weapon range', i: 'scythe', a: S => (S.range *= 1.15) },
    { id: 'dash', n: 'Phase Step', d: '+25% dash distance, −20% dash cooldown', i: 'dash', a: S => { S.dashMul *= 1.25; S.dashCdMul *= 0.8; } },
    { id: 'chain', n: 'Chain Lightning', d: 'Ending a dash releases chain lightning (+1 bounce per stack)', i: 'bolt', syn: 1, max: 4, a: S => S.chain++ },
    { id: 'retort', n: 'Perfect Retort', d: 'Perfect dodges release a free shockwave', i: 'wave', syn: 1, max: 1, a: S => (S.retort = true) },
    { id: 'drone', n: 'Drone Companions', d: 'A drone flies in formation and fires homing missiles', i: 'drone', max: 4, a: S => { S.drones++; game.drones.push(new Drone(game.drones.length)); } },
    { id: 'magnet', n: 'Magnetic Field', d: '+60% pickup radius', i: 'magnet', a: S => (S.magnet *= 1.6) },
    { id: 'vamp', n: 'Crimson Edge', d: 'Critical hits restore 2 HP', i: 'heart', syn: 1, a: S => (S.vamp += 2) },
    { id: 'hp', n: 'Bioforged Heart', d: '+25 max HP and full heal', i: 'shield', a: S => { S.maxHp += 25; game.player.hp = S.maxHp; } },
    { id: 'qcd', n: 'Resonance', d: '−25% Shockwave cooldown and energy cost', i: 'spiral', a: S => (S.qCdMul *= 0.75) },
    { id: 'impact', n: 'Shatter Impact', d: 'Knocked-back enemies damage whatever they crash into', i: 'shatter', syn: 1, max: 1, a: S => (S.impact = true) },
    { id: 'crit2', n: 'Executioner', d: 'Critical hits deal +50% more damage', i: 'eye', a: S => (S.critMult += 0.5) },
    { id: 'reaper', n: "Reaper's Echo", d: 'Your combo finisher launches a piercing crescent wave', i: 'scythe', leg: 1, max: 1, a: S => (S.reaper = true) },
    { id: 'chrono', n: 'Time Dilation', d: 'Perfect dodges slow time 2× longer; Shockwave slows enemies for 3s', i: 'glass', leg: 1, max: 1, a: S => (S.chrono = true) },
    { id: 'apex', n: 'Apex Predator', d: '+30% move speed, +20% attack speed, +10% crit', i: 'crown', leg: 1, max: 1, a: S => { S.speed *= 1.3; S.atkSpd *= 1.2; S.crit += 0.1; } },
  ];

  static offer = [];

  // Tirage pondéré de 3 cartes (les légendaires sont plus rares, et à partir du niveau 4)
  static show() {
    const P = game.player, S = P.stats;
    game.state = 'levelup'; AudioEngine.sfx('level');
    const pool = Upgrades.LIST.filter(u => (S.taken[u.id] || 0) < (u.max || 9) && (!u.leg || P.lvl >= 4));
    Upgrades.offer = [];
    while (Upgrades.offer.length < 3 && pool.length) {
      const tot = pool.reduce((s, u) => s + (u.leg ? 0.35 : 1), 0);
      let r = Math.random() * tot, k = 0;
      for (; k < pool.length; k++) { r -= pool[k].leg ? 0.35 : 1; if (r <= 0) break; }
      Upgrades.offer.push(pool.splice(Math.min(k, pool.length - 1), 1)[0]);
    }
    const cards = document.getElementById('cards');
    cards.innerHTML = Upgrades.offer.map((u, i) => `<div class="card ${u.leg ? 'leg' : u.syn ? 'syn' : ''}" data-i="${i}">${ICONS[u.i]}<div><h5>${u.n}</h5><p>${u.d}</p></div><span class="k">${i + 1}</span></div>`).join('');
    cards.querySelectorAll('.card').forEach(c => (c.onclick = () => Upgrades.pick(+c.dataset.i)));
    document.getElementById('upg').classList.add('on');
  }

  static pick(i) {
    const u = Upgrades.offer[i], P = game.player;
    if (game.state !== 'levelup' || !u) return;
    u.a(P.stats);
    P.stats.taken[u.id] = (P.stats.taken[u.id] || 0) + 1;
    document.getElementById('upg').classList.remove('on');
    game.state = 'play';
    Hud.buildAbilities();
  }

  static xpNeed(l) { return Math.floor(8 + l * 7 + l * l * 0.7); }
}
