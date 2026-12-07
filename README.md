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
- **Tests** : 102 tests unitaires (Vitest) + parcours complet des trois affaires joué par un robot sur ordinateur et sur mobile (Playwright).
- **Grille du top 10 mobile**, vérifiée à chaque PR (`e2e/grille.spec.ts`, `tests/palette.test.ts`) : accueil à un seul gros bouton posé à 75 % de la hauteur, deux écrans avant de jouer (titre, récit sur une page), main fantôme sur le lieu du crime puis sur le premier indice, premier indice trouvé en moins de 10 s, aucune commande sous 44 px, contrastes d'au moins 4,5:1, états distincts en simulation de daltonisme et toujours doublés d'un signe, verdict qui arrive en file et finit sur ce qui attend le joueur.
- **CI bloquante** : types, tests, build, budget de poids, parcours e2e ; le déploiement GitHub Pages n'a lieu que si tout est vert.
- **Perf mobile** : ~86 Ko de JS, polices latines seulement, illustrations WebP chargées à la demande, neige en CSS pure, mode « réduire les animations », installable hors ligne (PWA).

## Identité : le grand hôtel Art déco

L'interface est taillée dans les objets de la réception du Grand Hôtel Céleste (v1.4.0) :

- **La clé de chambre** (`src/ui/components/CleChambre.tsx`, `src/styles/cle.css`) remplace le bouton doré de l'accueil : une clé passée derrière un grand porte-clés en laiton, numéroté sur un médaillon d'émail bordeaux (chambre 101, 102, 103 selon l'affaire), pendue à son crochet. Le verbe est celui de l'hôtel : « Prendre la clé », « Remonter en chambre ». Elle oscille doucement au repos ; le mouvement s'arrête avec « Réduire les animations » ou le réglage du système.
- **Le registre de la réception** (`src/ui/components/Registre.tsx`, `src/styles/registre.css`) porte les menus secondaires : page ivoire réglée, marge à l'encre bordeaux, reliure de cuir. Les affaires et les réglages y sont inscrits ; l'écran des réglages est une page du registre, chaque affaire y a sa ligne.
- Les autres boutons d'action sont des **plaques de porte-clés** en laiton à pans coupés (`.btn-plaque`), les boutons secondaires des **cartons** de la réception (`.btn-carton`).
- **Lettrage** : Poiret One pour le titre et les enseignes, embarquée en woff2 (`src/assets/polices/`, licence SIL OFL 1.1 à côté). Palette : nuit `#0E1422`, laiton `#C9A24A`, ivoire `#EFE7D3`, bordeaux `#6A1E2A`.

## Développer

```bash
npm ci
npm run dev        # serveur de développement
npm test           # tests unitaires
npm run build      # build de production dans dist/
npx playwright test  # parcours e2e (après un build ; PORT=5331 pour un autre port)
```

## Illustrations

Les illustrations sont peintes à partir des prompts de `art/prompts` (ADN commun dans `_ADN.txt`). `art/tout.sh` les génère avec Codex, `art/integrer.sh` les convertit en WebP dans `src/assets/art`. Tant qu'une image manque, le jeu affiche un décor Art déco dessiné en CSS.

---
Un jeu de la collection Kevin Creations.

## Appli Android

L'APK se télécharge depuis le téléphone : <https://github.com/yankamkevin/kevalibi/releases/latest/download/kevalibi.apk> (l'ouvrir, puis autoriser l'installation).

- Plein écran, écran toujours allumé, icône et écran de démarrage tirés de l'emblème Art déco du jeu.
- Bouton retour, calqué sur la flèche de chaque écran : un panneau ouvert se ferme d'abord ; une pièce ou un témoin ramène au plan ou à la liste ; l'enquête ramène aux affaires ; au titre, on quitte l'appli.
- Quand l'appli passe derrière, le son se coupe et l'enquête est sauvegardée.
- Tout est embarqué : l'appli marche hors ligne.

La CI (`.github/workflows/android.yml`) construit l'APK, le fait jouer sur un émulateur Android (`e2e/android.mjs`) puis le publie dans les Releases à chaque fusion. Signature : secrets `ANDROID_KEYSTORE_BASE64` et `ANDROID_KEYSTORE_PASSWORD`, créés par `bash mobile/creer-cle.sh`.

## Appli iOS

Le même jeu existe en appli iPhone et iPad (Capacitor), construite et lancée sur un simulateur iPhone à chaque PR (`.github/workflows/ios.yml`, `e2e/ios.mjs`).

- **Usages d'iOS** : plein écran sans barre d'état, indicateur d'accueil discret (un premier glisser du bas ne quitte pas la partie par mégarde), interface hors de l'encoche et de la barre d'accueil (`env(safe-area-inset-*)`), pas de rebond de la page. Le **glisser depuis le bord gauche** fait ce que fait le bouton retour d'Android ; l'appli ne se ferme jamais d'elle-même (règle de l'App Store). En arrière-plan, la partie se met en pause.
- **Icône et démarrage** : `npm run mobile:icones-ios` (même source que l'icône Android).
- **Version** : `npm run mobile:ios` reprend la version de `package.json` (et le numéro de build, comme le versionCode d'Android).

```bash
npm run mobile:ios      # jeu construit -> ios/ (Mac avec Xcode pour la suite)
open ios/App/App.xcodeproj
```

**Ce qu'il reste à faire de ton côté (Kevin)** : sans compte Apple Developer (99 $ par an), l'appli n'est pas signée ; elle tourne sur le simulateur mais ne s'installe ni sur un vrai iPhone, ni sur TestFlight, ni sur l'App Store. Avec le compte, il faudra créer l'identifiant `dev.kevin.kevalibi` dans App Store Connect et ajouter aux secrets du dépôt le certificat de distribution et une clé d'API App Store Connect ; la CI pourra alors publier sur TestFlight.
