// =====================================================================
// Vehicle.js — classe de base de TOUT ce qui bouge dans le jeu
// (joueur, ennemis, projectiles, drones, bonus, particules, effets...).
//
// Elle contient tous les steering behaviors de base vus en cours
// (Craig Reynolds, "Steering Behaviors For Autonomous Characters", GDC 1999).
// Formule fondamentale utilisée partout :
//
//     force de pilotage (steering) = vitesse souhaitée − vitesse actuelle
//
// Les comportements personnalisés ou composés sont dans les sous-classes.
// =====================================================================
class Vehicle {
  static debug = false; // touche V : affiche les vecteurs de pilotage

  constructor(x, y, o = {}) {
    this.pos = createVector(x, y);
    this.vel = createVector(o.vx || 0, o.vy || 0);
    this.acc = createVector(0, 0);
    this.r = o.r ?? 10;
    this.maxSpeed = o.maxSpeed ?? 4;
    this.maxForce = o.maxForce ?? 0.25;
    this.wanderTheta = Math.random() * TAU; // angle courant sur le cercle de wander
    this.behaviors = new BehaviorManager(this);
    this.dead = false;
    this.dbg = {}; // informations de debug (points prédits, cercles...)
  }

  applyForce(f) { this.acc.add(f); }

  // ------------------------------------------------------------------
  // SEEK (et ARRIVE si arrival = true) — exemple "1-Seek" / "3-Arrival"
  // d : distance d'arrêt (0 = on s'arrête sur la cible, 50 = on s'arrête à 50 px)
  // ------------------------------------------------------------------
  seek(target, arrival = false, d = 0) {
    const desired = p5.Vector.sub(target, this.pos);
    let speed = this.maxSpeed;
    if (arrival) {
      const dist = desired.mag();
      const slow = STEER.slowRadius;
      if (dist < slow + d) speed = map(dist, d, slow + d, 0, this.maxSpeed, true);
    }
    desired.setMag(speed);
    return p5.Vector.sub(desired, this.vel).limit(this.maxForce);
  }

  arrive(target, d = 0) { return this.seek(target, true, d); }

  // FLEE : comme le dit Reynolds, on inverse la VITESSE SOUHAITÉE (pas la force)
  flee(target) {
    const desired = p5.Vector.sub(this.pos, target).setMag(this.maxSpeed);
    return p5.Vector.sub(desired, this.vel).limit(this.maxForce);
  }

  // PURSUE : on vise la position future de la cible (position + vitesse × frames)
  pursue(target, frames = STEER.predictionFrames) {
    const prediction = p5.Vector.add(target.pos, p5.Vector.mult(target.vel, frames));
    this.dbg.prediction = prediction;
    return this.seek(prediction);
  }

  // EVADE : inverse de pursue -> on fuit la position future de la cible
  evade(target, frames = STEER.predictionFrames) {
    const prediction = p5.Vector.add(target.pos, p5.Vector.mult(target.vel, frames));
    this.dbg.evadeFrom = prediction;
    return this.flee(prediction);
  }

  // ------------------------------------------------------------------
  // WANDER — un point se déplace aléatoirement sur un cercle placé devant
  // le véhicule ; le véhicule fait un seek vers ce point. (exemple "4-Wander")
  // ------------------------------------------------------------------
  wander() {
    const heading = this.vel.mag() > 0.01 ? this.vel.heading() : this.wanderTheta;
    const center = p5.Vector.fromAngle(heading).mult(STEER.wanderDistance).add(this.pos);
    const theta = this.wanderTheta + heading;
    const point = createVector(center.x + STEER.wanderRadius * Math.cos(theta), center.y + STEER.wanderRadius * Math.sin(theta));
    this.wanderTheta += rand(-STEER.wanderDisplace, STEER.wanderDisplace);
    this.dbg.wander = { center, point };
    return this.seek(point);
  }

  // ------------------------------------------------------------------
  // PATH FOLLOWING — exemples "5-*-PathFollowing"
  // 1) on prédit la position future, 2) on la projette (projection scalaire)
  // sur chaque segment, 3) on garde le point le plus proche, 4) on vise un
  // point situé un peu plus loin sur le segment, 5) seek si on sort du chemin.
  // ------------------------------------------------------------------
  followPath(path) {
    const future = this.vel.copy().setMag(25).add(this.pos);
    let best = null, bestDist = Infinity, bestDir = null;
    const pts = path.points;
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i], b = pts[(i + 1) % pts.length]; // chemin fermé (boucle)
      let normal = Vehicle.normalPoint(future, a, b);
      // si la projection tombe hors du segment, on prend l'extrémité b
      const ab = p5.Vector.sub(b, a);
      const t = p5.Vector.sub(normal, a).dot(ab) / ab.magSq();
      if (t < 0 || t > 1) normal = b.copy();
      const d = p5.Vector.dist(future, normal);
      if (d < bestDist) { bestDist = d; best = normal; bestDir = ab; }
    }
    const target = p5.Vector.add(best, bestDir.copy().setMag(30)); // point "devant" la projection
    this.dbg.path = { future, normal: best, target };
    return this.seek(target);
  }

  // Projection scalaire d'un point p sur la droite (a, b)
  static normalPoint(p, a, b) {
    const ap = p5.Vector.sub(p, a);
    const ab = p5.Vector.sub(b, a).normalize();
    ab.mult(ap.dot(ab));
    return p5.Vector.add(a, ab);
  }

  // ------------------------------------------------------------------
  // AVOID (version améliorée) — exemple "6-Obstacle avoidance"
  // - deux vecteurs ahead (ahead et ahead2 = moitié) + la position elle-même
  // - longueur dynamique : proportionnelle à vitesse / vitesse max
  // force = (point menacé − centre de l'obstacle) normalisé × maxSpeed − vitesse
  // ------------------------------------------------------------------
  avoid(obstacles, margin = 12) {
    const dyn = Math.max(0.35, this.vel.mag() / this.maxSpeed);
    const dir = this.vel.mag() > 0.01 ? this.vel.copy().normalize() : createVector(0, 0);
    const ahead = p5.Vector.mult(dir, STEER.lookAhead * dyn).add(this.pos);
    const ahead2 = p5.Vector.mult(dir, STEER.lookAhead * dyn * 0.5).add(this.pos);
    let closest = null, closestDist = Infinity, threatened = null;
    for (const o of obstacles) {
      if (o.dead) continue;
      for (const p of [this.pos, ahead2, ahead]) {
        const d = p5.Vector.dist(p, o.pos);
        if (d < o.r + this.r + margin && d < closestDist) { closestDist = d; closest = o; threatened = p; }
      }
    }
    this.dbg.avoid = { ahead, ahead2, obstacle: closest };
    if (!closest) return createVector(0, 0);
    const desired = p5.Vector.sub(threatened, closest.pos).setMag(this.maxSpeed);
    return p5.Vector.sub(desired, this.vel).limit(this.maxForce * 1.5);
  }

  // ------------------------------------------------------------------
  // Comportements de voisinage (boids) — exemple "7-Boids"
  // ------------------------------------------------------------------
  // SEPARATION : vecteurs voisin -> moi, normalisés, de norme 1/distance, sommés
  separation(neighbors, desiredSep = STEER.separationDist) {
    const sum = createVector(0, 0);
    let count = 0;
    for (const o of neighbors) {
      if (o === this) continue;
      const d = p5.Vector.dist(this.pos, o.pos);
      const want = desiredSep + (this.r + o.r) * 0.5;
      if (d > 0 && d < want) {
        sum.add(p5.Vector.sub(this.pos, o.pos).normalize().div(d));
        count++;
      }
    }
    if (count === 0) return createVector(0, 0);
    sum.div(count).setMag(this.maxSpeed);
    return sum.sub(this.vel).limit(this.maxForce);
  }

  // ALIGNMENT : la vitesse souhaitée est la vitesse moyenne des voisins
  alignment(neighbors, radius = STEER.neighborRadius) {
    const sum = createVector(0, 0);
    let count = 0;
    for (const o of neighbors) {
      if (o === this) continue;
      if (p5.Vector.dist(this.pos, o.pos) < radius) { sum.add(o.vel); count++; }
    }
    if (count === 0) return createVector(0, 0);
    sum.div(count).setMag(this.maxSpeed);
    return sum.sub(this.vel).limit(this.maxForce);
  }

  // COHESION : seek vers la position moyenne des voisins
  cohesion(neighbors, radius = STEER.neighborRadius) {
    const sum = createVector(0, 0);
    let count = 0;
    for (const o of neighbors) {
      if (o === this) continue;
      if (p5.Vector.dist(this.pos, o.pos) < radius) { sum.add(o.pos); count++; }
    }
    if (count === 0) return createVector(0, 0);
    return this.seek(sum.div(count));
  }

  // ------------------------------------------------------------------
  // BOUNDARIES — repoussé par le bord de l'arène (circulaire)
  // ------------------------------------------------------------------
  boundaries(cx, cy, R, margin = 90) {
    const toCenter = createVector(cx - this.pos.x, cy - this.pos.y);
    if (toCenter.mag() < R - margin) return createVector(0, 0);
    const desired = toCenter.setMag(this.maxSpeed);
    return p5.Vector.sub(desired, this.vel).limit(this.maxForce);
  }

  // ------------------------------------------------------------------
  // LEADER FOLLOWING (non naïf) — transparent "Suivre un leader"
  // - arrive sur un point DERRIÈRE le leader
  // - si on est dans le cercle DEVANT le leader : on s'écarte (evade)
  // (la séparation entre suiveurs est un autre comportement du manager)
  // ------------------------------------------------------------------
  followLeader(leader) {
    let dir = leader.vel.copy();
    if (dir.mag() < 0.05) dir = p5.Vector.fromAngle(leader.face || 0);
    dir.normalize();
    const behind = p5.Vector.sub(leader.pos, p5.Vector.mult(dir, STEER.leaderBehind));
    const ahead = p5.Vector.add(leader.pos, p5.Vector.mult(dir, STEER.leaderSight));
    const force = this.arrive(behind);
    const inFront = p5.Vector.dist(this.pos, ahead) < STEER.leaderSight || p5.Vector.dist(this.pos, leader.pos) < STEER.leaderSight * 0.6;
    if (inFront) force.add(this.evade(leader, 6).mult(2));
    this.dbg.leader = { behind, ahead, inFront };
    return force;
  }

  // Intégration d'Euler (exemples du cours)
  update() {
    this.vel.add(this.acc);
    this.vel.limit(this.maxSpeed);
    this.pos.add(this.vel);
    this.acc.set(0, 0);
  }

  show(ctx, t) {} // redéfini dans les sous-classes

  // Affichage des vecteurs de pilotage (touche V), comme dans les démos du cours
  drawDebug(ctx) {
    const p = this.pos;
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = 'rgba(255,255,255,.8)';
    line2(ctx, p.x, p.y, p.x + this.vel.x * 10, p.y + this.vel.y * 10);
    for (const b of this.behaviors.list) {
      if (!b.lastForce) continue;
      ctx.strokeStyle = BEHAVIOR_COLORS[b.name] || 'rgba(255,255,0,.8)';
      line2(ctx, p.x, p.y, p.x + b.lastForce.x * 60, p.y + b.lastForce.y * 60);
    }
    const d = this.dbg;
    if (d.prediction) { ctx.fillStyle = '#4dff9a'; circ(ctx, d.prediction.x, d.prediction.y, 4, true); }
    if (d.evadeFrom) { ctx.strokeStyle = '#ff9a4d'; circ(ctx, d.evadeFrom.x, d.evadeFrom.y, 5); }
    if (d.wander) {
      ctx.strokeStyle = 'rgba(120,255,220,.6)'; circ(ctx, d.wander.center.x, d.wander.center.y, STEER.wanderRadius);
      ctx.fillStyle = '#78ffdc'; circ(ctx, d.wander.point.x, d.wander.point.y, 3, true);
    }
    if (d.avoid) {
      ctx.strokeStyle = 'rgba(255,255,0,.6)'; line2(ctx, p.x, p.y, d.avoid.ahead.x, d.avoid.ahead.y);
      ctx.fillStyle = '#ffff66'; circ(ctx, d.avoid.ahead2.x, d.avoid.ahead2.y, 2.5, true);
      if (d.avoid.obstacle) { ctx.strokeStyle = '#ff3355'; ctx.lineWidth = 3; circ(ctx, d.avoid.obstacle.pos.x, d.avoid.obstacle.pos.y, d.avoid.obstacle.r + 4); }
    }
    if (d.path) { ctx.fillStyle = '#ff66cc'; circ(ctx, d.path.normal.x, d.path.normal.y, 3, true); ctx.fillStyle = '#ffd34d'; circ(ctx, d.path.target.x, d.path.target.y, 4, true); }
    if (d.leader) {
      ctx.strokeStyle = d.leader.inFront ? 'rgba(255,80,80,.8)' : 'rgba(255,215,90,.5)';
      circ(ctx, d.leader.ahead.x, d.leader.ahead.y, STEER.leaderSight);
      ctx.fillStyle = '#ffd34d'; circ(ctx, d.leader.behind.x, d.leader.behind.y, 3, true);
    }
  }
}

// Couleurs des forces affichées en mode debug (une couleur par comportement)
const BEHAVIOR_COLORS = {
  pursuePlayer: '#ff4466', seekPlayer: '#ff4466', arrivePlayer: '#ff7799', fleePlayer: '#66ccff', evadePlayer: '#ff9a4d',
  separation: '#ff66ff', alignment: '#66ff99', cohesion: '#66aaff', avoidObstacles: '#ffff66', boundaries: '#ffffff',
  wander: '#78ffdc', followPath: '#ffd34d', followLeader: '#ffc547', surround: '#c78bff', flank: '#5fb0ff', kite: '#ffb347',
  avoidHazards: '#ff8a3d', reactToPlayer: '#00ffff', neuralSteer: '#ff5ae6', snakeFollow: '#5affa0',
};

// Petites aides de dessin pour le mode debug
function line2(ctx, x1, y1, x2, y2) { ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); }
function circ(ctx, x, y, r, fill = false) { ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); fill ? ctx.fill() : ctx.stroke(); }
