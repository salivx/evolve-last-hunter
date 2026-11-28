// =====================================================================
// SpatialHash.js — grille spatiale pour trouver rapidement les voisins.
// Sans elle, chaque ennemi testerait tous les autres (O(n²)) ; avec elle,
// il ne regarde que les cases proches, ce qui permet des centaines d'agents.
// =====================================================================
class SpatialHash {
  constructor(cell = 64) {
    this.cell = cell;
    this.grid = new Map();
  }

  key(cx, cy) { return (cx + 2000) * 8192 + (cy + 2000); }

  rebuild(items) {
    for (const a of this.grid.values()) a.length = 0;
    for (const e of items) {
      if (e.dead) continue;
      const k = this.key(Math.floor(e.pos.x / this.cell), Math.floor(e.pos.y / this.cell));
      let a = this.grid.get(k);
      if (!a) { a = []; this.grid.set(k, a); }
      a.push(e);
    }
  }

  // Renvoie dans out tous les éléments des cases qui touchent le cercle (x, y, r)
  query(x, y, r, out = []) {
    out.length = 0;
    const c = this.cell;
    const x0 = Math.floor((x - r) / c), x1 = Math.floor((x + r) / c);
    const y0 = Math.floor((y - r) / c), y1 = Math.floor((y + r) / c);
    for (let cx = x0; cx <= x1; cx++) for (let cy = y0; cy <= y1; cy++) {
      const a = this.grid.get(this.key(cx, cy));
      if (a) for (const e of a) if (!e.dead) out.push(e);
    }
    return out;
  }
}
