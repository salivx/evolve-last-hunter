# HANDOFF — état du projet (à mettre à jour après chaque opération)

Ce fichier permet de passer d'un assistant IA à un autre (Claude, Codex, Gemini, Copilot) sans perdre le contexte.

## Dernière mise à jour
- **2026-11-30 :** ajout du dossier `traces/` (captures et fichiers jouables des versions 1 et 2, bugs rencontrés), contrôles simples (EasyControls), README court.

- **Date :** 2026-11-27
- **Par :** Claude (Anthropic)
- **Opération :** reconstruction complète du jeu au format du cours (p5.js, une classe par fichier, tout est un `Vehicle`, BehaviorManager, sliders), ajout des comportements manquants (wander, path following, evade, boundaries, suivi de leader, snake, formation, missiles), neuro-évolution TensorFlow.js, ml5 HandPose optionnel, documentation.

## État actuel
- Jouable de bout en bout : vagues 1 → ∞, boss toutes les 5 vagues, changement de biome, armurerie.
- Testé dans Chrome : 60 fps, aucun message d'erreur, mémoire TensorFlow stable sur 7 vagues.
- Tous les types d'ennemis apparaissent à partir de la vague 5.

## À faire (par les étudiantes)
- [ ] Rédiger la section **MON EXPÉRIENCE** du README avec nos propres mots.
- [ ] Compléter IDE / modèles IA utilisés dans le README.
- [ ] Publier sur **GitHub Pages** (Settings → Pages → branche main, dossier racine) et mettre le lien dans le README.
- [ ] Enregistrer la **vidéo YouTube** (1–2 min) et mettre le lien dans le README.
- [ ] Envoyer le lien du dépôt à micbuffa@gmail.com (avec les deux noms).

## Idées d'amélioration possibles
- Plus de sorties pour le réseau des Mimics (choisir entre plusieurs comportements).
- Sliders pour la topologie du réseau (nombre de couches / neurones).
- Éditeur d'arène (sauver / charger les obstacles).

## Points d'attention
- Respecter les règles de `ARCHITECTURE.md`.
- Ordre des `<script>` dans `index.html` : une sous-classe doit être chargée après sa classe mère.
- Ne pas libérer (`dispose`) un `NeuroBrain` encore utilisé par un Mimic vivant.
