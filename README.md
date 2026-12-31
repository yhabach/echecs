# Six méthodes d'échecs

Un jeu en français pour apprendre les échecs, du débutant complet au niveau avancé. Il s'installe sur l'écran d'accueil et marche sans Internet.

## Ce qu'il contient

- **Méthode par étapes** : 35 leçons depuis zéro, 239 exercices.
- **Polgár** : 276 mats en un, deux ou trois coups.
- **Woodpecker** : une série de 20, 40 ou 60 positions, refaite de plus en plus vite.
- **Silman** : 8 leçons de plan et 3 niveaux de finales.
- **Yusupov** : 12 cours avec un test noté.
- **École soviétique** : analyse de ses parties, 12 calculs, 6 positions à jouer.
- **Parties contre l'ordinateur** : guidées par une méthode, ou libres, sur 6 niveaux.

Le niveau et les progrès restent sur l'appareil. Un code à copier, dans l'onglet Niveau, les transfère vers un autre téléphone.

Le jeu s'inspire de ces méthodes, sans lien avec leurs auteurs ni leurs éditeurs. Les positions et les textes sont originaux.

## Installer

Le dossier `docs/` contient le jeu prêt à servir. Il faut l'ouvrir depuis une adresse https.

- **iPhone** : ouvrir l'adresse dans Safari, toucher Partager, puis « Sur l'écran d'accueil ».
- **Android** : ouvrir l'adresse dans Chrome, puis choisir « Installer l'application » dans le menu.

## Construire

Il faut Node et g++. Aucune bibliothèque à installer.

```sh
g++ -O2 -std=c++17 -o /tmp/ctl outils/controle.cpp
node outils/construit.js
```

- `src/` : règles et ordinateur (`engine.js`), cours (`contenu.js`), écrans (`1-base.js`, `2-exercices.js`, `3-partie.js`).
- `donnees/banque.json` : exercices trouvés par `outils/mine.js` et `outils/compose.js`, contrôlés par `outils/controle.cpp`.
- `docs/` : version web installable. `dist/` : autres versions, non envoyées ici.

## Vérifier

```sh
node outils/perft.js
node outils/notation.js
node outils/robot.js lecons docs/index.html 0
node outils/robot.js parties docs/index.html etapes,polgar 0
```

## Appli Android

`android/apk.py` fabrique l'APK avec Python, Pillow et cryptography. La clé de signature (`android/cle/`) n'est jamais dans ce dépôt.
