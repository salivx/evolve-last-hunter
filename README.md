# EVOLVE: The Last Hunter
Wiam Talbi Alami Idrissi & Salma Elfataoui – M2 MIAGE IA2
Jouer : https://wiamtalbi2002-coder.github.io/evolve-last-hunter/ · Vidéo : https://youtu.be/nnOYNYfUyVU

Un jeu d'action où on combat une nuée de créatures qui sont toutes des Vehicles. Entre les vagues, elles évoluent avec un algorithme génétique, et toutes les 5 vagues il y a un boss.
Commandes : flèches pour bouger, Espace attaque, Z dash, X pouvoir.

**À regarder en priorité :** la touche V (on voit les vecteurs de chaque ennemi), la touche B (sliders pour régler les comportements en direct), `js/core/Vehicle.js` et `js/core/BehaviorManager.js`.

**Comportements :** boids + pursue + arrive pour la nuée, arrive en chaîne pour le serpent, suivi de leader pour les gardes, suivi de chemin pour les sentinelles, wander + evade pour les proies, avoid et boundaries pour tous.

**Le plus difficile :** refaire la première version (un seul fichier HTML) en p5.js avec une classe par fichier, rendre les contrôles faciles au clavier, et une vague qui ne finissait jamais parce que les proies fuyaient.

**On est fières de :** la touche V, les ennemis qui évoluent, et le boss en 4 phases.

**IA utilisée :** Claude Opus 5.5 (Anthropic) pour une grande partie du code, les bugs et la vidéo. Nous : tests, choix des contrôles, voix et présentation.