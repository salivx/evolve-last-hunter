# Instructions pour l'assistant IA — EVOLVE: The Last Hunter

Projet p5.js (mode global) pour le cours Steering Behaviors (M2 MIAGE IA2, Michel Buffa).

Avant toute modification :
1. Lire `ARCHITECTURE.md` (règles obligatoires) et `HANDOFF.md` (état du projet).
2. Une classe par fichier. Tout ce qui bouge est un `Vehicle` ou une sous-classe.
3. Comportements de base dans `js/core/Vehicle.js` ; comportements personnalisés dans les sous-classes, enregistrés avec `BehaviorManager.register(nom, fn)`.
4. Toujours utiliser : force = vitesse souhaitée − vitesse actuelle, limitée à maxForce. Ne pas dupliquer un comportement qui existe déjà dans `Vehicle`.
5. Valeurs réglables dans `js/config.js`. Code commenté en français.
6. Nouveau fichier JS → l'ajouter dans `index.html` au bon endroit (après sa classe mère).
7. Après chaque opération : mettre à jour `HANDOFF.md` (date, opération, état, à faire), et le `README.md` si une fonctionnalité change.
8. Tester dans le navigateur (Live Server) : aucune erreur dans la console, 60 fps.
