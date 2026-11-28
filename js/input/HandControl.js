// =====================================================================
// HandControl.js — contrôle OPTIONNEL à la main avec ml5.js (HandPose) et
// la webcam : l'index vise (direction depuis le centre de l'image), et
// pincer pouce + index = attaquer. Le clavier sert toujours à se déplacer.
// ml5 n'est chargé que si on coche l'option (le jeu n'en dépend pas).
// Remarque : la webcam est bloquée dans certains lecteurs intégrés ;
// sur GitHub Pages (https) elle fonctionne.
// =====================================================================
class HandControl {
  static active = false;
  static aim = null;
  static pinch = false;
  static video = null;
  static model = null;
  static tip = null;

  static toggle(on) {
    if (!on) return HandControl.stop();
    const label = document.querySelector('label.toggle');
    const go = () => {
      try {
        HandControl.video = createCapture(VIDEO, { flipped: true });
        HandControl.video.size(320, 240); HandControl.video.hide();
        HandControl.model = ml5.handPose({ flipped: true }, () => {
          HandControl.model.detectStart(HandControl.video, HandControl.gotHands);
          HandControl.active = true;
        });
      } catch (e) { label.lastChild.textContent = ' Hand control unavailable here (webcam blocked)'; }
    };
    if (window.ml5) return go();
    const s = document.createElement('script');
    s.src = 'https://unpkg.com/ml5@1/dist/ml5.min.js';
    s.onload = go;
    s.onerror = () => (label.lastChild.textContent = ' Could not load ml5.js (offline?)');
    document.head.appendChild(s);
  }

  static stop() {
    HandControl.active = false; HandControl.aim = null; HandControl.pinch = false;
    try { if (HandControl.model) HandControl.model.detectStop(); if (HandControl.video) HandControl.video.remove(); } catch (e) {}
    HandControl.video = null;
  }

  static gotHands(results) {
    if (!results || !results.length) { HandControl.aim = null; HandControl.pinch = false; HandControl.tip = null; return; }
    const h = results[0], tip = h.index_finger_tip, thumb = h.thumb_tip;
    HandControl.tip = tip;
    HandControl.aim = Math.atan2(tip.y - 120, tip.x - 160);
    HandControl.pinch = Math.hypot(tip.x - thumb.x, tip.y - thumb.y) < 35;
  }

  // Petit aperçu de la webcam en bas à droite
  static show(ctx) {
    if (!HandControl.active || !HandControl.video) return;
    const w = 192, h = 144, x = width - w - 16, y = height - h - 16;
    ctx.save(); ctx.globalAlpha = 0.85;
    ctx.translate(x + w, y); ctx.scale(-1, 1); ctx.drawImage(HandControl.video.elt, 0, 0, w, h); ctx.restore();
    ctx.strokeStyle = '#5fe1ff'; ctx.lineWidth = 2; ctx.strokeRect(x, y, w, h);
    if (HandControl.tip) { ctx.fillStyle = HandControl.pinch ? '#ff4fd8' : '#5fe1ff'; ctx.beginPath(); ctx.arc(x + (HandControl.tip.x / 320) * w, y + (HandControl.tip.y / 240) * h, 6, 0, TAU); ctx.fill(); }
  }
}
