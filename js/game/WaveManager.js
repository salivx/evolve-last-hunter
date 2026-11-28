// =====================================================================
// WaveManager.js — progression des vagues : composition, apparition par
// groupes depuis des portails, boss toutes les 5 vagues, changement de biome.
// =====================================================================
class WaveManager {
  constructor() {
    this.n = 0;
    this.list = [];
    this.spawnT = 0;
    this.breakT = 1.2;
    this.active = false;
    this.bioPending = false;
  }

  isBossWave(n = this.n) { return n % 5 === 0; }

  // Liste des ennemis d'une vague (mélangée)
  compose(n) {
    const L = [], add = (t, c) => { for (let i = 0; i < c; i++) L.push(t); }, bw = this.isBossWave(n);
    add('swarm', bw ? Math.min(40, 8 + n * 2) : Math.min(75, 10 + n * 5));
    add('hunter', Math.floor((bw ? 0.4 : 1) * (1 + n * 0.9)));
    add('mite', Math.max(0, Math.min(2 + Math.floor(n / 2), 8 - game.enemies.filter(e => e.type === 'mite').length))); // proies (max 8 en même temps)
    if (n >= 2) add('flanker', Math.floor(n * (bw ? 0.4 : 1)));
    if (n >= 2 && !bw) add('mimic', Math.min(6, 1 + Math.floor(n / 2)));
    if (n >= 3 && !bw) add('spitter', Math.floor(n * 0.8));
    if (n >= 3 && !bw) add('serpent', n >= 8 ? 2 : 1);
    if (n >= 4 && !bw) add('brute', Math.min(5, Math.floor((n - 2) / 2)));
    if (n >= 4 && !bw) add('sentinel', Math.min(4, n - 2));
    if (n >= 5 && !bw) add('commander', Math.min(3, Math.floor((n - 3) / 2)));
    for (let i = L.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [L[i], L[j]] = [L[j], L[i]]; }
    return L;
  }

  update() {
    const P = game.player;
    if (!this.active) {
      this.breakT -= DT;
      if (this.bioPending && this.breakT < 1.8) { this.bioPending = false; game.changeBiome(); }
      if (this.breakT <= 0) this.start();
      return;
    }
    this.spawnT -= DT;
    if (this.list.length && this.spawnT <= 0 && game.enemies.length < 150 + this.n * 12) {
      this.spawnT = Math.max(0.6, 1.25 - this.n * 0.05);
      // portail loin du joueur, au bord de l'arène
      let a, x, y, t = 0;
      do { a = rand(0, TAU); x = Math.cos(a) * (ARENA_R - 70); y = Math.sin(a) * (ARENA_R - 70); } while (Math.hypot(x - P.pos.x, y - P.pos.y) < 520 && t++ < 20);
      game.fx.add(new Effect('portal', x, y, { max: 0.9 }));
      const k = Math.min(this.list.length, Math.floor(rand(4, 8) + this.n * 0.4));
      for (let i = 0; i < k; i++) game.spawnEnemy(this.list.pop(), x + rand(-40, 40), y + rand(-40, 40));
    }
    if (!this.list.length && game.countedEnemies() === 0) this.finish();
  }

  start() {
    this.n++;
    this.list = this.compose(this.n);
    this.active = true;
    this.spawnT = this.isBossWave() ? 3 : 0;
    if (this.isBossWave()) game.spawnBoss();
    else Hud.banner('WAVE ' + this.n, this.n === 1 ? 'SURVIVE THE SWARM' : game.arena.biome.n.toUpperCase() + ' · GENERATION ' + game.evolution.generation);
  }

  finish() {
    const P = game.player;
    this.active = false; this.breakT = 3.2;
    game.evolveEnemies();
    P.hp = Math.min(P.stats.maxHp, P.hp + 20);
    SaveData.data.best = Math.max(SaveData.data.best, this.n); SaveData.save();
    if (this.isBossWave()) { this.breakT = 5; this.bioPending = true; }
  }
}
