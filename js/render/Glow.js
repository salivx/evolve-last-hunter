// Glow.js — halos lumineux pré-calculés (un dégradé radial par couleur, mis en cache).
// Dessiner une image est beaucoup plus rapide que shadowBlur, ce qui permet des centaines de lumières.
class Glow {
  static cache = {};
  static sprite(rgb) {
    const k = rgb.join();
    if (Glow.cache[k]) return Glow.cache[k];
    const s = 64, c = document.createElement('canvas');
    c.width = c.height = s;
    const g = c.getContext('2d');
    const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, `rgba(${k},1)`);
    gr.addColorStop(0.25, `rgba(${k},.45)`);
    gr.addColorStop(1, `rgba(${k},0)`);
    g.fillStyle = gr;
    g.fillRect(0, 0, s, s);
    return (Glow.cache[k] = c);
  }
  // Dessine un halo de rayon r et d'opacité a (utiliser avec globalCompositeOperation = 'lighter')
  static draw(ctx, x, y, r, rgb, a) {
    ctx.globalAlpha = a;
    ctx.drawImage(Glow.sprite(rgb), x - r, y - r, r * 2, r * 2);
  }
}
