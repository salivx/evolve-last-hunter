// =====================================================================
// DebugPanel.js — panneau de réglages en direct (touche B), construit
// avec les éléments DOM de p5 (createSlider, createSelect, createCheckbox),
// comme dans les exercices du cours.
//  - par type d'ennemi : vitesse max, force max, poids de chaque comportement
//  - paramètres globaux des steering behaviors (prédiction, wander, ahead...)
//  - affichage des vecteurs, sauvegarde / chargement des réglages,
//    sauvegarde / chargement du meilleur cerveau (TensorFlow.js)
// =====================================================================
class DebugPanel {
  static root = null;
  static typeBox = null;
  static current = 'swarm';
  static cb = null;
  static TUNABLE = ['swarm', 'hunter', 'flanker', 'spitter', 'brute', 'commander', 'guard', 'serpent', 'mite', 'sentinel', 'mimic'];
  static CLASS_OF = { swarm: Swarmling, hunter: Hunter, flanker: Flanker, spitter: Spitter, brute: Brute, commander: Commander, guard: Guard, serpent: Serpent, mite: Mite, sentinel: Sentinel, mimic: Mimic };

  static toggle() {
    if (!DebugPanel.root) DebugPanel.build();
    const hidden = DebugPanel.root.elt.style.display === 'none';
    DebugPanel.root.style('display', hidden ? 'block' : 'none');
  }

  // Une ligne "label | slider | valeur"
  static slider(parent, label, min, max, value, step, onChange) {
    const row = createDiv().addClass('row').parent(parent);
    createSpan(label).parent(row);
    const s = createSlider(min, max, value, step).parent(row);
    const v = createSpan(String(value)).parent(row);
    s.input(() => { v.html(String(s.value())); onChange(Number(s.value())); });
    return s;
  }

  static build() {
    const root = (DebugPanel.root = createDiv().id('debug'));
    root.style('display', 'none');
    createElement('h3', 'Steering behaviors').parent(root);
    createDiv('B: close · V: vectors · O: drop obstacle at mouse').addClass('hint').parent(root);
    const cb = (DebugPanel.cb = createCheckbox(' Show steering vectors', Vehicle.debug).parent(root));
    cb.changed(() => (Vehicle.debug = cb.checked()));

    createElement('h4', 'Enemy type').parent(root);
    const sel = createSelect().parent(root);
    DebugPanel.TUNABLE.forEach(t => sel.option(t));
    sel.selected(DebugPanel.current);
    sel.changed(() => { DebugPanel.current = sel.value(); DebugPanel.buildType(); });
    DebugPanel.typeBox = createDiv().parent(root);
    DebugPanel.buildType();

    createElement('h4', 'Global parameters').parent(root);
    const G = [
      ['Pursuit frames', 'predictionFrames', 2, 30, 1], ['Wander radius', 'wanderRadius', 5, 80, 1], ['Wander distance', 'wanderDistance', 10, 150, 1],
      ['Wander theta ±', 'wanderDisplace', 0.05, 1, 0.05], ['Avoid look-ahead', 'lookAhead', 20, 160, 1], ['Separation dist', 'separationDist', 10, 80, 1],
      ['Neighbour radius', 'neighborRadius', 30, 150, 1], ['Arrive slow radius', 'slowRadius', 20, 200, 1], ['Leader: behind', 'leaderBehind', 20, 120, 1], ['Leader: sight', 'leaderSight', 30, 140, 1],
    ];
    DebugPanel.globals = G.map(([l, k, a, b, s]) => [k, DebugPanel.slider(root, l, a, b, STEER[k], s, v => (STEER[k] = v))]);

    createElement('h4', 'Save / load').parent(root);
    createButton('Save settings').parent(root).mousePressed(() => DebugPanel.flash(BehaviorManager.savePreset('settings', { STEER, overrides: Enemy.overrides }) ? 'Settings saved' : 'Storage unavailable'));
    createButton('Load settings').parent(root).mousePressed(() => DebugPanel.loadSettings());
    createButton('Save type behaviours').parent(root).mousePressed(() => DebugPanel.saveType());
    createButton('Load type behaviours').parent(root).mousePressed(() => DebugPanel.loadType());
    createButton('Save best brain').parent(root).mousePressed(() => DebugPanel.flash(game.neuro.saveBest() ? 'Brain saved' : 'No brain to save'));
    createButton('Load best brain').parent(root).mousePressed(() => { game.neuro.dispose(); game.neuro = new NeuroEvolution(); DebugPanel.flash(NeuroEvolution.loadBest() ? 'Brain loaded into the Mimics' : 'No saved brain'); });
    DebugPanel.msg = createDiv('').addClass('hint').parent(root);
  }

  // Sliders du type d'ennemi choisi : vitesse, force et poids des comportements
  static buildType() {
    const box = DebugPanel.typeBox, t = DebugPanel.current, T = TYPES[t];
    box.html('');
    const ov = (Enemy.overrides[t] = Enemy.overrides[t] || { weights: {} });
    const apply = () => { for (const e of game.enemies) if (e.type === t) e.refreshWeights(); };
    DebugPanel.slider(box, 'Max speed', 0.5, 8, ov.maxSpeed ?? T.maxSpeed, 0.1, v => { ov.maxSpeed = v; apply(); });
    DebugPanel.slider(box, 'Max force', 0.05, 1.5, ov.maxForce ?? T.maxForce, 0.01, v => { ov.maxForce = v; apply(); });
    for (const [name, w] of DebugPanel.CLASS_OF[t].template) {
      DebugPanel.slider(box, name, 0, 4, ov.weights[name] ?? w, 0.1, v => { ov.weights[name] = v; apply(); });
    }
  }

  static loadSettings() {
    const p = BehaviorManager.loadPreset('settings');
    if (!p) return DebugPanel.flash('No saved settings');
    Object.assign(STEER, p.STEER || {});
    Object.assign(Enemy.overrides, p.overrides || {});
    for (const e of game.enemies) if (e.refreshWeights) e.refreshWeights();
    DebugPanel.root.remove(); DebugPanel.root = null; DebugPanel.toggle();
    DebugPanel.flash('Settings loaded');
  }

  // Sauve la liste de comportements (noms, poids, actifs) d'un ennemi vivant de ce type
  static saveType() {
    const e = game.enemies.find(x => x.type === DebugPanel.current);
    if (!e) return DebugPanel.flash('No live ' + DebugPanel.current + ' to copy');
    BehaviorManager.savePreset('type_' + DebugPanel.current, e.behaviors.toJSON());
    DebugPanel.flash('Saved ' + e.behaviors.list.length + ' behaviours of ' + DebugPanel.current);
  }

  static loadType() {
    const arr = BehaviorManager.loadPreset('type_' + DebugPanel.current);
    if (!arr) return DebugPanel.flash('Nothing saved for ' + DebugPanel.current);
    let n = 0;
    for (const e of game.enemies) if (e.type === DebugPanel.current) { e.behaviors.load(arr); n++; }
    DebugPanel.flash('Loaded into ' + n + ' live enemies');
  }

  static flash(text) { if (DebugPanel.msg) DebugPanel.msg.html(text); }
}
