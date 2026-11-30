// =====================================================================
// EasyControls.js — mode de contrôle simplifié (activé par défaut) :
//   flèches = se déplacer, Espace (maintenir) = attaquer avec visée
//   automatique, Z ou Maj = dash, X = onde de choc, ou Requiem quand la
//   barre orange est pleine. C (maintenir) = attaque chargée.
// Une case sur l'écran titre permet de revenir aux contrôles classiques.
// =====================================================================
class EasyControls {
  static on = SaveData.data.easy !== false;
  static classic = '';
  static EASY = '<div><b>Arrows / WASD</b>Move</div><div><b>Space (hold)</b>Attack · aims by itself</div><div><b>Z / Shift</b>Dash · perfect dodge</div><div><b>X</b>Shockwave · Requiem when the bar is full</div>' +
    '<div><b>C (hold)</b>Charged spin</div><div><b>B</b>Steering panel (sliders)</div><div><b>V</b>Show steering vectors</div><div><b>O · Esc</b>Drop obstacle · pause</div>';

  static init() {
    EasyControls.classic = document.querySelector('#title .ctrl').innerHTML;
    const hand = document.querySelector('label.toggle');
    const label = document.createElement('label');
    label.className = 'toggle';
    label.innerHTML = '<input type="checkbox" id="easyctl"> Easy controls: Space = attack, Z = dash, X = power';
    hand.parentNode.insertBefore(label, hand);
    const box = document.getElementById('easyctl');
    box.checked = EasyControls.on;
    box.onchange = () => { EasyControls.on = box.checked; SaveData.data.easy = box.checked; SaveData.save(); EasyControls.renderControls(); };
    EasyControls.renderControls();
  }

  static renderControls() {
    const html = EasyControls.on ? EasyControls.EASY : EasyControls.classic;
    document.querySelector('#title .ctrl').innerHTML = html;
    document.getElementById('pctrl').innerHTML = html;
  }

  // Renvoie vrai si le joueur doit attaquer ce pas-ci
  static attack(p) {
    const I = Input;
    if (!EasyControls.on) return I.pressed.has('lmb') || I.mouse.l || I.keys.j || I.keys.enter || I.keys.x || HandControl.pinch;
    if (I.pressed.has('x')) EasyControls.power(p);
    return I.keys[' '] || I.pressed.has('lmb') || I.mouse.l || HandControl.pinch;
  }

  // Touche de dash selon le mode
  static dashPressed() {
    const P = Input.pressed;
    if (EasyControls.on) return P.has('z') || P.has('shift') || P.has('l');
    return P.has(' ') || P.has('l') || P.has('shift') || P.has('z');
  }

  // X : Requiem si la barre est pleine, sinon onde de choc
  static power(p) {
    if (p.ult >= 100) return Combat.startRequiem();
    const cost = 30 * p.stats.qCdMul;
    if (p.qCd <= 0 && p.en >= cost) { p.en -= cost; p.qCd = 5 * p.stats.qCdMul; Combat.nova(); game.adapt.use('nova'); }
    else game.fx.text(p.pos.x, p.pos.y - 30, 'POWER CHARGING', '#8f8ab8', 16);
  }

  // Étiquettes des capacités en bas de l'écran
  static abilityItems(P) {
    const icon = WEAPONS[P.weapon].icon;
    if (EasyControls.on) return [[icon, 'SPACE', 'atk'], ['dash', 'Z', 'dashCd'], ['spiral', 'C', 'charge'], ['wave', 'X', 'qCd'], ['crown', 'X (full)', 'ult']];
    return [[icon, 'X / J', 'atk'], ['dash', 'Z / SPACE', 'dashCd'], ['spiral', 'C / K', 'charge'], ['wave', 'Q', 'qCd'], ['crown', 'E', 'ult']];
  }
}