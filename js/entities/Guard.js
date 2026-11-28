// =====================================================================
// Guard.js — garde d'un Commandant. Deux modes, gérés par le BehaviorManager :
//  - ESCORTE : followLeader (arrive derrière le leader + evade si devant)
//              + séparation entre gardes
//  - ATTAQUE : quand le joueur approche (ou si le leader meurt), on
//              désactive followLeader et on active pursuePlayer.
// =====================================================================
class Guard extends Hunter {
  static template = [
    ['followLeader', 1.2], ['pursuePlayer', 1, { frames: 18 }], ['separation', 1.3], ['avoidObstacles', 2.2], ['boundaries', 1.5], ['avoidHazards', 1], ['reactToPlayer', 1],
  ];

  constructor(x, y, g, leader) {
    super(x, y, g, 'guard');
    this.leader = leader;
    this.mode = 'escort';
    this.behaviors.deactivate('pursuePlayer');
  }

  think() {
    const { d } = this.toPlayer();
    if (this.mode === 'escort' && (!this.leader || this.leader.dead || d < 230)) {
      this.mode = 'attack';
      this.behaviors.deactivate('followLeader');
      this.behaviors.activate('pursuePlayer');
      game.fx.text(this.pos.x, this.pos.y - 22, '!', '#ffb347', 26);
    }
    if (this.mode === 'attack') super.think();
  }

  eyeColor() { return [255, 190, 80]; }
}
