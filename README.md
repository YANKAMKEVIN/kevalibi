# Kevalibi — Grand Hôtel Céleste

**Trois nuits. Trois crimes. Chaque minute a un témoin.**

Janvier 1931. Une avalanche isole le Grand Hôtel Céleste, palace Art déco perché dans les Alpes. Un joaillier est tué dans la bibliothèque, son diamant bleu disparaît… et ce n'est que la première nuit.

Kevalibi est un jeu d'enquête original, jouable dans le navigateur, sur ordinateur comme sur téléphone.

**Jouer :** https://yankamkevin.github.io/kevalibi/

## Comment on joue

1. **Fouiller l'hôtel.** Sur le plan, chaque pièce ouverte cache des indices matériels. Un indice ne ment jamais.
2. **Interroger les suspects.** Chacun raconte sa soirée. Quand une déclaration contredit une preuve, **contestez-la** en présentant la bonne pièce du dossier : le menteur avoue. Une mauvaise preuve coûte des points.
3. **Reconstituer la chronologie.** Le cœur du jeu : une grille suspects × heures. Placez chacun dans une pièce à chaque heure. Soumettez la grille : les lignes exactes sont confirmées et verrouillées.
4. **Accuser.** Le coupable est celui qui était seul avec la victime à l'heure du crime. Reste à trouver son mobile.

La troisième nuit ajoute une règle : les couloirs sont dans le noir, on ne passe d'une heure à l'autre que dans une pièce voisine.

## Qualité

- **Énigmes prouvées.** Chaque indice et chaque déclaration porte des contraintes formelles. Un solveur (`src/engine/solver.ts`) vérifie dans les tests que chaque affaire a **une seule** solution une fois les mensonges démontés, que chaque mensonge est réellement contredit par chacune des preuves qui le démontent, et que le coupable est bien seul avec la victime.
- **Code typé et modulaire** : TypeScript strict, moteur pur (`src/engine`), données (`src/data`), sauvegarde (`src/save`), son procédural (`src/audio`), interface Preact (`src/ui`).
- **Sauvegarde versionnée et robuste** : schéma v2 avec migration depuis v1, validation de chaque champ, copie de secours automatique si la sauvegarde principale est corrompue.
- **Tests** : 67 tests unitaires (Vitest) + parcours complet des trois affaires joué par un robot sur ordinateur et sur mobile (Playwright).
- **CI bloquante** : types, tests, build, budget de poids, parcours e2e ; le déploiement GitHub Pages n'a lieu que si tout est vert.
- **Perf mobile** : ~86 Ko de JS, polices latines seulement, illustrations WebP chargées à la demande, neige en CSS pure, mode « réduire les animations », installable hors ligne (PWA).

## Développer

```bash
npm ci
npm run dev        # serveur de développement
npm test           # tests unitaires
npm run build      # build de production dans dist/
npx playwright test  # parcours e2e (après un build)
```

## Illustrations

Les illustrations sont peintes à partir des prompts de `art/prompts` (ADN commun dans `_ADN.txt`). `art/tout.sh` les génère avec Codex, `art/integrer.sh` les convertit en WebP dans `src/assets/art`. Tant qu'une image manque, le jeu affiche un décor Art déco dessiné en CSS.

---
Un jeu de la collection Kevin Creations.
