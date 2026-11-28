// =====================================================================
// Input.js — clavier + souris. Plusieurs dispositions sont acceptées
// (WASD / flèches, X-C-Z ou J-K-L, souris) pour que le combat reste
// confortable. "pressed" contient les touches appuyées depuis le dernier pas.
// =====================================================================
class Input {
  static keys = {};
  static pressed = new Set();
  static mouse = { x: 0, y: 0, wx: 0, wy: 0, l: false, r: false };
  static mouseIdle = 0;
  static autoAim = true;

  static init() {
    addEventListener('keydown', e => {
      const k = e.key.toLowerCase();
      if (!Input.keys[k]) Input.pressed.add(k);
      Input.keys[k] = true;
      if (k === ' ' || k.startsWith('arrow')) e.preventDefault();
      Input.shortcuts(k);
    });
    addEventListener('keyup', e => (Input.keys[e.key.toLowerCase()] = false));
    addEventListener('mousemove', e => {
      if (Math.abs(e.clientX - Input.mouse.x) + Math.abs(e.clientY - Input.mouse.y) > 3) Input.mouseIdle = 0;
      Input.mouse.x = e.clientX; Input.mouse.y = e.clientY;
    });
    const stage = document.getElementById('stage');
    stage.addEventListener('mousedown', e => { if (e.button === 0) { Input.mouse.l = true; Input.pressed.add('lmb'); } if (e.button === 2) Input.mouse.r = true; });
    addEventListener('mouseup', e => { if (e.button === 0) Input.mouse.l = false; if (e.button === 2) Input.mouse.r = false; });
    addEventListener('contextmenu', e => e.preventDefault());
    addEventListener('blur', () => { for (const k in Input.keys) Input.keys[k] = false; Input.mouse.l = Input.mouse.r = false; });
  }

  // Raccourcis hors combat
  static shortcuts(k) {
    if (k === 'escape' || k === 'p') Menu.togglePause();
    if (k === 'm') Menu.setMusic(!Music.on);
    if (game.state === 'levelup' && ['1', '2', '3'].includes(k)) Upgrades.pick(+k - 1);
    if (game.state !== 'play') return;
    if (k === 't') { Input.autoAim = !Input.autoAim; game.fx.text(game.player.pos.x, game.player.pos.y - 36, 'AUTO-AIM ' + (Input.autoAim ? 'ON' : 'OFF'), '#5fe1ff', 22); }
    if (k === 'v') { Vehicle.debug = !Vehicle.debug; if (DebugPanel.cb) DebugPanel.cb.checked(Vehicle.debug); }
    if (k === 'b') DebugPanel.toggle();
    if (k === 'o') game.arena.addObstacle(Input.mouse.wx, Input.mouse.wy);
  }

  // Direction de déplacement (vecteur normalisé)
  static moveDir() {
    const K = Input.keys;
    const v = createVector((K.d || K.arrowright ? 1 : 0) - (K.a || K.arrowleft ? 1 : 0), (K.s || K.arrowdown ? 1 : 0) - (K.w || K.arrowup ? 1 : 0));
    if (v.mag() > 0) v.normalize();
    Input.mouseIdle += DT;
    return v;
  }

  static updateWorldMouse(cam) {
    Input.mouse.wx = Input.mouse.x - width / 2 + cam.x;
    Input.mouse.wy = Input.mouse.y - height / 2 + cam.y;
  }
}
