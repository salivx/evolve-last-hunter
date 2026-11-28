// =====================================================================
// BehaviorLibrary.js — enregistre les comportements de BASE dans le
// registre statique de BehaviorManager. Chaque entrée appelle simplement
// une méthode de Vehicle avec les bonnes cibles du jeu.
// (Les comportements personnalisés sont enregistrés dans les sous-classes.)
// =====================================================================
const ZERO = () => createVector(0, 0);

BehaviorManager.register('seekPlayer', v => v.seek(game.player.pos));
BehaviorManager.register('arrivePlayer', (v, p) => v.arrive(game.player.pos, p.d || 0));
BehaviorManager.register('fleePlayer', (v, p) => (v.pos.dist(game.player.pos) < (p.radius || 1e9) ? v.flee(game.player.pos) : ZERO()));
BehaviorManager.register('pursuePlayer', (v, p) => v.pursue(game.player, p.frames ?? STEER.predictionFrames));
BehaviorManager.register('evadePlayer', (v, p) => (v.pos.dist(game.player.pos) < (p.radius || 220) ? v.evade(game.player) : ZERO()));
BehaviorManager.register('wander', v => v.wander());
BehaviorManager.register('followPath', v => v.followPath(game.arena.patrolPath));
BehaviorManager.register('avoidObstacles', v => v.avoid(game.arena.solids()));
BehaviorManager.register('boundaries', (v, p) => v.boundaries(0, 0, ARENA_R, p.margin || 90));
BehaviorManager.register('followLeader', v => (v.leader && !v.leader.dead ? v.followLeader(v.leader) : ZERO()));

// Voisinage : on interroge la grille spatiale (spatial hashing) une seule fois par frame
BehaviorManager.register('separation', v => v.separation(game.neighborsOf(v)));
BehaviorManager.register('alignment', v => v.alignment(game.neighborsOf(v).filter(o => o.type === v.type)));
BehaviorManager.register('cohesion', (v, p) => {
  const f = v.cohesion(game.neighborsOf(v).filter(o => o.type === v.type));
  // si le groupe a perdu le contact avec le joueur, il se regroupe plus fort
  return v.pos.dist(game.player.pos) > 600 ? f.mult(2) : f;
});

// Évitement des zones dangereuses (lave) : on fuit le centre de la flaque si on s'en approche
BehaviorManager.register('avoidHazards', v => {
  const f = createVector(0, 0);
  if (game.arena.biome.haz !== 'lava') return f;
  for (const h of game.arena.hazards) if (v.pos.dist(h.pos) < h.r + v.r + 45) f.add(v.flee(h.pos));
  return f;
});
