# Traces des versions intermédiaires

## Version 1 — prototype en un seul fichier (sans p5.js)
`version1-prototype.html` (jouable) · captures 01 et 02.
Une seule arme, le boids, les premières vagues. Problèmes : trop dur au clavier (on a ajouté la visée automatique), et la caméra montrait du noir au bord de la carte.

## Version 2 — boss, armes, biomes (toujours un seul fichier)
`version2-single-file.html` (jouable) · captures 03, 04 et 05.
Ajout du boss en 4 phases, des 4 armes, de l'armurerie et des 3 biomes. Quand on a comparé avec les règles du cours (une classe par fichier, tout est un Vehicle), on a décidé de tout refaire en p5.js.

## Version 3 — p5.js (version rendue)
Captures 06 à 10 : écran titre, vecteurs de debug (touche V), vague 4, évolution, panneau de sliders (touche B).

## Bugs rencontrés
- La vague 4 ne se terminait jamais : les proies fuient le joueur et les sentinelles restaient sur leur chemin. Les proies ne bloquent plus la vague, et les sentinelles passent de followPath à arrive sur le joueur en fin de vague.
- Erreur TensorFlow « already disposed » : on supprimait des cerveaux avant de les copier.
- Le recul des ennemis était annulé par la limite de vitesse : pas de limite pendant le recul.
- Les contrôles : trop durs au clavier, puis mode simple (Espace = attaque, Z = dash, X = pouvoir).
