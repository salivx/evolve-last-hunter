# ARCHITECTURE — EVOLVE: The Last Hunter

## Règles du projet (à respecter pour toute modification)
1. **Une classe par fichier** (sauf classe interne).
2. **Tout élément graphique animé est un `Vehicle`** ou une sous-classe, y compris les éléments fixes qui pourraient bouger (obstacles, flaques).
3. Les **comportements de base** sont dans `Vehicle` (`js/core/Vehicle.js`). Seuls les comportements **personnalisés ou composés** sont dans les sous-classes, puis enregistrés dans `BehaviorManager.registry`.
4. Les forces sont toujours calculées avec la formule de Reynolds : **vitesse souhaitée − vitesse actuelle**, limitée à `maxForce`.
5. Unités : vitesses en px/frame, forces en px/frame² (simulation à 60 pas/s, `DT = 1/60`), timers en secondes.
6. Les valeurs réglables sont dans `js/config.js` (`TYPES`, `STEER`, `GENES`, `WEAPONS`, `BIOMES`…).
7. Code commenté en français.

## Arborescence
```
index.html            page + HUD + ordre de chargement des scripts
style.css             interface
sketch.js             setup() / draw() de p5
lib/                  p5.min.js, tf.min.js (locaux, aucune dépendance réseau)
js/config.js          données du jeu
js/core/              Behavior, BehaviorManager, Vehicle, BehaviorLibrary, SpatialHash, Path
js/world/             Obstacle, Pod (cocon), Hazard (lave/glace), Arena (génération + fond)
js/fx/                Particle, FloatingText, Effect, Mote            (tous des Vehicle)
js/entities/          Projectile, PlayerBolt, Missile, EnemyBolt, Pickup, Drone, Player,
                      Enemy + 12 sous-classes (Swarmling, Hunter, Flanker, Spitter, Brute,
                      Commander, Guard, Serpent, SerpentSegment, Mite, Sentinel, Mimic,
                      EvolutionEngine, EngineFragment)
js/ai/                Genome, Evolution (AG), Adaptation, NeuroBrain, NeuroEvolution (TF.js)
js/combat/            Combat (attaques, dégâts), Upgrades (cartes de niveau)
js/game/              WaveManager, AudioEngine, Music, SaveData, Game (boucle + rendu)
js/ui/                Icons, Hud, Menu, DebugPanel (sliders p5)
js/input/             Input (clavier/souris), HandControl (ml5 HandPose, optionnel)
js/render/            Glow (halos lumineux en cache)
```

## Hiérarchie des classes
```
Vehicle
├── Player
├── Enemy
│   ├── Swarmling
│   ├── Hunter ── Guard
│   ├── Flanker
│   ├── Spitter ── Commander
│   ├── Brute
│   ├── Serpent
│   ├── SerpentSegment
│   ├── Mite
│   ├── Sentinel
│   ├── Mimic
│   └── EvolutionEngine ── EngineFragment
├── Projectile
│   ├── PlayerBolt ── Missile
│   └── EnemyBolt
├── Pickup, Drone
├── Obstacle ── Pod
├── Hazard
└── Particle, FloatingText, Effect, Mote
```

## Boucle de jeu
`sketch.draw()` → `Game.frame(dt)` :
- accumule le temps et exécute `Game.update()` à **pas fixe** (60 Hz). Le *hit-stop* fige la simulation, le ralenti réduit le temps accumulé ;
- `update()` : grille spatiale → joueur → ennemis (`tick()` = machine à états + `behaviors.getSteeringForce()`) → séparation physique / collisions → projectiles → bonus → drones → effets → adaptation → vagues → montée de niveau ;
- `render()` : fond pré-rendu (seule la partie visible), lumières additives, télégraphes, ombres, entités triées par Y (profondeur), effets, textes, debug (V), vignette.

## Machine à états d'un ennemi (`Enemy.tick`)
`move` (somme pondérée des comportements) → `windup` (zone rouge visible) → `strike` → `lunge` / `charge` → `recover` (fenêtre de riposte) → `move`.
`stun` / `stag` (étourdi / vacille) interrompent tout.

## Évolution
- `Evolution` (AG) : génome par ennemi → poids des comportements (`Enemy.GENE_WEIGHT`) ; `evolve()` en fin de vague.
- `NeuroEvolution` : population de `NeuroBrain` pour les Mimics ; `evolve()` en fin de vague ; on copie les parents **avant** de libérer la mémoire.
- `Adaptation` : niveaux 0..1 des habitudes du joueur → comportement composé `reactToPlayer`.
