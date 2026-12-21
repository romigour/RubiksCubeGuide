# Rubik’s Cube Guide

Une application pour téléphone qui apprend à finir un Rubik’s Cube, étape par étape, avec des dessins et un cube animé. Pas besoin d’aller vite ni de connaître la notation : elle montre un mouvement à la fois.

**L’ouvrir : https://romigour.github.io/RubiksCubeGuide/**

## L’installer sur son téléphone

- **Android (Chrome)** : ouvrir l’adresse, menu ⋮, « Ajouter à l’écran d’accueil », puis « Installer ».
- **iPhone (Safari)** : ouvrir l’adresse, bouton Partager, « Sur l’écran d’accueil ».

Une fois ouverte une première fois, elle marche sans réseau. La progression reste sur le téléphone, rien n’est envoyé.

## La méthode

Sept étapes, le centre jaune toujours en haut : la croix blanche, les coins blancs, la couronne du milieu, la croix jaune, l’aligner, placer les coins jaunes, les tourner. Les tests suivent les écrans de l’application sur 1 000 cubes mélangés et les finissent tous.

## La lancer sur son ordinateur

Il faut Node 20.17 ou plus récent.

```sh
npm install
npm run dev         # l’application, mise à jour à chaque modification
npm test            # les tests
npm run test:build  # construit le site et le contrôle
```

Chaque envoi sur `master` lance les tests, puis met le site en ligne.

- [Ce que l’application doit faire](docs/superpowers/specs/2026-12-21-guide-debutant-design.md)
- Le contenu du guide (étapes, cas, textes) est dans [src/content/beginner.ts](src/content/beginner.ts).
