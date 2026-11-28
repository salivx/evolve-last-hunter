# EVOLVE: The Last Hunter

Jeu d'action *roguelite* en vue de dessus, réalisé avec **p5.js** pour le cours **Steering Behaviors — Master 2 MIAGE IA2 (Michel Buffa)**.

Le joueur est le dernier chasseur humain. Il se bat **manuellement** (visée, combos, dash, parade) contre une nuée de créatures **autonomes** pilotées par des *steering behaviors* (Craig Reynolds). Entre deux vagues, les ennemis **évoluent** grâce à un **algorithme génétique**, et certains sont pilotés par un **réseau de neurones TensorFlow.js** entraîné par **neuro-évolution**.

- **Jouer en ligne :** _lien GitHub Pages ou itch.io à ajouter ici_
- **Vidéo YouTube (1–2 min) :** _lien à ajouter ici_
- **Lancer en local :** ouvrir `index.html` avec l'extension *Live Server* de VS Code (p5.js et TensorFlow.js sont inclus dans `lib/`, aucune installation nécessaire).

---

## Sommaire
1. [Commandes](#commandes)
2. [Steering behaviors utilisés (lien avec le cours)](#steering-behaviors-utilisés-lien-avec-le-cours)
3. [Les ennemis et leurs comportements](#les-ennemis-et-leurs-comportements)
4. [BehaviorManager](#behaviormanager)
5. [Algorithme génétique](#algorithme-génétique)
6. [Réseau de neurones + neuro-évolution (TensorFlow.js)](#réseau-de-neurones--neuro-évolution-tensorflowjs)
7. [IA adaptative](#ia-adaptative)
8. [ml5.js (contrôle à la main, optionnel)](#ml5js-contrôle-à-la-main-optionnel)
9. [Panneau de réglages (sliders)](#panneau-de-réglages-sliders)
10. [Progression roguelite, boss, biomes](#progression-roguelite-boss-biomes)
11. [Architecture du code](#architecture-du-code)
12. [MON EXPÉRIENCE](#mon-expérience)
13. [Outils utilisés](#outils-utilisés)

---

## Commandes

| Action | Touches |
|---|---|
| Se déplacer | Flèches ou WASD |
| Attaquer (combo de 3 coups, visée automatique) | **X** ou J (maintenir), ou clic gauche |
| Attaque chargée | **C** ou K (maintenir puis relâcher), ou clic droit |
| Dash (esquive parfaite si on passe à travers une attaque) | **Z**, Espace ou L |
| Onde de choc | Q |
| Ultime « Requiem » | E |
| Panneau des steering behaviors (sliders) | **B** |
| Afficher les vecteurs de pilotage | **V** |
| Poser un obstacle à la souris | **O** |
| Visée automatique on / off | T |
| Pause / musique | Échap / M |

Frapper un projectile ennemi le **renvoie** (parade).

---

## Steering behaviors utilisés (lien avec le cours)

Tous les comportements de base sont dans **`js/core/Vehicle.js`**. Ils utilisent tous la formule de Reynolds :

```
force de pilotage = vitesse souhaitée − vitesse actuelle   (limitée à maxForce)
```

| Comportement du cours | Méthode | Utilisé par |
|---|---|---|
| Seek | `seek(target)` | Brute, missiles ennemis (très léger), cohésion |
| Arrive (avec distance d'arrêt `d`) | `arrive(target, d)` | Encerclement des Swarmlings, Flanker, anneaux du Serpent, drones, bonus |
| Flee (inverse de la **vitesse souhaitée**, pas de la force) | `flee(target)` | Spitter et Commandant (garder ses distances), évitement de la lave |
| Pursue (prédiction position + vitesse × frames) | `pursue(vehicle, frames)` | Hunter, Swarmling, Guard, Serpent, boss, missiles des drones |
| Evade | `evade(vehicle, frames)` | Mites (proies), suivi de leader, IA adaptative (esquive du dash) |
| Wander (cercle devant le véhicule) | `wander()` | Mites, Commandant, Serpent, poussières d'ambiance |
| Path following (projection scalaire, point en avant) | `followPath(path)` + `Vehicle.normalPoint()` | Sentinelles (chemin de patrouille en boucle) |
| Obstacle avoidance **amélioré** (ahead + ahead2 + position, longueur dynamique selon la vitesse) | `avoid(obstacles)` | Tous les ennemis, missiles |
| Séparation (vecteurs normalisés, norme 1/distance) | `separation(neighbors)` | Tous les ennemis, drones |
| Alignement | `alignment(neighbors)` | Swarmlings |
| Cohésion | `cohesion(neighbors)` | Swarmlings (plus forte quand ils ont perdu le joueur) |
| Boids | les 3 précédents combinés | Nuée de Swarmlings, écran titre |
| Boundaries (repoussé par les bords) | `boundaries(cx, cy, R)` | Tous les ennemis |
| Suivi de leader **non naïf** (arrive derrière, evade si devant, séparation) | `followLeader(leader)` | Gardes du Commandant |
| Snake (arrive sur le précédent avec une distance `d`) | comportement `snakeFollow` | Corps du Serpent de cristal |
| Formation (cibles décalées autour d'un véhicule) | comportement `formationSlot` | Drones en V derrière le joueur |
| Missiles qui sont des véhicules | classe `Missile` (pursue + avoid) | Drones |

Le joueur se déplace lui aussi avec cette formule (vitesse souhaitée = direction des touches × vitesse max), ce qui donne une accélération et un freinage doux mais réactifs.

**Mode debug (touche V)** : on voit la vitesse (blanc), chaque force pondérée (une couleur par comportement), les points prédits de pursue (vert), le cercle de wander, les vecteurs *ahead* / *ahead2* et l'obstacle menacé (rouge), la projection sur le chemin et le cercle devant le leader.

---

## Les ennemis et leurs comportements

Chaque ennemi est une **sous-classe d'`Enemy`**, elle-même sous-classe de `Vehicle`. Il déclare ses comportements dans `static template`.

| Ennemi | Rôle | Comportements (poids de base) |
|---|---|---|
| **Swarmling** | nuée | pursue 1 / **surround** 1.1 (arrive sur sa place autour du joueur), separation, alignment, cohesion, avoid 2.2, boundaries 1.5 |
| **Hunter** | chasseur | pursue (24 frames), separation, avoid, boundaries ; coup de griffe en cône annoncé |
| **Flanker** | contourne | **flank** = arrive sur un point derrière le joueur, puis charge |
| **Spitter** | tireur | **kite** = flee si trop près / seek si trop loin / orbite sinon |
| **Brute** | colosse | seek puis charge ; étourdi s'il percute un pilier |
| **Commander** | leader | wander + garder ses distances ; « rallie » les ennemis proches (+25 % de vitesse) |
| **Guard** | escorte | **followLeader** + separation → bascule vers pursue quand le joueur approche |
| **Serpent** | snake | tête : pursue + wander ; corps : 10 anneaux en **arrive** sur le précédent |
| **Mite** | proie | wander + **evade** + avoid + boundaries (beaucoup d'XP, ne bloque pas la vague) |
| **Sentinel** | patrouille | **followPath** + separation ; en fin de vague bascule vers arrive sur le joueur |
| **Mimic** | IA neuronale | **neuralSteer** (réseau TensorFlow.js) + separation + avoid |
| **Evolution Engine** | boss | pursue + avoid + boundaries ; 4 phases, attaques annoncées, fenêtres de vulnérabilité |

Toutes les attaques passent par une **préparation visible** (zone rouge qui se remplit), puis un temps de récupération : le joueur a toujours une contre-attaque.

---

## BehaviorManager

`js/core/BehaviorManager.js` + `js/core/Behavior.js` + `js/core/BehaviorLibrary.js`

- `BehaviorManager.registry` (**statique**) : tous les comportements disponibles, `nom → fonction(vehicle, params)`.
- Chaque `Vehicle` possède `this.behaviors`, avec : `add(name, weight, params)`, `remove(name)`, `activate(name)`, `deactivate(name)`, `changeWeight(name, w)`, `getBehavior(name)`, `getSteeringForce()` (somme pondérée), `toJSON()` / `load()`, `savePreset()` / `loadPreset()` (localStorage).
- Les comportements **personnalisés** sont enregistrés dans les sous-classes (`surround`, `flank`, `kite`, `snakeFollow`, `formationSlot`, `neuralSteer`, `pursueTarget`, `reactToPlayer`…).
- **Aspect dynamique** : les véhicules changent de comportement en jeu (Swarmling pursue ↔ surround, Guard escorte → attaque, Sentinel patrouille → chasse, bonus qui activent leur attraction, Mimic sans TensorFlow → pursue). Le génome et les sliders modifient les poids en direct.

---

## Algorithme génétique

`js/ai/Genome.js` et `js/ai/Evolution.js`

1. Population initiale de 24 génomes. 2. Chaque ennemi reçoit un génome (légèrement muté). 3. Pendant le combat on mesure sa performance. 4. **Fitness** = dégâts infligés × 5 + survie + esquives × 3 + attaques dans le dos × 6 + temps d'encerclement + coups réussis (l'agressivité seule n'est **pas** récompensée). 5. Sélection par **tournoi** + **élitisme** (3 meilleurs). 6. **Croisement** uniforme / mélange. 7. **Mutation** (bruit ≈ gaussien). 8. Nouvelle génération à chaque fin de vague.

Gènes : `aggr`, `sep`, `ali`, `coh`, `flank`, `pref`, `react`, `evade`, `caution`, `coord`. Ils modifient les **poids des comportements** (séparation, cohésion, poursuite, évitement de la lave…) et les décisions (encerclement, contournement, esquive).

**Équité** : chaque gène est borné (`GENES` dans `config.js`) ; le temps de préparation des attaques ne peut pas descendre sous 80 %, et la vitesse ne peut pas dépasser +15 %.

**Évolution visible** : bannière « Evolution! », carte « New Trait Unlocked » (le gène qui a le plus changé), épines qui poussent sur les ennemis des générations suivantes, yeux plus brillants pour les plus agressifs.

---

## Réseau de neurones + neuro-évolution (TensorFlow.js)

`js/ai/NeuroBrain.js`, `js/ai/NeuroEvolution.js`, `js/entities/Mimic.js`

- Réseau dense **9 → 10 → 3** (tanh), créé avec `tf.sequential()`.
- **Entrées** : position relative du joueur, vitesse du joueur, vitesse propre, densité de voisins, vie, le joueur attaque-t-il ?
- **Sorties** : rotation de la direction vers le joueur, intensité de la vitesse, déclencher l'attaque. La sortie donne une **vitesse souhaitée**, transformée en force avec la formule de Reynolds.
- **Neuro-évolution** (comme l'exemple des voitures du cours) : population de 8 cerveaux. À chaque fin de vague, on garde les 2 meilleurs et on remplace les autres par des copies **mutées** (`copy()` + `mutate()`). Pas de rétropropagation, et rien n'est calculé pendant les frames de jeu (le réseau ne fait que `predict()` toutes les 0,1 s).
- **Sauvegarde / chargement** du meilleur cerveau (poids) dans localStorage depuis le panneau B.
- La mémoire TensorFlow est libérée (`tf.tidy`, `dispose`). Si TensorFlow.js n'est pas chargé, les Mimics utilisent simplement `pursue` : **le jeu reste jouable**.

---

## IA adaptative

`js/ai/Adaptation.js` + comportement composé `reactToPlayer` dans `Enemy.js`

Si le joueur abuse d'une technique, un niveau d'adaptation (0 à 1) monte lentement, puis redescend avec le temps :
- **dash strikes** → les ennemis sur la trajectoire font un **evade**, puis chargent juste après la fin du dash ;
- **attaques chargées** → les ennemis proches font un **flee** pendant la charge ;
- **onde de choc** → les swarmlings gardent leurs distances quand elle est prête.

Le joueur est prévenu (« The swarm is reading your DASH STRIKES »). Aucune triche : les ennemis ne connaissent pas les actions futures du joueur.

---

## ml5.js (contrôle à la main, optionnel)

Case « Hand control » sur l'écran titre : charge **ml5.js HandPose** et la webcam. L'**index vise** (direction depuis le centre de l'image) et **pincer** pouce + index **attaque**. Les flèches servent toujours à se déplacer. Un petit aperçu de la webcam s'affiche en bas à droite. La webcam est bloquée dans certains lecteurs intégrés, mais fonctionne sur GitHub Pages (https).

---

## Panneau de réglages (sliders)

Touche **B** (construit avec `createSlider`, `createSelect` et `createCheckbox` de p5) :
- pour chaque type d'ennemi : vitesse max, force max et **poids de chaque comportement** (appliqués en direct à tous les ennemis vivants) ;
- paramètres globaux : frames de prédiction, rayon / distance / variation du wander, longueur du vecteur *ahead*, distance de séparation, rayon de voisinage, rayon de freinage d'arrive, distances du suivi de leader ;
- sauvegarde / chargement des réglages et des listes de comportements d'un type ; sauvegarde / chargement du meilleur cerveau.

---

## Progression roguelite, boss, biomes

- XP → niveau → **3 améliorations au choix** (synergies : dash + éclair, critique + soin, recul + collisions ; légendaires : Reaper's Echo, Time Dilation, Apex Predator).
- **4 armes** : Arc Blades, Greatblade, Plasma Bow, Void Scythe.
- **Éclats** sauvegardés entre les parties : débloquer des armes et acheter des améliorations permanentes (Armory).
- **Boss « The Evolution Engine »** toutes les 5 vagues (4 phases : poursuite, invocation de formations, prédiction de la position du joueur, division en 3 fragments).
- **3 biomes** : Violet Ruins (lave), Ember Wastes (plus de lave), Frozen Lab (glace qui ralentit).
- Élites dorées, cocons destructibles, obstacles, zones dangereuses où l'on peut attirer la nuée.

---

## Architecture du code

Voir **[ARCHITECTURE.md](ARCHITECTURE.md)** pour le détail. En résumé :
- **une classe par fichier** ;
- **tout ce qui bouge est un `Vehicle`** (joueur, ennemis, projectiles, missiles, drones, bonus, particules, textes, effets, poussières, et même les obstacles et flaques, qui pourraient bouger) ;
- les comportements de base sont dans `Vehicle` ; seuls les comportements personnalisés / composés sont dans les sous-classes ;
- simulation à **pas fixe (60 Hz)** séparée du rendu ; **spatial hashing** pour les voisins ; données dans `config.js`.

---

## MON EXPÉRIENCE

> ✍️ **Section personnelle à rédiger par nous-mêmes** (demandée par le professeur). Les notes ci-dessous sont un point de départ factuel ; il faut les réécrire avec nos propres mots et notre propre ressenti.

**Pourquoi ce jeu ?** _(à compléter : ce qui nous a donné envie : Hades, Vampire Survivors, l'idée d'ennemis qui apprennent…)_

**Comportements choisis et pourquoi :**
- nuée = boids + pursue + arrive sur des places autour du joueur, pour qu'elle **encercle** au lieu de foncer en ligne droite ;
- Flanker = arrive sur un point derrière le joueur ; Spitter = flee / seek / orbite ;
- suivi de leader non naïf pour les gardes ; snake pour le serpent ; path following pour les sentinelles ; wander + evade pour les proies.

**Réglages :** _(à compléter avec nos essais)._ Exemples de valeurs retenues : évitement d'obstacles à 2,2 (sinon la nuée se coince contre les piliers), séparation ≈ 1, alignement réduit (×0,5) et cohésion faible (×0,35) pour que la nuée reste lisible, prédiction de 24 frames pour le Hunter.

**Difficultés rencontrées et solutions :**
- Le recul (knockback) était annulé par la limite `vel.limit(maxSpeed)` → on ne limite plus la vitesse pendant le recul (`kbT`).
- Les vagues ne se terminaient pas : les proies (Mites) fuient par nature, et les Sentinelles restaient sur leur chemin → les Mites ne bloquent plus la vague, et les Sentinelles quittent leur patrouille en fin de vague (changement de comportement via le BehaviorManager).
- Neuro-évolution : erreur « variable already disposed », parce qu'on libérait des cerveaux avant de les copier → on copie d'abord, on libère ensuite.
- Performances avec 200+ agents → grille spatiale (spatial hashing), voisins calculés une seule fois par pas, halos lumineux pré-rendus.
- _(à compléter avec nos propres difficultés)_

---

## Outils utilisés

- **IDE :** Visual Studio Code (+ Live Server) _(à vérifier)_
- **Assistants IA :** Claude (Anthropic) _(+ autres modèles éventuels, à compléter)_ — les fichiers d'instructions pour assistants sont `CLAUDE.md`, `AGENTS.md`, `GEMINI.md`, `.github/copilot-instructions.md`, et `HANDOFF.md` permet de passer d'un assistant à l'autre.
- **Bibliothèques :** p5.js 1.11.3, TensorFlow.js 4.22.0 (inclus dans `lib/`), ml5.js 1.x (chargé à la demande).
- **Références :** Craig Reynolds, *Steering Behaviors For Autonomous Characters* (GDC 1999) ; Daniel Shiffman, *The Nature of Code* ; dépôt du cours SteeringBehavioursM2IA2.
