// =====================================================================
// Mimic.js — ennemi piloté par un RÉSEAU DE NEURONES (TensorFlow.js),
// dont les poids évoluent par NEURO-ÉVOLUTION d'une vague à l'autre.
//
// Entrées (9) : position relative du joueur, vitesse du joueur, vitesse
//   propre, densité de voisins, vie, joueur en train d'attaquer ?
// Sorties (3, tanh) :
//   o0 -> rotation de la direction vers le joueur (-π..π)
//   o1 -> intensité de la vitesse souhaitée
//   o2 -> déclencher l'attaque (> 0) quand il est proche
// La sortie donne une VITESSE SOUHAITÉE, transformée en force avec la
// formule de Reynolds. Si TensorFlow.js n'est pas chargé, le Mimic utilise
// simplement pursue : le jeu reste jouable.
// =====================================================================
BehaviorManager.register('neuralSteer', v => v.neuralSteer());

class Mimic extends Enemy {
  static template = [['neuralSteer', 1.2], ['separation', 1], ['avoidObstacles', 2.2], ['boundaries', 1.6], ['avoidHazards', 1]];

  constructor(x, y, g) {
    super('mimic', x, y, g);
    this.agent = game.neuro.assign(); // individu de la population de cerveaux (ou null)
    this.out = [0, 0.5, -1];
    this.thinkT = 0;
    if (!this.agent) { this.behaviors.remove('neuralSteer'); this.behaviors.add('pursuePlayer', 1); }
  }

  sense() {
    const P = game.player, n = game.neighborsOf(this).length;
    return [
      clampv((P.pos.x - this.pos.x) / 500, -1, 1), clampv((P.pos.y - this.pos.y) / 500, -1, 1),
      P.vel.x / 5, P.vel.y / 5, this.vel.x / 4, this.vel.y / 4,
      Math.min(1, n / 10), this.hp / this.maxHp, P.swingT > 0 || P.charge > 0.25 ? 1 : 0,
    ];
  }

  neuralSteer() {
    const { ux, uy } = this.toPlayer();
    const base = Math.atan2(uy, ux) + this.out[0] * Math.PI;
    const speed = this.maxSpeed * (0.45 + 0.55 * (this.out[1] + 1) / 2);
    this.dbg.prediction = createVector(this.pos.x + Math.cos(base) * 40, this.pos.y + Math.sin(base) * 40);
    return this.steerDesired(createVector(Math.cos(base) * speed, Math.sin(base) * speed));
  }

  think() {
    this.thinkT -= DT;
    if (this.agent && this.thinkT <= 0) { this.thinkT = 0.1; this.out = this.agent.brain.predict(this.sense()); }
    const { d } = this.toPlayer();
    const wantsAttack = this.agent ? this.out[2] > -0.2 : true;
    if (d < 95 && this.atkCd <= 0 && wantsAttack) this.windup(0.38 * this.g.react);
  }

  onWindup() { this.lockA = Math.atan2(game.player.pos.y - this.pos.y, game.player.pos.x - this.pos.x); }

  strike() {
    this.state = 'lunge'; this.st = 0.18;
    this.vel = p5.Vector.fromAngle(this.lockA).mult(9);
    this.atkCd = rand(1.2, 1.8);
  }

  eyeColor() { return [255, 120, 240]; }

  showExtraBody(ctx, s) { // motif de "circuit neuronal"
    ctx.strokeStyle = 'rgba(255,140,240,.7)'; ctx.lineWidth = 1;
    for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.moveTo(-s * 0.6, (k - 1) * s * 0.3); ctx.lineTo(s * 0.2, (k - 1) * s * 0.15); ctx.stroke(); ctx.beginPath(); ctx.arc(-s * 0.6, (k - 1) * s * 0.3, 1.8, 0, TAU); ctx.stroke(); }
  }

  showTelegraph(ctx) {
    if (this.state !== 'windup') return;
    const p = 1 - this.st / this.stMax;
    ctx.strokeStyle = `rgba(255,60,200,${0.4 + 0.5 * p})`; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(this.pos.x, this.pos.y, this.r + 4 + p * 5, 0, TAU); ctx.stroke();
  }
}
